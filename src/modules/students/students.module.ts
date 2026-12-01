import { Module } from '@nestjs/common';

import { StudentsController } from './students.controller';
import { StudentsService } from './students.service';
import { StudentsRepository } from './students.repository';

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
    StudentsController,
  ],

  providers: [
    StudentsService,
    StudentsRepository,
  ],

  exports: [
    StudentsService,
  ],
})
export class StudentsModule {}