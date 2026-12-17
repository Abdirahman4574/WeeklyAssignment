import { ForbiddenException } from '@nestjs/common';
import { CommunityRole } from '../../memberships/schemas/membership.schema';
import { CommunityRolesGuard } from './community-roles.guard';

const makeContext = (user = { sub: 'user-1', email: 'user@example.com' }) =>
  ({
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({
      getRequest: () => ({ user, params: { id: 'community-1' } }),
    }),
  }) as any;

describe('CommunityRolesGuard', () => {
  it('allows a member whose role matches the route metadata', async () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue([CommunityRole.ADMIN]) };
    const membershipModel = { findOne: jest.fn().mockResolvedValue({ role: CommunityRole.ADMIN }) };
    const guard = new CommunityRolesGuard(reflector as any, membershipModel as any);

    await expect(guard.canActivate(makeContext())).resolves.toBe(true);
    expect(membershipModel.findOne).toHaveBeenCalledWith({
      communityId: 'community-1',
      userId: 'user-1',
      role: { $in: [CommunityRole.ADMIN] },
    });
  });

  it('blocks a user without the required community role', async () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue([CommunityRole.ADMIN]) };
    const membershipModel = { findOne: jest.fn().mockResolvedValue(null) };
    const guard = new CommunityRolesGuard(reflector as any, membershipModel as any);

    await expect(guard.canActivate(makeContext())).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('does nothing when the route has no community-role metadata', async () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(undefined) };
    const membershipModel = { findOne: jest.fn() };
    const guard = new CommunityRolesGuard(reflector as any, membershipModel as any);

    await expect(guard.canActivate(makeContext())).resolves.toBe(true);
    expect(membershipModel.findOne).not.toHaveBeenCalled();
  });
});
