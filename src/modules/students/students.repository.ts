import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';
import { Prisma } from '../../generated/prisma/client';

import {
  Role,
  MembershipStatus,
} from '../../generated/prisma/enums';

const studentSelect = {
  id: true,
  organizationId: true,
  membershipId: true,
  birthDate: true,
  objective: true,
  status: true,
  enrolledAt: true,

  membership: {
    select: {
      id: true,
      status: true,

      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  },
} satisfies Prisma.StudentEnrollmentSelect;

const activeTrainer = {
  status: MembershipStatus.ACTIVE,

  user: {
    isActive: true,
  },

  roles: {
    some: {
      role: { in: [Role.TRAINER, Role.PERSONAL_TRAINER] },
    },
  },
} satisfies Prisma.MembershipWhereInput;

@Injectable()
export class StudentsRepository {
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

  // FIND ALL

  async findAll(
    where: Prisma.StudentEnrollmentWhereInput,
  ) {
    return this.prisma.studentEnrollment.findMany({
      where,
      select: studentSelect,

      orderBy: {
        enrolledAt: 'desc',
      },
    });
  }

  // FIND ONE

  async findOne(
    where: Prisma.StudentEnrollmentWhereInput,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    return db.studentEnrollment.findFirst({
      where,
      select: studentSelect,
    });
  }

  // UPDATE STUDENT

  async update(
    organizationId: string,
    enrollmentId: string,
    data: Prisma.StudentEnrollmentUpdateInput,
    db: Prisma.TransactionClient,
  ) {
    return db.studentEnrollment.update({
      where: {
        organizationId_id: {
          organizationId,
          id: enrollmentId,
        },
      },
      data,
      select: studentSelect,
    });
  }

  // FIND ACTIVE TRAINER

  async findActiveTrainer(
    organizationId: string,
    membershipId: string,
    db: Prisma.TransactionClient,
  ) {
    return db.membership.findFirst({
      where: {
        ...activeTrainer,
        organizationId,
        id: membershipId,
      },
      select: {
        id: true,
      },
    });
  }

  // LIST STUDENT TRAINERS

  async findTrainers(
    where: Prisma.StudentEnrollmentWhereInput,
  ) {
    return this.prisma.studentEnrollment.findFirst({
      where,

      select: {
        trainerLinks: {
          where: {
            endedAt: null,
            trainer: activeTrainer,
          },

          select: {
            id: true,
            trainerMembershipId: true,
            assignedAt: true,

            trainer: {
              select: {
                user: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  // ASSIGN TRAINER

  async assignTrainer(
    organizationId: string,
    enrollmentId: string,
    trainerMembershipId: string,
    db: Prisma.TransactionClient,
  ) {
    return db.trainerStudent.create({
      data: {
        organizationId,
        enrollmentId,
        trainerMembershipId,
      },
    });
  }

  // END TRAINER LINK

  async endTrainerLink(
    organizationId: string,
    enrollmentId: string,
    trainerMembershipId: string,
    db: Prisma.TransactionClient,
  ) {
    return db.trainerStudent.updateMany({
      where: {
        organizationId,
        enrollmentId,
        trainerMembershipId,
        endedAt: null,
      },

      data: {
        endedAt: new Date(),
      },
    });
  }
}