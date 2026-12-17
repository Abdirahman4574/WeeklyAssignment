import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Reflector } from '@nestjs/core';
import { Model, Types } from 'mongoose';
import { COMMUNITY_ROLES_KEY } from '../decorators/community-roles.decorator';
import { AuthenticatedUser } from '../interfaces/authenticated-user.interface';
import {
  CommunityRole,
  Membership,
  MembershipDocument,
} from '../../memberships/schemas/membership.schema';

@Injectable()
export class CommunityRolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @InjectModel(Membership.name)
    private readonly membershipModel: Model<MembershipDocument>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<CommunityRole[]>(
      COMMUNITY_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user as AuthenticatedUser | undefined;
    const communityId = request.params.id ?? request.params.communityId;

    if (!user?.sub || !communityId || !Types.ObjectId.isValid(communityId)) {
      throw new ForbiddenException('A valid community membership is required.');
    }

    const membership = await this.membershipModel.findOne({
      communityId,
      userId: user.sub,
      role: { $in: requiredRoles },
    });

    if (!membership) {
      throw new ForbiddenException(
        'Only an authorised community member can perform this action.',
      );
    }

    return true;
  }
}
