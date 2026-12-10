import {
  Injectable,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';

import { Prisma } from '../../generated/prisma/client';

import {
  Role,
  OrganizationStatus,
} from '../../generated/prisma/enums';

import { OrganizationsRepository } from './organizations.repository';

import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { isPlatformAdmin } from '../auth/platform-admin';

@Injectable()
export class OrganizationsService {
  constructor(
    private readonly organizationsRepository:
      OrganizationsRepository,
  ) {}

  // CREATE

  async create(
    userId: string,
    dto: CreateOrganizationDto,
  ) {
    if (!isPlatformAdmin(userId)) {
      throw new ForbiddenException('Only platform administrators can create organizations');
    }
    try {
      return await this.organizationsRepository.create(
        userId,
        dto,
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Organization slug already exists',
        );
      }

      throw error;
    }
  }

  // FIND ALL

  async findAll(userId: string) {
    return this.organizationsRepository.findAllByUser(
      userId,
    );
  }

  // FIND ONE

  async findOne(
    organizationId: string,
    userId: string,
  ) {
    const membership =
      await this.organizationsRepository.findByIdForUser(
        organizationId,
        userId,
      );

    if (!membership) {
      throw new NotFoundException(
        'Organization not found',
      );
    }

    return membership;
  }

  // UPDATE

  async update(
    organizationId: string,
    userId: string,
    dto: UpdateOrganizationDto,
  ) {
    const membership = await this.findOne(
      organizationId,
      userId,
    );

    const canManage = membership.roles.some(
      ({ role }) =>
        role === Role.OWNER ||
        role === Role.ADMIN,
    );

    if (!canManage) {
      throw new ForbiddenException(
        'Insufficient permissions',
      );
    }

    if (
      membership.organization.status !==
      OrganizationStatus.ACTIVE
    ) {
      throw new ConflictException(
        'Organization is not active',
      );
    }

    const result =
      await this.organizationsRepository.updateName(
        organizationId,
        userId,
        dto.name,
      );

    if (result.count === 0) {
      throw new ConflictException(
        'Organization or permissions have changed',
      );
    }

    return this.findOne(
      organizationId,
      userId,
    );
  }
}