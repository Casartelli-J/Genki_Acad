import { Controller, Get, Param, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";
@Controller("public/organizations")
export class PublicCatalogController {
  constructor(private readonly db: PrismaService) {}
  @Get(":slug/catalog") async catalog(@Param("slug") slug: string) {
    const org = await this.db.organization.findFirst({
      where: { slug, status: "ACTIVE" },
      select: {
        name: true,
        gymPlans: {
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            priceCents: true,
            durationDays: true,
          },
          orderBy: { name: "asc" },
        },
        modalities: {
          where: { isActive: true },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        },
      },
    });
    if (!org) throw new NotFoundException("Academia não encontrada");
    return org;
  }
}
