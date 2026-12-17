import { SetMetadata } from '@nestjs/common';
import { CommunityRole } from '../../memberships/schemas/membership.schema';

export const COMMUNITY_ROLES_KEY = 'communityRoles';
export const CommunityRoles = (...roles: CommunityRole[]) =>
  SetMetadata(COMMUNITY_ROLES_KEY, roles);
