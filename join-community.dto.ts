import { IsMongoId } from 'class-validator';

export class JoinCommunityDto {
  @IsMongoId()
  communityId: string;
}
