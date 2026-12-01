import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { PrismaModule } from './database/prisma.module';

import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';

import {
  OrganizationsModule,
} from './modules/organizations/organizations.module';

import {
  MembershipsModule,
} from './modules/memberships/memberships.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    PrismaModule,
    UsersModule,
    AuthModule,
    OrganizationsModule,
    MembershipsModule,
  ],
})
export class AppModule {}