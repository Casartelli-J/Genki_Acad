import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';
import { Prisma } from '../../generated/prisma/client';

import {
  WorkoutVersionStatus,
} from '../../generated/prisma/enums';

import type {
  CreateWorkoutDto,
} from './dto/create-workout.dto';

import type {
  UpdateWorkoutVersionDto,
} from './dto/update-workout-version.dto';

const versionInclude = {
  days: {
    orderBy: {
      position: 'asc',
    },

    include: {
      exercises: {
        orderBy: {
          position: 'asc',
        },
      },
    },
  },
} satisfies Prisma.WorkoutPlanVersionInclude;

const planInclude = {
  versions: {
    orderBy: {
      version: 'desc',
    },

    include: versionInclude,
  },
} satisfies Prisma.WorkoutPlanInclude;

type WorkoutVersionWithDays =
  Prisma.WorkoutPlanVersionGetPayload<{
    include: typeof versionInclude;
  }>;

@Injectable()
export class WorkoutsRepository {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // TRANSACTION

  async transaction<T>(
    operation: (
      tx: Prisma.TransactionClient,
    ) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(operation, {
      isolationLevel:
        Prisma.TransactionIsolationLevel.Serializable,
    });
  }

  // CREATE WORKOUT PLAN

  async createPlan(
    organizationId: string,
    membershipId: string,
    db: Prisma.TransactionClient,
  ) {
    return db.workoutPlan.create({
      data: {
        organizationId,
        createdById: membershipId,
      },
    });
  }

  // CREATE WORKOUT VERSION

  async createVersion(
    organizationId: string,
    workoutPlanId: string,
    membershipId: string,
    version: number,
    data: CreateWorkoutDto,
    db: Prisma.TransactionClient,
  ) {
    return db.workoutPlanVersion.create({
      data: {
        organizationId,
        workoutPlanId,
        createdById: membershipId,
        version,

        name: data.name,
        description: data.description,

        status: WorkoutVersionStatus.DRAFT,
      },
    });
  }

  // FIND ALL WORKOUT PLANS

  async findAll(
    where: Prisma.WorkoutPlanWhereInput,
  ) {
    return this.prisma.workoutPlan.findMany({
      where,

      include: {
        versions: {
          orderBy: {
            version: 'desc',
          },
          take: 1,
        },
      },

      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // FIND ONE WORKOUT PLAN

  async findOne(
    where: Prisma.WorkoutPlanWhereInput,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    return db.workoutPlan.findFirst({
      where,
      include: planInclude,
    });
  }

  // FIND WORKOUT VERSION

  async findVersion(
    organizationId: string,
    workoutPlanId: string,
    versionId: string,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    return db.workoutPlanVersion.findFirst({
      where: {
        id: versionId,
        organizationId,
        workoutPlanId,
      },

      include: versionInclude,
    });
  }

  // UPDATE WORKOUT VERSION

  async updateVersion(
    organizationId: string,
    versionId: string,
    data: UpdateWorkoutVersionDto,
    db: Prisma.TransactionClient,
  ) {
    return db.workoutPlanVersion.update({
      where: {
        organizationId_id: {
          organizationId,
          id: versionId,
        },
      },

      data: {
        name: data.name,
        description: data.description,
      },

      include: versionInclude,
    });
  }

  // CLONE DAYS AND EXERCISES

  async cloneDays(
    organizationId: string,
    newVersionId: string,
    source: WorkoutVersionWithDays,
    db: Prisma.TransactionClient,
  ): Promise<void> {
    for (const day of source.days) {
      const newDay = await db.workoutDay.create({
        data: {
          organizationId,
          versionId: newVersionId,
          name: day.name,
          position: day.position,
        },
      });

      if (day.exercises.length === 0) {
        continue;
      }

      await db.workoutExercise.createMany({
        data: day.exercises.map((exercise) => ({
          organizationId,

          workoutDayId: newDay.id,
          exerciseId: exercise.exerciseId,

          exerciseNameSnapshot:
            exercise.exerciseNameSnapshot,

          trackingTypeSnapshot:
            exercise.trackingTypeSnapshot,

          position: exercise.position,
          sets: exercise.sets,
          minReps: exercise.minReps,
          maxReps: exercise.maxReps,

          targetLoadKg: exercise.targetLoadKg,
          durationSeconds: exercise.durationSeconds,

          targetDistanceMeters:
            exercise.targetDistanceMeters,

          restSeconds: exercise.restSeconds,
          notes: exercise.notes,
        })),
      });
    }
  }
}