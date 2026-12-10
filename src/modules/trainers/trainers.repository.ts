import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';
import { Prisma } from '../../generated/prisma/client';

import {
  Role,
  MembershipStatus,
} from '../../generated/prisma/enums';

const trainerSelect = {
  id: true,
  organizationId: true,
  userId: true,
  status: true,
  joinedAt: true,

  roles: {
    select: {
      role: true,
    },
  },

  user: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
} satisfies Prisma.MembershipSelect;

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
export class TrainersRepository {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // FIND ALL TRAINERS

  async findAll(organizationId: string) {
    return this.prisma.membership.findMany({
      where: {
        ...activeTrainer,
        organizationId,
      },

      select: trainerSelect,

      orderBy: {
        user: {
          name: 'asc',
        },
      },
    });
  }

  // FIND ONE TRAINER

  async findOne(
    organizationId: string,
    membershipId: string,
  ) {
    return this.prisma.membership.findFirst({
      where: {
        ...activeTrainer,
        organizationId,
        id: membershipId,
      },

      select: trainerSelect,
    });
  }

  // FIND TRAINER STUDENTS

  async findStudents(
    organizationId: string,
    trainerMembershipId: string,
  ) {
    return this.prisma.studentEnrollment.findMany({
      where: {
        organizationId,

        membership: {
          status: MembershipStatus.ACTIVE,

          user: {
            isActive: true,
          },

          roles: {
            some: {
              role: Role.STUDENT,
            },
          },
        },

        trainerLinks: {
          some: {
            organizationId,
            trainerMembershipId,
            endedAt: null,
            trainer: activeTrainer,
          },
        },
      },

      select: {
        id: true,
        organizationId: true,
        membershipId: true,
        objective: true,
        birthDate: true,
        status: true,
        enrolledAt: true,

        membership: {
          select: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },

      orderBy: {
        enrolledAt: 'desc',
      },
    });
  }
}