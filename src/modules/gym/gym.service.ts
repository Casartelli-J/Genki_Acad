import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";
import { Prisma, Role } from "../../generated/prisma/client";
import type { TenantContext } from "../memberships/types/tenant-context.types";
import { isUUID, isEmail } from "class-validator";
import * as argon2 from "argon2";

type Body = Record<string, unknown>;
const text = (v: unknown, max = 200) => {
  if (typeof v !== "string" || !v.trim() || v.length > max)
    throw new BadRequestException("Texto inválido");
  return v.trim();
};
const id = (v: unknown) => {
  if (typeof v !== "string" || !isUUID(v))
    throw new BadRequestException("ID inválido");
  return v;
};
const num = (v: unknown, min: number, max: number, integer = true) => {
  if (
    typeof v !== "number" ||
    !Number.isFinite(v) ||
    v < min ||
    v > max ||
    (integer && !Number.isInteger(v))
  )
    throw new BadRequestException("Valor numérico inválido");
  return v;
};
const date = (v: unknown) => {
  if (typeof v !== "string" || !v || !Number.isFinite(Date.parse(v)))
    throw new BadRequestException("Data inválida");
  return new Date(v);
};
const bool = (v: unknown) => {
  if (typeof v !== "boolean")
    throw new BadRequestException("Valor booleano inválido");
  return v;
};
const studentInclude = {
  membership: { select: { user: { select: { name: true, email: true } } } },
} as const;
const versionInclude = {
  days: {
    orderBy: { position: "asc" },
    include: { exercises: { orderBy: { position: "asc" } } },
  },
} as const;
const manager = (t: TenantContext) =>
  t.roles.some((r) => r === Role.OWNER || r === Role.ADMIN);
const desk = (t: TenantContext) =>
  manager(t) || t.roles.includes(Role.RECEPTIONIST);
