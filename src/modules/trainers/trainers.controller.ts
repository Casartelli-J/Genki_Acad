import {
  Controller,
  Get,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';

import { TrainersService } from './trainers.service';

import { Role } from '../../generated/prisma/enums';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

import type {
  TenantContext,
} from '../memberships/types/tenant-context.types';

@Controller('organizations/:organizationId/trainers')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
export class TrainersController {
  constructor(
    private readonly trainersService: TrainersService,
  ) {}

  // LIST TRAINERS

  @Get()
  @Roles(Role.OWNER, Role.ADMIN, Role.RECEPTIONIST)
  async findAll(
    @CurrentTenant() tenant: TenantContext,
  ) {
    return this.trainersService.findAll(
      tenant,
    );
  }

  // MY PROFILE

  @Get('me')
  @Roles(Role.TRAINER, Role.PERSONAL_TRAINER)
  async findMe(
    @CurrentTenant() tenant: TenantContext,
  ) {
    return this.trainersService.findMe(
      tenant,
    );
  }

  // MY STUDENTS

  @Get('me/students')
  @Roles(Role.TRAINER, Role.PERSONAL_TRAINER)
  async findMyStudents(
    @CurrentTenant() tenant: TenantContext,
  ) {
    return this.trainersService.findMyStudents(
      tenant,
    );
  }

  // FIND TRAINER

  @Get(':id')
  @Roles(
    Role.OWNER,
    Role.ADMIN,
    Role.TRAINER,
    Role.PERSONAL_TRAINER,
  )
  async findOne(
    @CurrentTenant() tenant: TenantContext,

    @Param('id', ParseUUIDPipe)
    id: string,
  ) {
    return this.trainersService.findOne(
      tenant,
      id,
    );
  }

  // FIND TRAINER STUDENTS

  @Get(':id/students')
  @Roles(
    Role.OWNER,
    Role.ADMIN,
    Role.TRAINER,
    Role.PERSONAL_TRAINER,
  )
  async findStudents(
    @CurrentTenant() tenant: TenantContext,

    @Param('id', ParseUUIDPipe)
    id: string,
  ) {
    return this.trainersService.findStudents(
      tenant,
      id,
    );
  }
}