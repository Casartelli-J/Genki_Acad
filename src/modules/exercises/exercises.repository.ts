import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';
import { Prisma } from '../../generated/prisma/client';

import type {
  MuscleGroup,
  TrackingType,
} from '../../generated/prisma/enums';

type CreateExerciseData = {
  name: string;
  description?: string | null;
  muscleGroup: MuscleGroup;
  trackingType: TrackingType;
  videoUrl?: string | null;
};

type UpdateExerciseData =
  Partial<CreateExerciseData> & {
    isActive?: boolean;
  };

@Injectable()
export class ExercisesRepository {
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

  // CREATE

  async create(
    organizationId: string,
    data: CreateExerciseData,
    db: Prisma.TransactionClient,
  ) {
    return db.exercise.create({
      data: {
        ...data,
        organizationId,
      },
    });
  }

  // FIND ALL

  async findAll(organizationId: string) {
    return this.prisma.exercise.findMany({
      where: {
        organizationId,
      },

      orderBy: [
        {
          isActive: 'desc',
        },
        {
          name: 'asc',
        },
      ],
    });
  }

  // FIND ONE

  async findOne(
    organizationId: string,
    exerciseId: string,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    return db.exercise.findFirst({
      where: {
        id: exerciseId,
        organizationId,
      },
    });
  }

  // UPDATE

  async update(
    organizationId: string,
    exerciseId: string,
    data: UpdateExerciseData,
    db: Prisma.TransactionClient,
  ) {
    return db.exercise.update({
      where: {
        organizationId_id: {
          organizationId,
          id: exerciseId,
        },
      },

      data,
    });
  }
}