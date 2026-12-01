import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { AuthService } from '../../modules/auth/auth.service';

import type {
  AuthenticatedRequest,
} from '../../modules/auth/types/auth.types';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
  ) {}

  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    const authorization =
      request.headers.authorization;

    const match =
      authorization?.match(/^Bearer\s+(\S+)$/i);

    const token = match?.[1];

    if (!token) {
      throw new UnauthorizedException(
        'Access token not provided',
      );
    }

    request.auth =
      await this.authService.authenticateAccessToken(
        token,
      );

    return true;
  }
}