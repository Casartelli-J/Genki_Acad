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
