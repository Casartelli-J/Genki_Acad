import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';

import { ExercisesService } from './exercises.service';

import { CreateExerciseDto } from './dto/create-exercise.dto';
import { UpdateExerciseDto } from './dto/update-exercise.dto';
import { UpdateExerciseStatusDto } from './dto/update-exercise-status.dto';

import { Role } from '../../generated/prisma/enums';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

import type {
  TenantContext,
} from '../memberships/types/tenant-context.types';

@Controller('organizations/:organizationId/exercises')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
export class ExercisesController {
  constructor(
    private readonly exercisesService: ExercisesService,
  ) {}

  // CREATE

  @Post()
  @Roles(Role.TRAINER, Role.PERSONAL_TRAINER)
  async create(
    @CurrentTenant() tenant: TenantContext,
    @Body() dto: CreateExerciseDto,
  ) {
    return this.exercisesService.create(
      tenant,
      dto,
    );
  }

  // FIND ALL

  @Get()
  @Roles(Role.OWNER, Role.ADMIN, Role.TRAINER, Role.PERSONAL_TRAINER)
  async findAll(
    @CurrentTenant() tenant: TenantContext,
  ) {
    return this.exercisesService.findAll(tenant);
  }

  // FIND ONE

  @Get(':id')
  @Roles(Role.OWNER, Role.ADMIN, Role.TRAINER, Role.PERSONAL_TRAINER)
  async findOne(
    @CurrentTenant() tenant: TenantContext,

    @Param('id', ParseUUIDPipe)
    id: string,
  ) {
    return this.exercisesService.findOne(
      tenant,
      id,
    );
  }

  // UPDATE

  @Patch(':id')
  @Roles(Role.TRAINER, Role.PERSONAL_TRAINER)
  async update(
    @CurrentTenant() tenant: TenantContext,

    @Param('id', ParseUUIDPipe)
    id: string,

    @Body() dto: UpdateExerciseDto,
  ) {
    return this.exercisesService.update(
      tenant,
      id,
      dto,
    );
  }

  // UPDATE STATUS

  @Patch(':id/status')
  @Roles(Role.TRAINER, Role.PERSONAL_TRAINER)
  async updateStatus(
    @CurrentTenant() tenant: TenantContext,

    @Param('id', ParseUUIDPipe)
    id: string,

    @Body() dto: UpdateExerciseStatusDto,
  ) {
    return this.exercisesService.updateStatus(
      tenant,
      id,
      dto.isActive,
    );
  }
}