import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface';
import { Community, CommunityDocument } from '../communities/schemas/community.schema';
import { JoinCommunityDto } from './dto/join-community.dto';
import {
  CommunityRole,
  Membership,
  MembershipDocument,
} from './schemas/membership.schema';

@Injectable()
export class MembershipsService {
  constructor(
    @InjectModel(Membership.name)
    private readonly membershipModel: Model<MembershipDocument>,
    @InjectModel(Community.name)
    private readonly communityModel: Model<CommunityDocument>,
  ) {}

  async join(user: AuthenticatedUser, dto: JoinCommunityDto) {
    const community = await this.communityModel.findById(dto.communityId).exec();
    if (!community) throw new NotFoundException('Community not found.');

    try {
      return await this.membershipModel.create({
        communityId: community._id,
        userId: user.sub,
        role: CommunityRole.MEMBER,
      });
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new ConflictException('You are already a member of this community.');
      }
      throw error;
    }
  }

  async findMine(user: AuthenticatedUser) {
    return this.membershipModel
      .find({ userId: user.sub })
      .populate('communityId')
      .exec();
  }

  async findCommunityMembers(communityId: string) {
    return this.membershipModel
      .find({ communityId })
      .populate('userId', 'email profile skills')
      .exec();
  }

  async createOwnerMembership(communityId: string, userId: string) {
    return this.membershipModel.create({
      communityId,
      userId,
      role: CommunityRole.ADMIN,
    });
  }
}
