# Community Core — Sign-In and Permissions

A complete NestJS + MongoDB implementation of the **Weekly Assignment: Sign-In and Permissions**. It includes the core User, Community, and Membership models, JWT access authentication, rotating refresh-token cookies, and community-admin authorization.

> **Project assumption:** no copy of the previous week's source project was attached or available in the Library. This ZIP is therefore a self-contained implementation of the assignment using NestJS, Mongoose, and MongoDB. It can be used as a starter or compared with your existing project before submission.

## 1. Requirements covered

- `User.passwordHash` and `User.refreshTokenHash` are persisted with `select: false`. Both are also removed by the User JSON transform.
- Passwords are hashed with bcrypt (12 rounds). Raw passwords are never stored. The API also rejects passwords longer than bcrypt’s 72-byte UTF-8 limit.
- `POST /api/auth/register` and `POST /api/auth/login` issue a **15-minute access token** and a **7-day refresh token**.
- The refresh token is returned only as an `httpOnly` cookie named `refreshToken`, scoped to `/api/auth`. It is `Secure` in production and uses `SameSite=Strict`.
- `POST /api/auth/refresh` verifies the cookie, checks its SHA-256 hash against the stored hash, rotates it, and invalidates the previous refresh token. A compare-and-swap update prevents simultaneous reuse of the same refresh token.
- `POST /api/auth/logout` revokes the current refresh token and clears the cookie.
- A global `JwtAuthGuard` protects all routes by default. `@Public()` opts authentication endpoints out of that guard.
- `@CurrentUser()` reads the signed-in identity from the verified access token.
- Community creation derives `createdBy` from `@CurrentUser()` and automatically creates an `admin` membership for the creator.
- Joining a community derives `userId` from `@CurrentUser()` and always assigns the `member` role. The caller cannot submit a different `userId` or request an admin role.
- `PATCH /api/communities/:id` uses `CommunityRolesGuard` and `@CommunityRoles(CommunityRole.ADMIN)`. A normal member receives `403 Forbidden`.

## 2. Prerequisites

- Node.js 20 or newer
- npm
- Docker Desktop / Docker Engine, or a reachable MongoDB instance

## 3. Run locally

```bash
# 1. Enter the extracted project folder
cd community-core-auth-assignment

# 2. Install dependencies
npm install

# 3. Create your local environment file
cp .env.example .env
```

Edit `.env`. Set two **different**, random secrets, each at least 32 characters long. Do not commit `.env` or share the real secrets.

Start MongoDB with Docker:

```bash
docker compose up -d mongodb
```

Start the API:

```bash
npm run start:dev
```

The API listens at `http://localhost:3000/api` by default.

Build the production output:

```bash
npm run build
npm run start:prod
```

## 4. API routes

All routes require a valid `Authorization: Bearer <accessToken>` header except the four authentication routes marked public. The refresh token must be sent as the `refreshToken` cookie; do not put it in JSON or local storage.

| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create an account and sign in |
| POST | `/api/auth/login` | Public | Sign in |
| POST | `/api/auth/refresh` | Public + refresh cookie | Rotate refresh token and issue new access token |
| POST | `/api/auth/logout` | Public + refresh cookie | Revoke refresh token and clear cookie |
| POST | `/api/users` | Signed in | Create/complete the signed-in user's profile |
| GET | `/api/users` | Signed in | Get the signed-in user's profile |
| GET | `/api/users/me` | Signed in | Alias for the current user profile |
| PATCH | `/api/users/me` | Signed in | Update the current user's profile or skills |
| POST | `/api/communities` | Signed in | Create a community; creator becomes admin |
| GET | `/api/communities` | Signed in | List communities |
| GET | `/api/communities/:id` | Signed in | Get one community |
| PATCH | `/api/communities/:id` | **Community admin only** | Edit name or description |
| GET | `/api/communities/:id/memberships` | **Community admin only** | List community members |
| POST | `/api/memberships` | Signed in | Join a community as a member |
| GET | `/api/memberships/me` | Signed in | List the current user's memberships |

### Register

```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "admin@example.com",
  "password": "a-strong-password-123",
  "displayName": "Community Admin"
}
```

The response body contains `accessToken` and a safe user object. The server sets `refreshToken` as an `httpOnly` cookie. A browser client should use `credentials: 'include'` for auth requests and API calls that need cookies. For command-line testing, use a cookie jar (for example, `curl -c cookies.txt -b cookies.txt`).

### Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@example.com",
  "password": "a-strong-password-123"
}
```

### Refresh

```http
POST /api/auth/refresh
Cookie: refreshToken=<httpOnly-cookie-value>
```

The old refresh token is invalidated after a successful refresh. Reuse of the old token is rejected.

### Create a community

```http
POST /api/communities
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "name": "Youth Developers",
  "description": "A learning community for local developers."
}
```

`createdBy` is never accepted from the body. The API uses the verified token subject and creates the creator's admin membership automatically.

### Join a community

```http
POST /api/memberships
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "communityId": "<community-id>"
}
```

The API uses the signed-in user as `userId` and forces `role: "member"`. Extra request-body fields such as `userId`, `createdBy`, or `role` are rejected by the global validation pipe.

### Edit a community

```http
PATCH /api/communities/<community-id>
Authorization: Bearer <admin-access-token>
Content-Type: application/json

{
  "name": "Youth Developers Network"
}
```

A valid access token is not sufficient by itself: the user must also have an `admin` membership for that exact community.

## 5. Suggested verification checklist

1. Register User A. Confirm the response has an access token and the `Set-Cookie` header marks `refreshToken` as `HttpOnly`.
2. Call `GET /api/users/me` without a bearer token. Expect `401`.
3. Call it with User A's access token. Expect `200` and confirm no password or refresh hash appears.
4. Create a community as User A. Confirm a matching membership is created with `role: "admin"`.
5. Register User B, join the community, and attempt to patch it. Expect `403`.
6. Patch the same community as User A. Expect `200`.
7. Refresh User A's session. Confirm a new access token and refresh cookie are returned; replay the old cookie and expect `401`.
8. Logout, then attempt to refresh with the revoked cookie. Expect `401`.
9. Try sending `userId`, `createdBy`, or `role` in a DTO that does not allow it. Expect `400` due to `forbidNonWhitelisted`.

## 6. Security notes

- Use HTTPS in production so the refresh cookie can be marked `Secure`.
- Keep `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` separate and private.
- The refresh-token hash is stored in MongoDB; the raw token is only in the httpOnly cookie.
- The current implementation maintains one refresh-token session per user. A new login replaces the user's previous refresh token. For multi-device sessions, create a separate session collection and store one refresh-token hash per device/session.
- `SameSite=Strict` is a conservative cookie setting. If your frontend is hosted on a different site, configure an appropriate cross-site cookie policy (`SameSite=None; Secure`) and add CSRF protection before deploying.
- This example uses a simple creator-admin flow. It intentionally does not let users self-assign an admin role through the join endpoint.
