import { Module } from "@nestjs/common";
import { PrismaModule } from "../../database/prisma.module";
import { AuthModule } from "../auth/auth.module";
import { MembershipsModule } from "../memberships/memberships.module";
import { GymController } from "./gym.controller";
import { GymService } from "./gym.service";
import { PublicCatalogController } from "./public-catalog.controller";
@Module({
  imports: [PrismaModule, AuthModule, MembershipsModule],
  controllers: [GymController, PublicCatalogController],
  providers: [GymService],
})
export class GymModule {}
