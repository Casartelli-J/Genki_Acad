import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';

import { Prisma } from '../../generated/prisma/client';

import {
  Role,
  MembershipStatus,
  OrganizationStatus,
} from '../../generated/prisma/enums';

import { MembershipsRepository } from './memberships.repository';

import { CreateMembershipDto } from './dto/create-membership.dto';

import type {
  TenantContext,
} from './types/tenant-context.types';

@Injectable()
export class MembershipsService {
  constructor(
    private readonly membershipsRepository:
      MembershipsRepository,
  ) {}

  // TENANT CONTEXT

  async getTenantContext(
    organizationId: string,
    userId: string,
    db?: Prisma.TransactionClient,
  ): Promise<TenantContext> {
    const membership =
      await this.membershipsRepository.findActiveMembership(
        organizationId,
        userId,
        db,
      );

    if (!membership) {
      throw new NotFoundException(
        'Organization not found',
      );
    }

    if (
      membership.organization.status !==
      OrganizationStatus.ACTIVE
    ) {
      throw new ForbiddenException(
        'Organization is not active',
      );
    }

    return {
      organizationId: membership.organizationId,
      membershipId: membership.id,
      userId: membership.userId,
      roles: membership.roles.map(
        ({ role }) => role,
      ),
    };
  }

  // LIST MEMBERS

  async findAll(tenant: TenantContext) {
    this.ensureManager(tenant);

    return this.membershipsRepository
      .findAllByOrganization(
        tenant.organizationId,
      );
  }

  // INVITE MEMBER

  async create(
    tenant: TenantContext,
    dto: CreateMembershipDto,
  ) {
    return this.write(async (tx) => {
      const actor = await this.getTenantContext(
        tenant.organizationId,
        tenant.userId,
        tx,
      );

      if (!actor.roles.includes(Role.OWNER) && !actor.roles.includes(Role.ADMIN)) {
        if (!actor.roles.includes(Role.RECEPTIONIST) || dto.role !== Role.STUDENT) throw new ForbiddenException();
      }
      this.ensureAssignableRole(dto.role);

      if (
        dto.role === Role.ADMIN &&
        !actor.roles.includes(Role.OWNER)
      ) {
        throw new ForbiddenException(
          'Only owners can invite administrators',
        );
      }

      const user =
        await this.membershipsRepository.findActiveUser(
          dto.userId,
          tx,
        );

      if (!user) {
        throw new NotFoundException(
          'User not found',
        );
      }

      return this.membershipsRepository
        .createInvitation(
          actor.organizationId,
          user.id,
          dto.role,
          tx,
        );
    });
  }

  // MY INVITATIONS

  async findMyInvitations(userId: string) {
    return this.membershipsRepository
      .findMyInvitations(userId);
  }

  // ACCEPT INVITATION

  async accept(
    membershipId: string,
    userId: string,
  ) {
    return this.write(async (tx) => {
      const membership =
        await this.membershipsRepository
          .acceptInvitation(
            membershipId,
            userId,
            tx,
          );

      if (!membership) {
        throw new NotFoundException(
          'Invitation not found',
        );
      }

      const isStudent = membership.roles.some(
        ({ role }) => role === Role.STUDENT,
      );

      if (isStudent) {
        await this.membershipsRepository
          .ensureStudentEnrollment(
            membership.organizationId,
            membership.id,
            tx,
          );
      }

      return membership;
    });
  }

  // ADD ROLE TO ACTIVE MEMBERSHIP

  async addRole(
    tenant: TenantContext,
    membershipId: string,
    role: Role,
  ) {
    return this.write(async (tx) => {
      const actor = await this.getTenantContext(
        tenant.organizationId,
        tenant.userId,
        tx,
      );

      if (!actor.roles.includes(Role.OWNER)) {
        throw new ForbiddenException(
          'Only owners can assign roles',
        );
      }

      this.ensureAssignableRole(role);

      const membership =
        await this.membershipsRepository.findById(
          actor.organizationId,
          membershipId,
          tx,
        );

      if (!membership) {
        throw new NotFoundException(
          'Membership not found',
        );
      }

      if (
        membership.status !==
        MembershipStatus.ACTIVE
      ) {
        throw new ConflictException(
          'Membership is not active',
        );
      }

      if (membership.roles.some(({ role }) => role === Role.PERSONAL_TRAINER)) {
        throw new ForbiddenException("Personal role must remain exclusive");
      }

      await this.membershipsRepository.addRole(
        actor.organizationId,
        membershipId,
        role,
        tx,
      );

      if (role === Role.STUDENT) {
        await this.membershipsRepository
          .ensureStudentEnrollment(
            actor.organizationId,
            membershipId,
            tx,
          );
      }

      return this.membershipsRepository.findById(
        actor.organizationId,
        membershipId,
        tx,
      );
    });
  }

  // PRIVATE METHODS

  private ensureManager(
    tenant: TenantContext,
  ): void {
    const canManage =
      tenant.roles.includes(Role.OWNER) ||
      tenant.roles.includes(Role.ADMIN);

    if (!canManage) {
      throw new ForbiddenException(
        'Insufficient permissions',
      );
    }
  }

  private ensureAssignableRole(role: Role): void {
    if (role === Role.OWNER) {
      throw new ForbiddenException(
        'Owner role cannot be assigned',
      );
    }
  }

  private async write<T>(
    operation: (
      tx: Prisma.TransactionClient,
    ) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.membershipsRepository
        .transaction(operation);
    } catch (error) {
      if (
        error instanceof
        Prisma.PrismaClientKnownRequestError
      ) {
        if (error.code === 'P2002') {
          throw new ConflictException(
            'Membership already exists',
          );
        }

        if (error.code === 'P2034') {
          throw new ConflictException(
            'Concurrent operation. Please retry.',
          );
        }
      }

      throw error;
    }
  }
}