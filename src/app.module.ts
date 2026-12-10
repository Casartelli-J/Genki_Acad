import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthController } from './health.controller';

import { PrismaModule } from './database/prisma.module';

import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { OrganizationsModule } from './modules/organizations/organizations.module';
import { MembershipsModule } from './modules/memberships/memberships.module';
import { StudentsModule } from './modules/students/students.module';
import { TrainersModule } from './modules/trainers/trainers.module';
import { ExercisesModule } from './modules/exercises/exercises.module';
import { WorkoutsModule } from './modules/workouts/workouts.module';
import { GymModule } from "./modules/gym/gym.module";

@Module({
  controllers: [HealthController],
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    PrismaModule,
    UsersModule,
    AuthModule,
    OrganizationsModule,
    MembershipsModule,
    StudentsModule,
    TrainersModule,
    ExercisesModule,
    WorkoutsModule,
    GymModule,
  ],
})
export class AppModule {}