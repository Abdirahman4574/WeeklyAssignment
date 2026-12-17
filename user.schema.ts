import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ _id: false })
export class UserProfile {
  @Prop({ trim: true, maxlength: 80 })
  displayName?: string;

  @Prop({ trim: true, maxlength: 500 })
  bio?: string;

  @Prop({ trim: true, maxlength: 120 })
  location?: string;

  @Prop({ trim: true, maxlength: 500 })
  avatarUrl?: string;
}

export const UserProfileSchema = SchemaFactory.createForClass(UserProfile);

@Schema({ timestamps: true, versionKey: false })
export class User {
  @Prop({ required: true, unique: true, lowercase: true, trim: true, index: true })
  email: string;

  @Prop({ required: true, select: false })
  passwordHash: string;

  // Only the hash is persisted. The raw refresh token is stored in an httpOnly cookie.
  @Prop({ default: null, select: false })
  refreshTokenHash?: string | null;

  @Prop({ type: UserProfileSchema, default: {} })
  profile: UserProfile;

  @Prop({ type: [String], default: [] })
  skills: string[];
}

export type UserDocument = HydratedDocument<User>;
export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.refreshTokenHash;
    delete ret.__v;
    return ret;
  },
});
