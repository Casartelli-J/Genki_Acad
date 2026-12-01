import { Module } from '@nestjs/common';

import { OrganizationsController } from './organizations.controller';
import { OrganizationsService } from './organizations.service';
import { OrganizationsRepository } from './organizations.repository';

import { PrismaModule } from '../../database/prisma.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
  ],

  controllers: [
    OrganizationsController,
  ],

  providers: [
    OrganizationsService,
    OrganizationsRepository,
  ],

  exports: [
    OrganizationsService,
  ],
})
export class OrganizationsModule {}