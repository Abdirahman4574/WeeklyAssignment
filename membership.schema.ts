import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export enum CommunityRole {
  ADMIN = 'admin',
  MEMBER = 'member',
}

@Schema({ timestamps: true, versionKey: false })
export class Membership {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Community', required: true, index: true })
  communityId: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ type: String, enum: CommunityRole, default: CommunityRole.MEMBER, required: true })
  role: CommunityRole;
}

export type MembershipDocument = HydratedDocument<Membership>;
export const MembershipSchema = SchemaFactory.createForClass(Membership);
MembershipSchema.index({ communityId: 1, userId: 1 }, { unique: true });
