import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';

import { WorkoutsService } from './workouts.service';

import { CreateWorkoutDto } from './dto/create-workout.dto';

import {
  UpdateWorkoutVersionDto,
} from './dto/update-workout-version.dto';

import { Role } from '../../generated/prisma/enums';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

import type {
  TenantContext,
} from '../memberships/types/tenant-context.types';

@Controller('organizations/:organizationId/workouts')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
export class WorkoutsController {
  constructor(
    private readonly workoutsService: WorkoutsService,
  ) {}

  // CREATE WORKOUT

  @Post()
  @Roles(Role.TRAINER, Role.PERSONAL_TRAINER)
  async create(
    @CurrentTenant() tenant: TenantContext,
    @Body() dto: CreateWorkoutDto,
  ) {
    return this.workoutsService.create(
      tenant,
      dto,
    );
  }

  // FIND ALL

  @Get()
  @Roles(Role.TRAINER, Role.PERSONAL_TRAINER)
  async findAll(
    @CurrentTenant() tenant: TenantContext,
  ) {
    return this.workoutsService.findAll(tenant);
  }

  // FIND ONE

  @Get(':id')
  @Roles(Role.TRAINER, Role.PERSONAL_TRAINER)
  async findOne(
    @CurrentTenant() tenant: TenantContext,

    @Param('id', ParseUUIDPipe)
    id: string,
  ) {
    return this.workoutsService.findOne(
      tenant,
      id,
    );
  }

  // CREATE NEW VERSION

  @Post(':id/versions')
  @Roles(Role.TRAINER, Role.PERSONAL_TRAINER)
  async createVersion(
    @CurrentTenant() tenant: TenantContext,

    @Param('id', ParseUUIDPipe)
    id: string,
  ) {
    return this.workoutsService.createVersion(
      tenant,
      id,
    );
  }

  // UPDATE WORKOUT VERSION

  @Patch(':id/versions/:versionId')
  @Roles(Role.TRAINER, Role.PERSONAL_TRAINER)
  async updateVersion(
    @CurrentTenant() tenant: TenantContext,

    @Param('id', ParseUUIDPipe)
    id: string,

    @Param('versionId', ParseUUIDPipe)
    versionId: string,

    @Body() dto: UpdateWorkoutVersionDto,
  ) {
    return this.workoutsService.updateVersion(
      tenant,
      id,
      versionId,
      dto,
    );
  }
}