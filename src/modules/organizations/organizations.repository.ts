import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';

import { Prisma } from '../../generated/prisma/client';

import {
  OrganizationType,
  OrganizationStatus,
  MembershipStatus,
  Role,
} from '../../generated/prisma/enums';

type CreateOrganizationData = {
  name: string;
  slug: string;
  type: OrganizationType;
};

const membershipSelect = {
  id: true,
  status: true,

  roles: {
    select: {
      role: true,
    },
  },

  organization: {
    select: {
      id: true,
      name: true,
      slug: true,
      type: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
  },
} satisfies Prisma.MembershipSelect;

@Injectable()
export class OrganizationsRepository {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // CREATE

  async create(
    userId: string,
    data: CreateOrganizationData,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const organization =
        await tx.organization.create({
          data: {
            ...data,
            status: OrganizationStatus.ACTIVE,
          },
        });

      const membership =
        await tx.membership.create({
          data: {
            userId,
            organizationId: organization.id,
            status: MembershipStatus.ACTIVE,
          },
        });

      const roles: Role[] = [Role.OWNER];

      if (
        data.type === OrganizationType.PERSONAL_TRAINER
      ) {
        roles.push(Role.TRAINER);
      }

      await tx.membershipRole.createMany({
        data: roles.map((role) => ({
          membershipId: membership.id,
          organizationId: organization.id,
          role,
        })),
      });

      return tx.membership.findUniqueOrThrow({
        where: {
          id: membership.id,
        },
        select: membershipSelect,
      });
    });
  }

  // FIND ALL

  async findAllByUser(userId: string) {
    return this.prisma.membership.findMany({
      where: {
        userId,
        status: MembershipStatus.ACTIVE,
      },
      select: membershipSelect,
      orderBy: {
        joinedAt: 'desc',
      },
    });
  }

  // FIND ONE

  async findByIdForUser(
    organizationId: string,
    userId: string,
  ) {
    return this.prisma.membership.findFirst({
      where: {
        organizationId,
        userId,
        status: MembershipStatus.ACTIVE,
      },
      select: membershipSelect,
    });
  }

  // UPDATE

  async updateName(
    organizationId: string,
    userId: string,
    name: string,
  ) {
    return this.prisma.organization.updateMany({
      where: {
        id: organizationId,
        status: OrganizationStatus.ACTIVE,

        memberships: {
          some: {
            userId,
            status: MembershipStatus.ACTIVE,

            roles: {
              some: {
                role: {
                  in: [Role.OWNER, Role.ADMIN],
                },
              },
            },
          },
        },
      },

      data: {
        name,
      },
    });
  }
}