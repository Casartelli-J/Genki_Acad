import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { MembershipStatus, OrganizationStatus, OrganizationType, Role } from '../../generated/prisma/enums';

export type BusinessRegistrationData = {
  name: string;
  email: string;
  passwordHash: string;
  organizationName: string;
  slug: string;
  type: OrganizationType;
};

@Injectable()
export class RegistrationRepository {
  constructor(private readonly db: PrismaService) {}

  async create(data: BusinessRegistrationData) {
    return this.db.$transaction(async tx => {
      // Never attach a new business to an existing email without authentication.
      const user = await tx.user.create({
        data: { name: data.name, email: data.email, passwordHash: data.passwordHash },
        select: { id: true, name: true, email: true },
      });
      const organization = await tx.organization.create({
        data: { name: data.organizationName, slug: data.slug, type: data.type, status: OrganizationStatus.ACTIVE },
        select: { id: true, name: true, slug: true, type: true },
      });
      const membership = await tx.membership.create({
        data: { userId: user.id, organizationId: organization.id, status: MembershipStatus.ACTIVE },
        select: { id: true },
      });
      const roles: Role[] = [Role.OWNER];
      if (data.type === OrganizationType.PERSONAL_TRAINER) roles.push(Role.TRAINER);
      await tx.membershipRole.createMany({ data: roles.map(role => ({
        membershipId: membership.id, organizationId: organization.id, role,
      })) });
      return { user, organization, roles };
    });
  }
}
