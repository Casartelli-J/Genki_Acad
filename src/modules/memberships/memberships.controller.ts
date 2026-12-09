import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import { MembershipsService } from './memberships.service';

import { CreateMembershipDto } from './dto/create-membership.dto';
import { AddRoleDto } from './dto/add-role.dto';

import { Role } from '../../generated/prisma/enums';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

import type {
  AuthPrincipal,
} from '../auth/types/auth.types';

import type {
  TenantContext,
} from './types/tenant-context.types';

@Controller()
@UseGuards(JwtAuthGuard)
export class MembershipsController {
  constructor(
    private readonly membershipsService:
      MembershipsService,
  ) {}

  // LIST MEMBERS

  @Get('organizations/:organizationId/memberships')
  @UseGuards(TenantGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN)
  async findAll(
    @CurrentTenant() tenant: TenantContext,
  ) {
    return this.membershipsService.findAll(
      tenant,
    );
  }

  // INVITE MEMBER

  @Post('organizations/:organizationId/memberships')
  @UseGuards(TenantGuard, RolesGuard)
  @Roles(Role.OWNER, Role.ADMIN, Role.RECEPTIONIST)
  async create(
    @CurrentTenant() tenant: TenantContext,
    @Body() dto: CreateMembershipDto,
  ) {
    return this.membershipsService.create(
      tenant,
      dto,
    );
  }

  // ADD ROLE

  @Post(
    'organizations/:organizationId/memberships/:membershipId/roles',
  )
  @UseGuards(TenantGuard, RolesGuard)
  @Roles(Role.OWNER)
  @HttpCode(HttpStatus.OK)
  async addRole(
    @CurrentTenant() tenant: TenantContext,
    @Param('membershipId', ParseUUIDPipe)
    membershipId: string,
    @Body() dto: AddRoleDto,
  ) {
    return this.membershipsService.addRole(
      tenant,
      membershipId,
      dto.role,
    );
  }

  // MY INVITATIONS

  @Get('memberships/invitations')
  async findMyInvitations(
    @CurrentUser() user: AuthPrincipal['user'],
  ) {
    return this.membershipsService
      .findMyInvitations(user.id);
  }

  // ACCEPT INVITATION

  @Post('memberships/:membershipId/accept')
  @HttpCode(HttpStatus.OK)
  async accept(
    @Param('membershipId', ParseUUIDPipe)
    membershipId: string,
    @CurrentUser() user: AuthPrincipal['user'],
  ) {
    return this.membershipsService.accept(
      membershipId,
      user.id,
    );
  }
}