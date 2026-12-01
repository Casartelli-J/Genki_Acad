import { Module } from '@nestjs/common';

import { ExercisesController } from './exercises.controller';
import { ExercisesService } from './exercises.service';
import { ExercisesRepository } from './exercises.repository';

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
    ExercisesController,
  ],

  providers: [
    ExercisesService,
    ExercisesRepository,
  ],

  exports: [
    ExercisesService,
  ],
})
export class ExercisesModule {}