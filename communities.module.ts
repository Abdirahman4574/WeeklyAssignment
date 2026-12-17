import { Module } from '@nestjs/common';
import { MembershipsModule } from '../memberships/memberships.module';
import { CommunitiesController } from './communities.controller';
import { CommunitiesService } from './communities.service';

@Module({
  // MembershipsModule exports the shared Community/ Membership Mongoose models.
  imports: [MembershipsModule],
  controllers: [CommunitiesController],
  providers: [CommunitiesService],
})
export class CommunitiesModule {}
