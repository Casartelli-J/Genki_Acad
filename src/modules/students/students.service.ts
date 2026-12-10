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
  EnrollmentStatus,
  MembershipStatus,
} from '../../generated/prisma/enums';

import { StudentsRepository } from './students.repository';

import {
  MembershipsService,
} from '../memberships/memberships.service';

import { UpdateStudentDto } from './dto/update-student.dto';
import { AssignTrainerDto } from './dto/assign-trainer.dto';

import type {
  TenantContext,
} from '../memberships/types/tenant-context.types';

@Injectable()
export class StudentsService {
  constructor(
    private readonly studentsRepository: StudentsRepository,
    private readonly membershipsService: MembershipsService,
  ) {}

  // FIND ALL STUDENTS

  async findAll(tenant: TenantContext) {
    this.ensureRole(
      tenant,
      Role.OWNER,
      Role.ADMIN,
      Role.RECEPTIONIST,
      Role.TRAINER,
    Role.PERSONAL_TRAINER,
    );

    return this.studentsRepository.findAll(
      this.buildScope(tenant, false),
    );
  }

  // FIND MY ENROLLMENT

  async findMe(tenant: TenantContext) {
    this.ensureRole(tenant, Role.STUDENT);

    return this.requireStudent({
      organizationId: tenant.organizationId,
      membershipId: tenant.membershipId,
    });
  }

  // FIND ONE STUDENT

  async findOne(
    tenant: TenantContext,
    enrollmentId: string,
  ) {
    return this.requireStudent({
      ...this.buildScope(tenant),
      id: enrollmentId,
    });
  }

  // UPDATE STUDENT

  async update(
    tenant: TenantContext,
    enrollmentId: string,
    dto: UpdateStudentDto,
  ) {
    return this.write(tenant, async (actor, tx) => {
      this.ensureRole(
        actor,
        Role.OWNER,
        Role.ADMIN,
        Role.RECEPTIONIST,
      );

      if (
        dto.birthDate === undefined &&
        dto.objective === undefined
      ) {
        throw new BadRequestException(
          'No fields provided',
        );
      }

      if (
        !this.isManager(actor) &&
        dto.birthDate !== undefined
      ) {
        throw new ForbiddenException(
          'Only managers can update birth date',
        );
      }

      await this.requireStudent(
        {
          ...this.buildScope(actor, false),
          id: enrollmentId,

          ...(!this.isManager(actor)
            ? { status: EnrollmentStatus.ACTIVE }
            : {}),
        },
        tx,
      );

      const data: Prisma.StudentEnrollmentUpdateInput = {};

      if (dto.objective !== undefined) {
        data.objective = dto.objective;
      }

      if (dto.birthDate !== undefined) {
        if (dto.birthDate === null) {
          data.birthDate = null;
        } else {
          const birthDate = new Date(
            `${dto.birthDate}T00:00:00.000Z`,
          );

          if (
            Number.isNaN(birthDate.getTime()) ||
            birthDate.getTime() > Date.now()
          ) {
            throw new BadRequestException(
              'Invalid birth date',
            );
          }

          data.birthDate = birthDate;
        }
      }

      return this.studentsRepository.update(
        actor.organizationId,
        enrollmentId,
        data,
        tx,
      );
    });
  }

  // UPDATE ENROLLMENT STATUS

  async updateStatus(
    tenant: TenantContext,
    enrollmentId: string,
    status: EnrollmentStatus,
  ) {
    return this.write(tenant, async (actor, tx) => {
      this.ensureManager(actor);

      await this.requireStudent(
        {
          organizationId: actor.organizationId,
          id: enrollmentId,
        },
        tx,
      );

      if (status === EnrollmentStatus.ACTIVE) {
        const activeStudent =
          await this.studentsRepository.findOne(
            {
              organizationId: actor.organizationId,
              id: enrollmentId,
              membership: this.activeStudentMembership(),
            },
            tx,
          );

        if (!activeStudent) {
          throw new ConflictException(
            'Student membership is not active',
          );
        }
      }

      return this.studentsRepository.update(
        actor.organizationId,
        enrollmentId,
        { status },
        tx,
      );
    });
  }

  // LIST STUDENT TRAINERS

  async findTrainers(
    tenant: TenantContext,
    enrollmentId: string,
  ) {
    const result =
      await this.studentsRepository.findTrainers({
        ...this.buildScope(tenant),
        id: enrollmentId,
      });

    if (!result) {
      throw new NotFoundException(
        'Student not found',
      );
    }

    return result.trainerLinks;
  }

