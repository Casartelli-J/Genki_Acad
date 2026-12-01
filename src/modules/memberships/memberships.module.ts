import { Module } from '@nestjs/common';

import { MembershipsController } from './memberships.controller';
import { MembershipsService } from './memberships.service';
import { MembershipsRepository } from './memberships.repository';

import { PrismaModule } from '../../database/prisma.module';
import { AuthModule } from '../auth/auth.module';

import { TenantGuard } from '../../common/guards/tenant.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
  ],

  controllers: [
    MembershipsController,
  ],

  providers: [
    MembershipsService,
    MembershipsRepository,
    TenantGuard,
    RolesGuard,
  ],

  exports: [
    MembershipsService,
    TenantGuard,
    RolesGuard,
  ],
})
export class MembershipsModule {}