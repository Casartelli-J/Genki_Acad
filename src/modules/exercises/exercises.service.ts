import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { Prisma } from '../../generated/prisma/client';
import { Role } from '../../generated/prisma/enums';

import { ExercisesRepository } from './exercises.repository';

import {
  MembershipsService,
} from '../memberships/memberships.service';

import { CreateExerciseDto } from './dto/create-exercise.dto';
import { UpdateExerciseDto } from './dto/update-exercise.dto';

import type {
  TenantContext,
} from '../memberships/types/tenant-context.types';

@Injectable()
export class ExercisesService {
  constructor(
    private readonly exercisesRepository: ExercisesRepository,
    private readonly membershipsService: MembershipsService,
  ) {}

  // CREATE

  async create(
    tenant: TenantContext,
    dto: CreateExerciseDto,
  ) {
    return this.write(tenant, async (actor, tx) => {
      return this.exercisesRepository.create(
        actor.organizationId,
        dto,
        tx,
      );
    });
  }

  // FIND ALL

  async findAll(tenant: TenantContext) {
    this.ensureReadAccess(tenant);

    return this.exercisesRepository.findAll(
      tenant.organizationId,
    );
  }

  // FIND ONE

  async findOne(
    tenant: TenantContext,
    exerciseId: string,
  ) {
    this.ensureReadAccess(tenant);

    return this.requireExercise(
      tenant.organizationId,
      exerciseId,
    );
  }

  // UPDATE

  async update(
    tenant: TenantContext,
    exerciseId: string,
    dto: UpdateExerciseDto,
  ) {
    return this.write(tenant, async (actor, tx) => {
      if (!actor.roles.includes(Role.TRAINER)) throw new ForbiddenException("Catálogo compartilhado: edição exclusiva do professor");
      if (
        !Object.values(dto).some(
          (value) => value !== undefined,
        )
      ) {
        throw new BadRequestException(
          'No fields provided',
        );
      }

      await this.requireExercise(
        actor.organizationId,
        exerciseId,
        tx,
      );

      return this.exercisesRepository.update(
        actor.organizationId,
        exerciseId,
        dto,
        tx,
      );
    });
  }

  // UPDATE STATUS

  async updateStatus(
    tenant: TenantContext,
    exerciseId: string,
    isActive: boolean,
  ) {
    return this.write(tenant, async (actor, tx) => {
      if (!actor.roles.includes(Role.TRAINER)) throw new ForbiddenException("Catálogo compartilhado: edição exclusiva do professor");
      await this.requireExercise(
        actor.organizationId,
        exerciseId,
        tx,
      );

      return this.exercisesRepository.update(
        actor.organizationId,
        exerciseId,
        { isActive },
        tx,
      );
    });
  }

  // PRIVATE METHODS

  private ensureTrainer(
    tenant: TenantContext,
  ): void {
    if (!(tenant.roles.includes(Role.TRAINER) || tenant.roles.includes(Role.PERSONAL_TRAINER))) {
      throw new ForbiddenException(
        'Trainer role required',
      );
    }
  }

  private ensureReadAccess(
    tenant: TenantContext,
  ): void {
    const allowedRoles: Role[] = [
      Role.OWNER,
      Role.ADMIN,
      Role.TRAINER,
    Role.PERSONAL_TRAINER,
    ];

    const hasPermission = allowedRoles.some(
      (role) => tenant.roles.includes(role),
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        'Insufficient permissions',
      );
    }
  }

  private async requireExercise(
    organizationId: string,
    exerciseId: string,
    db?: Prisma.TransactionClient,
  ) {
    const exercise =
      await this.exercisesRepository.findOne(
        organizationId,
        exerciseId,
        db,
      );

    if (!exercise) {
      throw new NotFoundException(
        'Exercise not found',
      );
    }

    return exercise;
  }

  private async write<T>(
    tenant: TenantContext,
    operation: (
      actor: TenantContext,
      tx: Prisma.TransactionClient,
    ) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.exercisesRepository.transaction(
        async (tx) => {
          const actor =
            await this.membershipsService.getTenantContext(
              tenant.organizationId,
              tenant.userId,
              tx,
            );

          this.ensureTrainer(actor);

          return operation(actor, tx);
        },
      );
    } catch (error) {
      if (
        error instanceof
        Prisma.PrismaClientKnownRequestError
      ) {
        if (error.code === 'P2034') {
          throw new ConflictException(
            'Concurrent operation. Please retry.',
          );
        }

        if (error.code === 'P2025') {
          throw new NotFoundException(
            'Exercise not found',
          );
        }
      }

      throw error;
    }
  }
}