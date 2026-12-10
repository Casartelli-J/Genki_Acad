import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { Role } from '../../generated/prisma/enums';

import { TrainersRepository } from './trainers.repository';

import type {
  TenantContext,
} from '../memberships/types/tenant-context.types';

@Injectable()
export class TrainersService {
  constructor(
    private readonly trainersRepository: TrainersRepository,
  ) {}

  // FIND ALL

  async findAll(tenant: TenantContext) {
    if (!this.isManager(tenant) && !tenant.roles.includes(Role.RECEPTIONIST)) {
      throw new ForbiddenException(
        'Insufficient permissions',
      );
    }

    return this.trainersRepository.findAll(
      tenant.organizationId,
    );
  }

  // FIND MY PROFILE

  async findMe(tenant: TenantContext) {
    this.ensureTrainer(tenant);

    return this.findOne(
      tenant,
      tenant.membershipId,
    );
  }

  // FIND ONE

  async findOne(
    tenant: TenantContext,
    trainerMembershipId: string,
  ) {
    this.ensureAccess(
      tenant,
      trainerMembershipId,
    );

    const trainer =
      await this.trainersRepository.findOne(
        tenant.organizationId,
        trainerMembershipId,
      );

    if (!trainer) {
      throw new NotFoundException(
        'Trainer not found',
      );
    }

    return trainer;
  }

  // FIND MY STUDENTS

  async findMyStudents(tenant: TenantContext) {
    this.ensureTrainer(tenant);

    return this.findStudents(
      tenant,
      tenant.membershipId,
    );
  }

  // FIND TRAINER STUDENTS

  async findStudents(
    tenant: TenantContext,
    trainerMembershipId: string,
  ) {
    await this.findOne(
      tenant,
      trainerMembershipId,
    );

    return this.trainersRepository.findStudents(
      tenant.organizationId,
      trainerMembershipId,
    );
  }

  // PRIVATE METHODS

  private isManager(
    tenant: TenantContext,
  ): boolean {
    return (
      tenant.roles.includes(Role.OWNER) ||
      tenant.roles.includes(Role.ADMIN)
    );
  }

  private ensureTrainer(
    tenant: TenantContext,
  ): void {
    if (!(tenant.roles.includes(Role.TRAINER) || tenant.roles.includes(Role.PERSONAL_TRAINER))) {
      throw new ForbiddenException(
        'Trainer role required',
      );
    }
  }

  private ensureAccess(
    tenant: TenantContext,
    trainerMembershipId: string,
  ): void {
    if (this.isManager(tenant)) {
      return;
    }

    const isOwnMembership =
      (tenant.roles.includes(Role.TRAINER) || tenant.roles.includes(Role.PERSONAL_TRAINER)) &&
      tenant.membershipId === trainerMembershipId;

    if (!isOwnMembership) {
      throw new NotFoundException(
        'Trainer not found',
      );
    }
  }
}