const requireRole = (allowed: boolean) => {
  if (!allowed) throw new ForbiddenException();
};
const trainer = (t: TenantContext) => t.roles.includes(Role.TRAINER);
const student = (t: TenantContext) => t.roles.includes(Role.STUDENT);
@Injectable()
export class GymService {
  constructor(private readonly db: PrismaService) {}
  private async write<T>(
    t: TenantContext,
    action: string,
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ) {
    try {
      return await this.db.$transaction(
        async (tx) => {
          const current = await tx.membership.findFirst({
            where: {
              id: t.membershipId,
              organizationId: t.organizationId,
              status: "ACTIVE",
              user: { isActive: true },
              organization: { status: "ACTIVE" },
            },
            include: { roles: true },
          });
          if (
            !current ||
            t.roles.some((r) => !current.roles.some((x) => x.role === r))
          )
            throw new ForbiddenException();
          const result = await fn(tx);
          await tx.auditEvent.create({
            data: {
              organizationId: t.organizationId,
              actorId: t.membershipId,
              action,
              targetId:
                typeof result === "object" && result && "id" in result
                  ? String(result.id)
                  : undefined,
            },
          });
          return result;
        },
        { isolationLevel: "Serializable" },
      );
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        ["P2002", "P2034"].includes(e.code)
      )
        throw new ConflictException(
          "Registro duplicado ou operação concorrente. Atualize e tente novamente.",
        );
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        e.code === "P2025"
      )
        throw new NotFoundException("Registro não encontrado");
      throw e;
    }
  }
  private scope(t: TenantContext): Prisma.StudentEnrollmentWhereInput {
    return {
      organizationId: t.organizationId,
      OR: [
        ...(student(t) ? [{ membershipId: t.membershipId }] : []),
        ...(trainer(t)
          ? [
              {
                trainerLinks: {
                  some: { trainerMembershipId: t.membershipId, endedAt: null },
                },
              },
            ]
          : []),
      ],
    };
  }
  private async enrollment(
    t: TenantContext,
    db: Prisma.TransactionClient,
    value: unknown,
    all = false,
  ) {
    const r = await db.studentEnrollment.findFirst({
      where: {
        ...(all ? { organizationId: t.organizationId } : this.scope(t)),
        id: id(value),
      },
    });
    if (!r) throw new NotFoundException("Aluno não encontrado");
    return r;
  }
  private async own(t: TenantContext, db: Prisma.TransactionClient) {
    requireRole(student(t));
    const r = await db.studentEnrollment.findFirst({
      where: { organizationId: t.organizationId, membershipId: t.membershipId },
    });
    if (!r) throw new NotFoundException("Matrícula não encontrada");
    return r;
  }
  private async ownedVersion(
    t: TenantContext,
    db: Prisma.TransactionClient,
    v: unknown,
    status: "DRAFT" | "PUBLISHED",
  ) {
    requireRole(trainer(t));
    const r = await db.workoutPlanVersion.findFirst({
      where: {
        organizationId: t.organizationId,
        id: id(v),
        status,
        workoutPlan: { createdById: t.membershipId, archivedAt: null },
      },
      include: versionInclude,
    });
    if (!r) throw new NotFoundException("Versão não encontrada");
    return r;
  }
  async registerStudent(t: TenantContext, b: Body) {
    requireRole(desk(t));
    const name = text(b.name, 100),
      email = text(b.email, 254).toLowerCase(),
      password = b.password;
    if (
      name.length < 2 ||
      !isEmail(email) ||
      typeof password !== "string" ||
      password.length < 15 ||
      password.length > 128
    )
      throw new BadRequestException("Nome, e-mail ou senha inicial inválidos");
    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
    return this.write(t, "student.register", async (tx) => {
      if (await tx.user.findUnique({ where: { email } }))
        throw new ConflictException(
          "Conta já existente. Utilize o convite por ID.",
        );
      const user = await tx.user.create({
        data: { name, email, passwordHash },
      });
      const membership = await tx.membership.create({
        data: {
          organizationId: t.organizationId,
          userId: user.id,
          status: "ACTIVE",
        },
      });
      await tx.membershipRole.create({
        data: {
          organizationId: t.organizationId,
          membershipId: membership.id,
          role: "STUDENT",
        },
      });
      return tx.studentEnrollment.create({
        data: { organizationId: t.organizationId, membershipId: membership.id },
      });
    });
  }
  async plans(t: TenantContext) {
    requireRole(desk(t));
    return this.db.gymPlan.findMany({
      where: { organizationId: t.organizationId },
      orderBy: { name: "asc" },
    });
  }
  async modalities(t: TenantContext) {
    return this.db.modality.findMany({
      where: {
        organizationId: t.organizationId,
        ...(!manager(t) ? { isActive: true } : {}),
      },
      orderBy: { name: "asc" },
    });
  }
  async savePlan(t: TenantContext, b: Body, key?: string) {
    requireRole(manager(t));
    return this.write(t, "plan.save", async (tx) => {
      const data = {
        name: text(b.name),
        priceCents: num(b.priceCents, 0, 100000000),
        durationDays: num(b.durationDays, 1, 3660),
        isActive: bool(b.isActive),
      };
      return key
        ? tx.gymPlan.update({
            where: {
              organizationId_id: {
                organizationId: t.organizationId,
                id: id(key),
              },
            },
            data,
          })
        : tx.gymPlan.create({
            data: { ...data, organizationId: t.organizationId },
          });
    });
  }
  async saveModality(t: TenantContext, b: Body, key?: string) {
    requireRole(manager(t));
    return this.write(t, "modality.save", async (tx) => {
      const data = { name: text(b.name), isActive: bool(b.isActive) };
      return key
        ? tx.modality.update({
            where: {
              organizationId_id: {
                organizationId: t.organizationId,
                id: id(key),
              },
            },
            data,
          })
        : tx.modality.create({
            data: { ...data, organizationId: t.organizationId },
          });
    });
  }
  async contracts(t: TenantContext, enrollmentId?: string) {
    requireRole(desk(t) || student(t));
    if (!manager(t) && t.roles.includes(Role.RECEPTIONIST) && !enrollmentId)
      throw new BadRequestException(
        "Selecione um aluno para consultar seus contratos",
      );
    const e = desk(t)
      ? enrollmentId
        ? await this.enrollment(t, this.db, enrollmentId, true)
        : undefined
      : await this.own(t, this.db);
    return this.db.gymContract.findMany({
      where: {
        organizationId: t.organizationId,
        ...(e ? { enrollmentId: e.id } : {}),
      },
      include: {
        plan: true,
        enrollment: { include: studentInclude },
        invoices: true,
      },
      orderBy: { endsAt: "desc" },
    });
  }
  async contractStats(t: TenantContext) {
    requireRole(desk(t));
    const now = new Date(),
      where = {
        organizationId: t.organizationId,
        canceledAt: null,
        startsAt: { lte: now },
        endsAt: { gt: now },
      };
    const [active, expiring] = await Promise.all([
      this.db.gymContract.count({ where }),
      this.db.gymContract.count({
        where: {
          ...where,
          endsAt: { gt: now, lte: new Date(now.getTime() + 7 * 86400000) },
        },
      }),
    ]);
    return { active, expiring };
  }
  async contract(t: TenantContext, b: Body) {
    requireRole(desk(t));
    return this.write(t, "contract.create", async (tx) => {
      const e = await this.enrollment(t, tx, b.enrollmentId, true);
      const p = await tx.gymPlan.findFirst({
        where: {
          id: id(b.planId),
          organizationId: t.organizationId,
          isActive: true,
        },
      });
      if (!p) throw new NotFoundException("Plano indisponível");
      const startsAt = date(b.startsAt),
        endsAt = new Date(startsAt.getTime() + p.durationDays * 86400000);
      if (
        await tx.gymContract.findFirst({
          where: {
            organizationId: t.organizationId,
            enrollmentId: e.id,
            canceledAt: null,
            startsAt: { lt: endsAt },
            endsAt: { gt: startsAt },
          },
        })
      )
        throw new ConflictException("Já existe contrato no período");
      const price =
        b.discountCents === undefined
          ? p.priceCents
          : (requireRole(manager(t)),
            p.priceCents - num(b.discountCents, 0, p.priceCents));
      return tx.gymContract.create({
        data: {
          organizationId: t.organizationId,
          enrollmentId: e.id,
          planId: p.id,
          startsAt,
          endsAt,
          priceCents: price,
          invoices: {
            create: {
              // organizationId and contractId are inherited from the parent contract.
              enrollmentId: e.id,
              amountCents: price,
              dueAt: startsAt,
            },
          },
        },
      });
    });
  }
  async pay(t: TenantContext, key: string, b: Body) {
    requireRole(desk(t));
    return this.write(t, "invoice.pay", async (tx) => {
      const r = await tx.gymInvoice.findFirst({
        where: {
          organizationId: t.organizationId,
          id: id(key),
          paidAt: null,
          refundedAt: null,
        },
      });
      if (!r)
        throw new NotFoundException("Mensalidade pendente não encontrada");
      const method = text(b.paymentMethod);
      if (!["PIX", "CASH", "CARD", "OTHER"].includes(method))
        throw new BadRequestException("Forma de pagamento inválida");
      return tx.gymInvoice.update({
        where: { id: r.id },
        data: { paidAt: new Date(), paymentMethod: method },
      });
    });
  }
  async refund(t: TenantContext, key: string) {
    requireRole(manager(t));
    return this.write(t, "invoice.refund", async (tx) => {
      const r = await tx.gymInvoice.findFirst({
        where: {
          organizationId: t.organizationId,
          id: id(key),
          paidAt: { not: null },
          refundedAt: null,
        },
      });
      if (!r) throw new NotFoundException("Pagamento não encontrado");
      return tx.gymInvoice.update({
        where: { id: r.id },
        data: { refundedAt: new Date() },
      });
    });
  }
  async expense(t: TenantContext, b: Body) {
    requireRole(manager(t));
    return this.write(t, "expense.create", (tx) =>
      tx.gymExpense.create({
        data: {
          organizationId: t.organizationId,
          description: text(b.description),
          amountCents: num(b.amountCents, 1, 100000000),
          occurredAt: date(b.occurredAt),
        },
      }),
    );
  }
  async finance(t: TenantContext) {
    requireRole(manager(t));
    const where = { organizationId: t.organizationId };
    const [invoices, expenses] = await Promise.all([
      this.db.gymInvoice.findMany({
        where,
        include: { enrollment: { include: studentInclude } },
        orderBy: { dueAt: "desc" },
      }),
      this.db.gymExpense.findMany({ where, orderBy: { occurredAt: "desc" } }),
    ]);
    return { invoices, expenses };
  }
  async access(t: TenantContext, key?: string) {
    requireRole(desk(t) || trainer(t) || student(t));
    const e = key ? await this.enrollment(t, this.db, key, desk(t)) : undefined;
    return this.db.accessEvent.findMany({
      where: {
        organizationId: t.organizationId,
        ...(e
          ? { enrollmentId: e.id }
          : desk(t)
            ? {}
            : { enrollment: this.scope(t) }),
      },
      include: { enrollment: { include: studentInclude } },
      orderBy: { occurredAt: "desc" },
      take: 200,
    });
  }
  async check(t: TenantContext, b: Body) {
    requireRole(desk(t));
    return this.write(t, "access.register", async (tx) => {
      const e = await this.enrollment(t, tx, b.enrollmentId, true);
      const kind = text(b.kind);
      if (!["IN", "OUT"].includes(kind))
        throw new BadRequestException("Tipo inválido");
      const now = new Date();
      const last = await tx.accessEvent.findFirst({
        where: {
          organizationId: t.organizationId,
          enrollmentId: e.id,
          allowed: true,
        },
        orderBy: { occurredAt: "desc" },
      });
      const valid = await tx.gymContract.findFirst({
        where: {
          organizationId: t.organizationId,
          enrollmentId: e.id,
          canceledAt: null,
          startsAt: { lte: now },
          endsAt: { gt: now },
          invoices: { some: { paidAt: { not: null }, refundedAt: null } },
        },
      });
      const active = await tx.membership.findFirst({
        where: {
          id: e.membershipId,
          status: "ACTIVE",
          user: { isActive: true },
        },
      });
      const allowed =
        kind === "OUT"
          ? last?.kind === "IN"
          : !!valid && !!active && e.status === "ACTIVE" && last?.kind !== "IN";
      return tx.accessEvent.create({
        data: {
          organizationId: t.organizationId,
          enrollmentId: e.id,
          kind,
          allowed,
          reason: allowed
            ? null
            : "Matrícula/pagamento inválido ou sequência de acesso incorreta",
        },
      });
    });
  }
  async assessments(t: TenantContext, key?: string) {
    requireRole(trainer(t) || student(t));
    const e = key ? await this.enrollment(t, this.db, key) : undefined;
    return this.db.physicalAssessment.findMany({
      where: {
        organizationId: t.organizationId,
        ...(e ? { enrollmentId: e.id } : { enrollment: this.scope(t) }),
      },
      include: { enrollment: { include: studentInclude } },
      orderBy: { assessedAt: "desc" },
    });
  }
  async assess(t: TenantContext, b: Body) {
    requireRole(trainer(t));
    return this.write(t, "assessment.create", async (tx) => {
      const e = await tx.studentEnrollment.findFirst({
        where: {
          organizationId: t.organizationId,
          id: id(b.enrollmentId),
          trainerLinks: {
            some: { trainerMembershipId: t.membershipId, endedAt: null },
          },
        },
      });
      if (!e) throw new NotFoundException("Aluno não vinculado");
      return tx.physicalAssessment.create({
        data: {
          organizationId: t.organizationId,
          enrollmentId: e.id,
          trainerId: t.membershipId,
          weightKg: num(b.weightKg, 1, 500, false),
          heightCm: num(b.heightCm, 30, 300, false),
          waistCm: b.waistCm == null ? null : num(b.waistCm, 10, 400, false),
          notes: b.notes ? text(b.notes, 2000) : null,
        },
      });
    });
  }
  async classes(t: TenantContext) {
    requireRole(desk(t) || trainer(t) || student(t));
    const own =
      student(t) && !desk(t) && !trainer(t) ? await this.own(t, this.db) : null;
    const rows = await this.db.gymClass.findMany({
      where: {
        organizationId: t.organizationId,
        ...(trainer(t) && !desk(t) ? { trainerId: t.membershipId } : {}),
      },
      include: {
        modality: true,
        trainer: { select: { user: { select: { name: true } } } },
        _count: { select: { bookings: true } },
        bookings: {
          where: own
            ? { enrollmentId: own.id }
            : desk(t) || trainer(t)
              ? {}
              : { enrollmentId: "00000000-0000-0000-0000-000000000000" },
          include: { enrollment: { include: studentInclude } },
        },
      },
      orderBy: { startsAt: "asc" },
    });
    return rows;
  }
  async createClass(t: TenantContext, b: Body) {
    requireRole(trainer(t) || manager(t));
    return this.write(t, "class.create", async (tx) => {
      const trainerId = trainer(t) ? t.membershipId : id(b.trainerId);
      if (
        !(await tx.membership.findFirst({
          where: {
            id: trainerId,
            organizationId: t.organizationId,
            status: "ACTIVE",
            roles: { some: { role: "TRAINER" } },
          },
        }))
      )
        throw new NotFoundException("Professor não encontrado");
      const modalityId = id(b.modalityId);
      if (
        !(await tx.modality.findFirst({
          where: {
            id: modalityId,
            organizationId: t.organizationId,
            isActive: true,
          },
        }))
      )
        throw new NotFoundException("Modalidade não encontrada");
      const startsAt = date(b.startsAt);
      if (startsAt <= new Date())
        throw new BadRequestException("Horário deve ser futuro");
      return tx.gymClass.create({
        data: {
          organizationId: t.organizationId,
          trainerId,
          modalityId,
          startsAt,
          capacity: num(b.capacity, 1, 1000),
        },
      });
    });
  }
  async book(t: TenantContext, key: string, b: Body, cancel = false) {
    requireRole(student(t) || t.roles.includes(Role.RECEPTIONIST));
    return this.write(t, cancel ? "class.cancel" : "class.book", async (tx) => {
      const e = t.roles.includes(Role.RECEPTIONIST)
        ? await this.enrollment(t, tx, b.enrollmentId, true)
        : await this.own(t, tx);
      const c = await tx.gymClass.findFirst({
        where: {
          organizationId: t.organizationId,
          id: id(key),
          startsAt: { gt: new Date() },
        },
        include: { _count: { select: { bookings: true } } },
      });
      if (!c) throw new NotFoundException("Aula futura não encontrada");
      if (cancel) {
        const r = await tx.classBooking.deleteMany({
          where: {
            organizationId: t.organizationId,
            classId: c.id,
            enrollmentId: e.id,
            attended: false,
          },
        });
        if (!r.count) throw new NotFoundException("Reserva não encontrada");
        return r;
      }
      if (e.status !== "ACTIVE" || c._count.bookings >= c.capacity)
        throw new ConflictException("Sem vagas ou matrícula inativa");
      return tx.classBooking.create({
        data: {
          organizationId: t.organizationId,
          classId: c.id,
          enrollmentId: e.id,
        },
      });
    });
  }
  async attendance(t: TenantContext, key: string, b: Body) {
    requireRole(trainer(t));
    return this.write(t, "class.attendance", async (tx) => {
      const r = await tx.classBooking.findFirst({
        where: {
          id: id(key),
          organizationId: t.organizationId,
          gymClass: {
            trainerId: t.membershipId,
            startsAt: { lte: new Date() },
          },
        },
      });
      if (!r) throw new NotFoundException("Reserva não encontrada");
      return tx.classBooking.update({
        where: { id: r.id },
        data: { attended: bool(b.attended) },
      });
    });
  }
  async audit(t: TenantContext) {
    requireRole(manager(t));
    return this.db.auditEvent.findMany({
      where: { organizationId: t.organizationId },
      include: { actor: { select: { user: { select: { name: true } } } } },
      orderBy: { occurredAt: "desc" },
      take: 500,
    });
  }
  async employeeStatus(t: TenantContext, key: string, b: Body) {
    requireRole(manager(t));
    return this.write(t, "membership.status", async (tx) => {
      const r = await tx.membership.findFirst({
        where: { organizationId: t.organizationId, id: id(key) },
        include: { roles: true },
      });
      if (
        !r ||
        r.id === t.membershipId ||
        r.roles.some(
          (x) =>
            x.role === "OWNER" ||
            (x.role === "ADMIN" && !t.roles.includes(Role.OWNER)),
        )
      )
        throw new ForbiddenException();
      if (!r.roles.some((x) => x.role !== "STUDENT") || r.status === "INVITED")
        throw new BadRequestException("Funcionário não elegível");
      return tx.membership.update({
        where: { id: r.id },
        data: { status: bool(b.active) ? "ACTIVE" : "INACTIVE" },
      });
    });
  }
  async profile(t: TenantContext, b: Body) {
    requireRole(student(t));
    return this.write(t, "profile.update", async (tx) => {
      const e = await this.own(t, tx);
      const name = text(b.name, 100);
      if (b.birthDate && date(b.birthDate) > new Date())
        throw new BadRequestException("Nascimento inválido");
      await tx.user.update({ where: { id: t.userId }, data: { name } });
      return tx.studentEnrollment.update({
        where: { id: e.id },
        data: {
          birthDate: b.birthDate ? date(b.birthDate) : null,
          objective: b.objective ? text(b.objective, 500) : null,
        },
      });
    });
  }
  async password(t: TenantContext, b: Body) {
    const old = b.currentPassword,
      next = b.newPassword;
    if (
      typeof old !== "string" ||
      old.length > 128 ||
      typeof next !== "string" ||
      next.length > 128 ||
      next.length < 15
    )
      throw new BadRequestException("Senha mínima de 15 caracteres");
    return this.write(t, "password.change", async (tx) => {
      const u = await tx.user.findUniqueOrThrow({ where: { id: t.userId } });
      if (!(await argon2.verify(u.passwordHash, old)))
        throw new ForbiddenException("Senha atual incorreta");
      await tx.user.update({
        where: { id: u.id },
        data: { passwordHash: await argon2.hash(next) },
      });
      await tx.authSession.updateMany({
        where: { userId: u.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return { success: true };
    });
  }
  async addDay(t: TenantContext, key: string, b: Body) {
    return this.write(t, "workout.day", async (tx) => {
      const v = await this.ownedVersion(t, tx, key, "DRAFT");
      return tx.workoutDay.create({
        data: {
          organizationId: t.organizationId,
          versionId: v.id,
          name: text(b.name),
          position: Math.max(0, ...v.days.map((d) => d.position)) + 1,
        },
      });
    });
  }
  async addExercise(t: TenantContext, key: string, dayId: string, b: Body) {
    return this.write(t, "workout.exercise", async (tx) => {
      const v = await this.ownedVersion(t, tx, key, "DRAFT");
      const day = v.days.find((d) => d.id === id(dayId));
      if (!day) throw new NotFoundException("Dia não encontrado");
      const ex = await tx.exercise.findFirst({
        where: {
          organizationId: t.organizationId,
          id: id(b.exerciseId),
          isActive: true,
        },
      });
      if (!ex) throw new NotFoundException("Exercício indisponível");
      const sets = num(b.sets, 1, 30),
        restSeconds = num(b.restSeconds, 0, 3600);
      const reps = ex.trackingType === "REPS" ? num(b.reps, 1, 1000) : null;
      return tx.workoutExercise.create({
        data: {
          organizationId: t.organizationId,
          workoutDayId: day.id,
          exerciseId: ex.id,
          exerciseNameSnapshot: ex.name,
          trackingTypeSnapshot: ex.trackingType,
          position: Math.max(0, ...day.exercises.map((x) => x.position)) + 1,
          sets,
          minReps: reps,
          maxReps: reps,
          targetLoadKg:
            ex.trackingType === "REPS" && b.loadKg != null
              ? num(b.loadKg, 0, 2000, false)
              : null,
          durationSeconds:
            ex.trackingType === "TIME"
              ? num(b.durationSeconds, 1, 86400)
              : null,
          targetDistanceMeters:
            ex.trackingType === "DISTANCE"
              ? num(b.distanceMeters, 1, 100000, false)
              : null,
          restSeconds,
          notes: b.notes ? text(b.notes, 2000) : null,
        },
      });
    });
  }
  async removeExercise(
    t: TenantContext,
    key: string,
    dayId: string,
    exId: string,
  ) {
    return this.write(t, "workout.exercise.remove", async (tx) => {
      const v = await this.ownedVersion(t, tx, key, "DRAFT");
      const day = v.days.find((d) => d.id === id(dayId));
      const ex = day?.exercises.find((e) => e.id === id(exId));
      if (!ex) throw new NotFoundException("Exercício não encontrado");
      return tx.workoutExercise.delete({ where: { id: ex.id } });
    });
  }
  async publish(t: TenantContext, key: string) {
    return this.write(t, "workout.publish", async (tx) => {
      const v = await this.ownedVersion(t, tx, key, "DRAFT");
      if (!v.days.length || v.days.some((d) => !d.exercises.length))
        throw new BadRequestException(
          "Inclua exercícios em todos os dias antes de publicar",
        );
      return tx.workoutPlanVersion.update({
        where: { id: v.id },
        data: { status: "PUBLISHED", publishedAt: new Date() },
      });
    });
  }
  async assign(t: TenantContext, key: string, b: Body) {
    return this.write(t, "workout.assign", async (tx) => {
      const v = await this.ownedVersion(t, tx, key, "PUBLISHED");
      const e = await tx.studentEnrollment.findFirst({
        where: {
          organizationId: t.organizationId,
          id: id(b.enrollmentId),
          status: "ACTIVE",
          trainerLinks: {
            some: { trainerMembershipId: t.membershipId, endedAt: null },
          },
        },
      });
      if (!e) throw new NotFoundException("Aluno ativo não vinculado");
      const startDate = date(b.startDate),
        endDate = b.endDate ? date(b.endDate) : null;
      if (endDate && endDate < startDate)
        throw new BadRequestException("Data final inválida");
      if (
        await tx.workoutAssignment.findFirst({
          where: {
            organizationId: t.organizationId,
            enrollmentId: e.id,
            versionId: v.id,
            status: "ACTIVE",
            ...(endDate ? { startDate: { lte: endDate } } : {}),
            OR: [{ endDate: null }, { endDate: { gte: startDate } }],
          },
        })
      )
        throw new ConflictException("Ficha já atribuída no período");
      return tx.workoutAssignment.create({
        data: {
          organizationId: t.organizationId,
          enrollmentId: e.id,
          versionId: v.id,
          assignedById: t.membershipId,
          startDate,
          endDate,
        },
      });
    });
  }
  async assignments(t: TenantContext, key?: string) {
    requireRole(trainer(t) || student(t));
    const e = key ? await this.enrollment(t, this.db, key) : undefined;
    return this.db.workoutAssignment.findMany({
      where: {
        organizationId: t.organizationId,
        ...(e ? { enrollmentId: e.id } : { enrollment: this.scope(t) }),
      },
      include: {
        version: { include: versionInclude },
        sessions: {
          include: { exerciseLogs: { include: { sets: true } } },
          orderBy: { startedAt: "desc" },
        },
        enrollment: { include: studentInclude },
      },
      orderBy: { createdAt: "desc" },
    });
  }
  async execute(t: TenantContext, key: string, b: Body) {
    requireRole(student(t));
    return this.write(t, "workout.execute", async (tx) => {
      const e = await this.own(t, tx);
      const today = new Date(new Date().toISOString().slice(0, 10));
      const a = await tx.workoutAssignment.findFirst({
        where: {
          organizationId: t.organizationId,
          id: id(key),
          enrollmentId: e.id,
          status: "ACTIVE",
          startDate: { lte: today },
          OR: [{ endDate: null }, { endDate: { gte: today } }],
        },
        include: { version: { include: versionInclude } },
      });
      if (!a || e.status !== "ACTIVE")
        throw new ForbiddenException("Ficha indisponível");
      const day = a.version.days.find((d) => d.id === id(b.dayId));
      if (!day) throw new NotFoundException("Dia não encontrado");
      if (!Array.isArray(b.logs) || b.logs.length !== day.exercises.length)
        throw new BadRequestException("Registre todos os exercícios");
      const logs = b.logs as Body[];
      const records = day.exercises.map((ex) => {
        const entry = logs.find((l) => l.exerciseId === ex.id);
        if (
          !entry ||
          !Array.isArray(entry.sets) ||
          entry.sets.length !== ex.sets
        )
          throw new BadRequestException("Registre todas as séries");
        const sets = (entry.sets as Body[]).map((s, i) => {
          const completed = bool(s.completed);
          return {
            organizationId: t.organizationId,
            setNumber: i + 1,
            completed,
            repetitions:
              completed && ex.trackingTypeSnapshot === "REPS"
                ? num(s.repetitions, 1, 1000)
                : null,
            loadKg:
              completed && ex.trackingTypeSnapshot === "REPS"
                ? num(s.loadKg, 0, 2000, false)
                : null,
            durationSeconds:
              completed && ex.trackingTypeSnapshot === "TIME"
                ? num(s.durationSeconds, 1, 86400)
                : null,
            distanceMeters:
              completed && ex.trackingTypeSnapshot === "DISTANCE"
                ? num(s.distanceMeters, 1, 100000, false)
                : null,
          };
        });
        return {
          organizationId: t.organizationId,
          workoutDayId: day.id,
          workoutExerciseId: ex.id,
          status: sets.every((s) => s.completed)
            ? ("COMPLETED" as const)
            : sets.some((s) => s.completed)
              ? ("PENDING" as const)
              : ("SKIPPED" as const),
          sets: { create: sets },
        };
      });
      return tx.workoutSession.create({
        data: {
          organizationId: t.organizationId,
          assignmentId: a.id,
          versionId: a.versionId,
          workoutDayId: day.id,
          status: "COMPLETED",
          finishedAt: new Date(),
          exerciseLogs: { create: records },
        },
      });
    });
  }
}
