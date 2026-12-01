import { Module } from '@nestjs/common';

import { WorkoutsController } from './workouts.controller';
import { WorkoutsService } from './workouts.service';
import { WorkoutsRepository } from './workouts.repository';

import { PrismaModule } from '../../database/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { MembershipsModule } from '../memberships/memberships.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    MembershipsModule,
  ],

  controllers: [
    WorkoutsController,
  ],

  providers: [
    WorkoutsService,
    WorkoutsRepository,
  ],

  exports: [
    WorkoutsService,
  ],
})
export class WorkoutsModule {}