  // ASSIGN TRAINER

  async assignTrainer(
    tenant: TenantContext,
    enrollmentId: string,
    dto: AssignTrainerDto,
  ) {
    return this.write(tenant, async (actor, tx) => {
      this.ensureRole(actor, Role.OWNER, Role.ADMIN, Role.RECEPTIONIST);

      await this.requireStudent(
        {
          id: enrollmentId,
          organizationId: actor.organizationId,
          status: EnrollmentStatus.ACTIVE,
          membership: this.activeStudentMembership(),
        },
        tx,
      );

      const trainer =
        await this.studentsRepository.findActiveTrainer(
          actor.organizationId,
          dto.trainerMembershipId,
          tx,
        );

      if (!trainer) {
        throw new NotFoundException(
          'Active trainer not found',
        );
      }

      return this.studentsRepository.assignTrainer(
        actor.organizationId,
        enrollmentId,
        trainer.id,
        tx,
      );
    });
  }

  // END TRAINER LINK

  async endTrainerLink(
    tenant: TenantContext,
    enrollmentId: string,
    trainerMembershipId: string,
  ): Promise<void> {
    await this.write(tenant, async (actor, tx) => {
      this.ensureRole(actor, Role.OWNER, Role.ADMIN, Role.RECEPTIONIST);

      await this.requireStudent(
        {
          organizationId: actor.organizationId,
          id: enrollmentId,
        },
        tx,
      );

      const result =
        await this.studentsRepository.endTrainerLink(
          actor.organizationId,
          enrollmentId,
          trainerMembershipId,
          tx,
        );

      if (result.count === 0) {
        throw new NotFoundException(
          'Active trainer link not found',
        );
      }
    });
  }

  // PRIVATE METHODS

  private isManager(tenant: TenantContext): boolean {
    return (
      tenant.roles.includes(Role.OWNER) ||
      tenant.roles.includes(Role.ADMIN) || tenant.roles.includes(Role.RECEPTIONIST)
    );
  }

  private ensureManager(tenant: TenantContext): void {
    this.ensureRole(tenant, Role.OWNER, Role.ADMIN);
  }

  private ensureRole(
    tenant: TenantContext,
    ...roles: Role[]
  ): void {
    if (!roles.some((role) => tenant.roles.includes(role))) {
      throw new ForbiddenException(
        'Insufficient permissions',
      );
    }
  }

  private activeStudentMembership():
    Prisma.MembershipWhereInput {
    return {
      status: MembershipStatus.ACTIVE,

      user: {
        isActive: true,
      },

      roles: {
        some: {
          role: Role.STUDENT,
        },
      },
    };
  }

  private buildScope(
    tenant: TenantContext,
    allowSelf = true,
  ): Prisma.StudentEnrollmentWhereInput {
    const base = {
      organizationId: tenant.organizationId,
    };

    if (this.isManager(tenant)) {
      return base;
    }

    const conditions:
      Prisma.StudentEnrollmentWhereInput[] = [];

    if ((tenant.roles.includes(Role.TRAINER) || tenant.roles.includes(Role.PERSONAL_TRAINER))) {
      conditions.push({
        membership: this.activeStudentMembership(),

        trainerLinks: {
          some: {
            organizationId: tenant.organizationId,
            trainerMembershipId: tenant.membershipId,
            endedAt: null,
          },
        },
      });
    }

    if (
      allowSelf &&
      tenant.roles.includes(Role.STUDENT)
    ) {
      conditions.push({
        membershipId: tenant.membershipId,
      });
    }

    if (conditions.length === 0) {
      throw new ForbiddenException(
        'Insufficient permissions',
      );
    }

    return {
      ...base,
      OR: conditions,
    };
  }

  private async requireStudent(
    where: Prisma.StudentEnrollmentWhereInput,
    db?: Prisma.TransactionClient,
  ) {
    const student =
      await this.studentsRepository.findOne(where, db);

    if (!student) {
      throw new NotFoundException(
        'Student not found',
      );
    }

    return student;
  }

  private async write<T>(
    tenant: TenantContext,
    operation: (
      actor: TenantContext,
      tx: Prisma.TransactionClient,
    ) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.studentsRepository.transaction(
        async (tx) => {
          const actor =
            await this.membershipsService.getTenantContext(
              tenant.organizationId,
              tenant.userId,
              tx,
            );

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
            'Trainer already assigned to student',
          );
        }

        if (error.code === 'P2034') {
          throw new ConflictException(
            'Concurrent operation. Please retry.',
          );
        }
      }

      throw error;
    }
  }
}