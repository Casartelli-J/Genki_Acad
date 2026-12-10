import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import {
  ConfigModule,
  ConfigService,
} from '@nestjs/config';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthRepository } from './auth.repository';
import { RegistrationService } from './registration.service';
import { RegistrationRepository } from './registration.repository';

import { UsersModule } from '../users/users.module';
import { PrismaModule } from '../../database/prisma.module';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@Module({
  imports: [
    UsersModule,
    PrismaModule,

    JwtModule.registerAsync({
      imports: [ConfigModule],

      inject: [ConfigService],

      useFactory: (config: ConfigService) => {
        const secret =
          config.getOrThrow<string>('JWT_SECRET');

        if (!/^[a-f0-9]{64}$/i.test(secret)) {
          throw new Error(
            'JWT_SECRET must be a 64-character hexadecimal secret',
          );
        }

        return {
          secret,

          signOptions: {
            algorithm: 'HS256',
            issuer: 'gym-api',
            audience: 'gym-api-client',
          },

          verifyOptions: {
            algorithms: ['HS256'],
            issuer: 'gym-api',
            audience: 'gym-api-client',
          },
        };
      },
    }),
  ],

  controllers: [AuthController],

  providers: [
    AuthService,
    AuthRepository,
    RegistrationService,
    RegistrationRepository,
    JwtAuthGuard,
  ],

  exports: [
    AuthService,
    JwtAuthGuard,
  ],
})
export class AuthModule {}