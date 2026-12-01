import { Module } from '@nestjs/common';

import { TrainersController } from './trainers.controller';
import { TrainersService } from './trainers.service';
import { TrainersRepository } from './trainers.repository';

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
    TrainersController,
  ],

  providers: [
    TrainersService,
    TrainersRepository,
  ],

  exports: [
    TrainersService,
  ],
})
export class TrainersModule {}