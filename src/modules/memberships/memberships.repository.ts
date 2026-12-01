import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';
import { Prisma } from '../../generated/prisma/client';

import {
  Role,
  MembershipStatus,
  OrganizationStatus,
} from '../../generated/prisma/enums';

const membershipSelect = {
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

  organization: {
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
    },
  },
} satisfies Prisma.MembershipSelect;

@Injectable()
export class MembershipsRepository {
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

  // FIND ACTIVE MEMBERSHIP

  async findActiveMembership(
    organizationId: string,
    userId: string,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    return db.membership.findFirst({
      where: {
        organizationId,
        userId,
        status: MembershipStatus.ACTIVE,

        user: {
          isActive: true,
        },
      },
      select: membershipSelect,
    });
  }

  // LIST MEMBERS

  async findAllByOrganization(
    organizationId: string,
  ) {
    return this.prisma.membership.findMany({
      where: {
        organizationId,
      },
      select: membershipSelect,
      orderBy: {
        joinedAt: 'desc',
      },
    });
  }

  // FIND ACTIVE USER

  async findActiveUser(
    userId: string,
    db: Prisma.TransactionClient,
  ) {
    return db.user.findFirst({
      where: {
        id: userId,
        isActive: true,
      },
      select: {
        id: true,
      },
    });
  }

  // CREATE INVITATION

  async createInvitation(
    organizationId: string,
    userId: string,
    role: Role,
    db: Prisma.TransactionClient,
  ) {
    const membership = await db.membership.create({
      data: {
        organizationId,
        userId,
        status: MembershipStatus.INVITED,
      },
    });

    await db.membershipRole.create({
      data: {
        organizationId,
        membershipId: membership.id,
        role,
      },
    });

    return this.findById(
      organizationId,
      membership.id,
      db,
    );
  }

  // FIND MEMBERSHIP BY ID

  async findById(
    organizationId: string,
    membershipId: string,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    return db.membership.findFirst({
      where: {
        id: membershipId,
        organizationId,
      },
      select: membershipSelect,
    });
  }

  // LIST MY INVITATIONS

  async findMyInvitations(userId: string) {
    return this.prisma.membership.findMany({
      where: {
        userId,
        status: MembershipStatus.INVITED,

        organization: {
          status: OrganizationStatus.ACTIVE,
        },
      },
      select: membershipSelect,
    });
  }

  // ACCEPT INVITATION

  async acceptInvitation(
    membershipId: string,
    userId: string,
    db: Prisma.TransactionClient,
  ) {
    const result = await db.membership.updateMany({
      where: {
        id: membershipId,
        userId,
        status: MembershipStatus.INVITED,

        user: {
          isActive: true,
        },

        organization: {
          status: OrganizationStatus.ACTIVE,
        },
      },

      data: {
        status: MembershipStatus.ACTIVE,
        joinedAt: new Date(),
      },
    });

    if (result.count === 0) {
      return null;
    }

    return db.membership.findUniqueOrThrow({
      where: {
        id: membershipId,
      },
      select: membershipSelect,
    });
  }

  // ADD ROLE

  async addRole(
    organizationId: string,
    membershipId: string,
    role: Role,
    db: Prisma.TransactionClient,
  ) {
    return db.membershipRole.createMany({
      data: [
        {
          organizationId,
          membershipId,
          role,
        },
      ],
      skipDuplicates: true,
    });
  }

  // CREATE STUDENT ENROLLMENT

  async ensureStudentEnrollment(
    organizationId: string,
    membershipId: string,
    db: Prisma.TransactionClient,
  ) {
    return db.studentEnrollment.upsert({
      where: {
        membershipId,
      },
      update: {},
      create: {
        organizationId,
        membershipId,
      },
    });
  }
}