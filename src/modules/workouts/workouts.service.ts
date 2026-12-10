import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import { Prisma } from '../../generated/prisma/client';

import {
  Role,
  WorkoutVersionStatus,
} from '../../generated/prisma/enums';

import { WorkoutsRepository } from './workouts.repository';

import {
  MembershipsService,
} from '../memberships/memberships.service';

import { CreateWorkoutDto } from './dto/create-workout.dto';

import {
  UpdateWorkoutVersionDto,
} from './dto/update-workout-version.dto';

import type {
  TenantContext,
} from '../memberships/types/tenant-context.types';

@Injectable()
export class WorkoutsService {
  constructor(
    private readonly workoutsRepository: WorkoutsRepository,
    private readonly membershipsService: MembershipsService,
  ) {}

  // CREATE PLAN AND INITIAL VERSION

  async create(
    tenant: TenantContext,
    dto: CreateWorkoutDto,
  ) {
    return this.write(tenant, async (actor, tx) => {
      const plan =
        await this.workoutsRepository.createPlan(
          actor.organizationId,
          actor.membershipId,
          tx,
        );

      await this.workoutsRepository.createVersion(
        actor.organizationId,
        plan.id,
        actor.membershipId,
        1,
        dto,
        tx,
      );

      return this.requirePlan(
        {
          organizationId: actor.organizationId,
          id: plan.id,
        },
        tx,
      );
    });
  }

  // FIND ALL

  async findAll(tenant: TenantContext) {
    return this.workoutsRepository.findAll(
      this.buildReadScope(tenant),
    );
  }

  // FIND ONE

  async findOne(
    tenant: TenantContext,
    workoutPlanId: string,
  ) {
    return this.requirePlan({
      ...this.buildReadScope(tenant),
      id: workoutPlanId,
    });
  }

  // CREATE NEW VERSION

  async createVersion(
    tenant: TenantContext,
    workoutPlanId: string,
  ) {
    return this.write(tenant, async (actor, tx) => {
      const plan = await this.requireOwnedPlan(
        actor,
        workoutPlanId,
        tx,
      );

      const hasDraft = plan.versions.some(
        (version) =>
          version.status === WorkoutVersionStatus.DRAFT,
      );

      if (hasDraft) {
        throw new ConflictException(
          'This workout already has a draft version',
        );
      }

      const latestVersion = plan.versions[0];

      if (
        !latestVersion ||
        latestVersion.status !== WorkoutVersionStatus.PUBLISHED
      ) {
        throw new ConflictException(
          'The latest version must be published',
        );
      }

      const newVersion =
        await this.workoutsRepository.createVersion(
          actor.organizationId,
          plan.id,
          actor.membershipId,
          latestVersion.version + 1,
          {
            name: latestVersion.name,
            description: latestVersion.description,
          },
          tx,
        );

      await this.workoutsRepository.cloneDays(
        actor.organizationId,
        newVersion.id,
        latestVersion,
        tx,
      );

      return this.workoutsRepository.findVersion(
        actor.organizationId,
        plan.id,
        newVersion.id,
        tx,
      );
    });
  }

  // UPDATE DRAFT VERSION

  async updateVersion(
    tenant: TenantContext,
    workoutPlanId: string,
    versionId: string,
    dto: UpdateWorkoutVersionDto,
  ) {
    return this.write(tenant, async (actor, tx) => {
      if (
        dto.name === undefined &&
        dto.description === undefined
      ) {
        throw new BadRequestException(
          'No fields provided',
        );
      }

      await this.requireOwnedPlan(
        actor,
        workoutPlanId,
        tx,
      );

      const version =
        await this.workoutsRepository.findVersion(
          actor.organizationId,
          workoutPlanId,
          versionId,
          tx,
        );

      if (!version) {
        throw new NotFoundException(
          'Workout version not found',
        );
      }

      if (
        version.status !== WorkoutVersionStatus.DRAFT
      ) {
        throw new ConflictException(
          'Only draft versions can be updated',
        );
      }

      return this.workoutsRepository.updateVersion(
        actor.organizationId,
        versionId,
        dto,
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

  private isManager(
    tenant: TenantContext,
  ): boolean {
    return (
      tenant.roles.includes(Role.OWNER) ||
      tenant.roles.includes(Role.ADMIN)
    );
  }

  private buildReadScope(
    tenant: TenantContext,
  ): Prisma.WorkoutPlanWhereInput {
    if (this.isManager(tenant)) {
      return {
        organizationId: tenant.organizationId,
      };
    }

    this.ensureTrainer(tenant);

    return {
      organizationId: tenant.organizationId,
      createdById: tenant.membershipId,
    };
  }

  private async requirePlan(
    where: Prisma.WorkoutPlanWhereInput,
    db?: Prisma.TransactionClient,
  ) {
    const plan =
      await this.workoutsRepository.findOne(
        where,
        db,
      );

    if (!plan) {
      throw new NotFoundException(
        'Workout plan not found',
      );
    }

    return plan;
  }

  private async requireOwnedPlan(
    tenant: TenantContext,
    workoutPlanId: string,
    db: Prisma.TransactionClient,
  ) {
    this.ensureTrainer(tenant);

    const plan = await this.requirePlan(
      {
        id: workoutPlanId,
        organizationId: tenant.organizationId,
        createdById: tenant.membershipId,
      },
      db,
    );

    if (plan.archivedAt !== null) {
      throw new ConflictException(
        'Workout plan is archived',
      );
    }

    return plan;
  }

  private async write<T>(
    tenant: TenantContext,

    operation: (
      actor: TenantContext,
      tx: Prisma.TransactionClient,
    ) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.workoutsRepository.transaction(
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
        if (error.code === 'P2002') {
          throw new ConflictException(
            'Conflicting workout data',
          );
        }

        if (error.code === 'P2034') {
          throw new ConflictException(
            'Concurrent operation. Please retry.',
          );
        }

        if (error.code === 'P2025') {
          throw new NotFoundException(
            'Workout resource not found',
          );
        }
      }

      throw error;
    }
  }
}