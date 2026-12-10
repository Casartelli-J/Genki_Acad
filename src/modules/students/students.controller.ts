import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import { StudentsService } from './students.service';

import { UpdateStudentDto } from './dto/update-student.dto';
import { UpdateStudentStatusDto } from './dto/update-student-status.dto';
import { AssignTrainerDto } from './dto/assign-trainer.dto';

import { Role } from '../../generated/prisma/enums';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

import type {
  TenantContext,
} from '../memberships/types/tenant-context.types';

@Controller('organizations/:organizationId/students')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
export class StudentsController {
  constructor(
    private readonly studentsService: StudentsService,
  ) {}

  // LIST STUDENTS

  @Get()
  @Roles(Role.OWNER, Role.ADMIN, Role.RECEPTIONIST, Role.TRAINER, Role.PERSONAL_TRAINER)
  async findAll(
    @CurrentTenant() tenant: TenantContext,
  ) {
    return this.studentsService.findAll(tenant);
  }

  // MY ENROLLMENT

  @Get('me')
  @Roles(Role.STUDENT)
  async findMe(
    @CurrentTenant() tenant: TenantContext,
  ) {
    return this.studentsService.findMe(tenant);
  }

  // FIND STUDENT

  @Get(':id')
  @Roles(
    Role.OWNER,
    Role.ADMIN,
    Role.RECEPTIONIST,
    Role.TRAINER,
    Role.PERSONAL_TRAINER,
    Role.STUDENT,
  )
  async findOne(
    @CurrentTenant() tenant: TenantContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.studentsService.findOne(
      tenant,
      id,
    );
  }

  // UPDATE STUDENT

  @Patch(':id')
  @Roles(Role.OWNER, Role.ADMIN, Role.RECEPTIONIST)
  async update(
    @CurrentTenant() tenant: TenantContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStudentDto,
  ) {
    return this.studentsService.update(
      tenant,
      id,
      dto,
    );
  }

  // UPDATE STATUS

  @Patch(':id/status')
  @Roles(Role.OWNER, Role.ADMIN, Role.RECEPTIONIST)
  async updateStatus(
    @CurrentTenant() tenant: TenantContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStudentStatusDto,
  ) {
    return this.studentsService.updateStatus(
      tenant,
      id,
      dto.status,
    );
  }

  // LIST TRAINERS

  @Get(':id/trainers')
  @Roles(
    Role.OWNER,
    Role.ADMIN,
    Role.RECEPTIONIST,
    Role.TRAINER,
    Role.PERSONAL_TRAINER,
    Role.STUDENT,
  )
  async findTrainers(
    @CurrentTenant() tenant: TenantContext,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.studentsService.findTrainers(
      tenant,
      id,
    );
  }

  // ASSIGN TRAINER

  @Post(':id/trainers')
  @Roles(Role.OWNER, Role.ADMIN, Role.RECEPTIONIST)
  async assignTrainer(
    @CurrentTenant() tenant: TenantContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignTrainerDto,
  ) {
    return this.studentsService.assignTrainer(
      tenant,
      id,
      dto,
    );
  }

  // END TRAINER LINK

  @Delete(':id/trainers/:trainerId')
  @Roles(Role.OWNER, Role.ADMIN, Role.RECEPTIONIST)
  @HttpCode(HttpStatus.NO_CONTENT)
  async endTrainerLink(
    @CurrentTenant() tenant: TenantContext,

    @Param('id', ParseUUIDPipe)
    id: string,

    @Param('trainerId', ParseUUIDPipe)
    trainerId: string,
  ) {
    await this.studentsService.endTrainerLink(
      tenant,
      id,
      trainerId,
    );
  }
}