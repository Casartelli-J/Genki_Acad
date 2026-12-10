import { BadRequestException, ForbiddenException } from "@nestjs/common";
import { GymService } from "./gym.service";
import type { PrismaService } from "../../database/prisma.service";
import type { TenantContext } from "../memberships/types/tenant-context.types";
import { Role } from "../../generated/prisma/enums";

describe("GymService — permissões e isolamento", () => {
  const tenant = (role: Role): TenantContext => ({
    organizationId: "org-a",
    membershipId: "member-a",
    userId: "user-a",
    roles: [role],
  });
  const finance = jest.fn().mockResolvedValue([]);
  const plans = jest.fn().mockResolvedValue([]);
  const db = {
    gymInvoice: { findMany: finance },
    gymExpense: { findMany: finance },
    gymPlan: { findMany: plans },
  } as unknown as PrismaService;
  const service = new GymService(db);
  beforeEach(() => jest.clearAllMocks());
  it.each([Role.STUDENT, Role.TRAINER, Role.RECEPTIONIST])(
    "bloqueia faturamento geral para %s",
    async (role) => {
      await expect(service.finance(tenant(role))).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(finance).not.toHaveBeenCalled();
    },
  );
  it("restringe planos à organização do usuário", async () => {
    await service.plans(tenant(Role.ADMIN));
    expect(plans).toHaveBeenCalledWith(
      expect.objectContaining({ where: { organizationId: "org-a" } }),
    );
  });
  it("recepção deve selecionar um aluno para consultar contratos", async () => {
    await expect(
      service.contracts(tenant(Role.RECEPTIONIST)),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
  it("administração não consulta avaliações físicas", async () => {
    await expect(
      service.assessments(tenant(Role.ADMIN)),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
  it("aluno não publica ficha nem cria plano", async () => {
    await expect(
      service.savePlan(tenant(Role.STUDENT), {}),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      service.assignments(tenant(Role.ADMIN)),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});

describe("GymService — criação de contrato", () => {
  const tenant: TenantContext = {
    organizationId: "11111111-1111-4111-8111-111111111111",
    membershipId: "22222222-2222-4222-8222-222222222222",
    userId: "33333333-3333-4333-8333-333333333333",
    roles: [Role.ADMIN],
  };
  const enrollmentId = "44444444-4444-4444-8444-444444444444";
  const planId = "55555555-5555-4555-8555-555555555555";
  const payload = { enrollmentId, planId, startsAt: "2026-12-10" };
  const tx = {
    membership: { findFirst: jest.fn().mockResolvedValue({ roles: [{ role: Role.ADMIN }] }) },
    studentEnrollment: { findFirst: jest.fn().mockResolvedValue({ id: enrollmentId }) },
    gymPlan: { findFirst: jest.fn().mockResolvedValue({ id: planId, durationDays: 30, priceCents: 12990 }) },
    gymContract: { findFirst: jest.fn().mockResolvedValue(null), create: jest.fn().mockResolvedValue({ id: "contract-a" }) },
    auditEvent: { create: jest.fn().mockResolvedValue({}) },
  };
  const db = { $transaction: (fn: (client: typeof tx) => unknown) => fn(tx) } as unknown as PrismaService;
  const service = new GymService(db);
  beforeEach(() => { jest.clearAllMocks(); tx.gymContract.findFirst.mockResolvedValue(null); });
  it("herda a organização do contrato na mensalidade aninhada", async () => {
    await service.contract(tenant, payload);
    expect(tx.gymContract.create).toHaveBeenCalledWith({ data: {
      organizationId: tenant.organizationId,
      enrollmentId,
      planId,
      startsAt: new Date("2026-12-10"),
      endsAt: new Date("2027-01-09"),
      priceCents: 12990,
      invoices: { create: { enrollmentId, amountCents: 12990, dueAt: new Date("2026-12-10") } },
    } });
    expect(tx.auditEvent.create).toHaveBeenCalledTimes(1);
  });
  it("continua bloqueando contratos sobrepostos", async () => {
    tx.gymContract.findFirst.mockResolvedValueOnce({ id: "existing" });
    await expect(service.contract(tenant, payload)).rejects.toThrow("Já existe contrato no período");
    expect(tx.gymContract.create).not.toHaveBeenCalled();
  });
});
