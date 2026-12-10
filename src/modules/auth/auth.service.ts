import {
  Injectable,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';
import * as argon2 from 'argon2';

import { UsersService } from '../users/users.service';
import { AuthRepository } from './auth.repository';
import { LoginDto } from './dto/login.dto';
import { isPlatformAdmin } from './platform-admin';
import { matchesLoginProfile } from './login-profile';

import type {
  AccessTokenPayload,
  AuthPrincipal,
  AuthTokens,
} from './types/auth.types';

@Injectable()
export class AuthService {
  private readonly accessTokenLifetime = 900;

  private readonly sessionLifetime =
    7 * 24 * 60 * 60 * 1000;

  constructor(
    private readonly usersService: UsersService,
    private readonly authRepository: AuthRepository,
    private readonly jwtService: JwtService,
  ) {}

  // LOGIN

  async login(dto: LoginDto): Promise<AuthTokens> {
    const user =
      await this.usersService.findByEmailForAuth(dto.email);

    if (!user || !user.isActive) {
      throw new UnauthorizedException(
        'Invalid credentials',
      );
    }

    const validPassword = await argon2.verify(
      user.passwordHash,
      dto.password,
    );

    if (!validPassword) {
      throw new UnauthorizedException(
        'Invalid credentials',
      );
    }

    // Validate the requested login tab only after verifying credentials, and
    // before creating any session or issuing either token.
    if (dto.profile && !(dto.profile === 'TEAM' && isPlatformAdmin(user.id))) {
      const memberships = await this.authRepository.findLoginMemberships(user.id);
      if (!memberships.some(m => matchesLoginProfile(m, dto.profile!))) {
        throw new ForbiddenException('Esta conta não possui acesso pelo perfil selecionado. Escolha a aba correspondente à sua conta.');
      }
    }

    const refreshToken = this.generateRefreshToken();

    const session =
      await this.authRepository.createSession({
        userId: user.id,
        refreshTokenHash: this.hashToken(refreshToken),
        expiresAt: new Date(
          Date.now() + this.sessionLifetime,
        ),
      });

    return this.issueTokens(
      user.id,
      session.id,
      refreshToken,
    );
  }

  // REFRESH

  async refresh(
    refreshToken: string,
  ): Promise<AuthTokens> {
    const newRefreshToken =
      this.generateRefreshToken();

    const session =
      await this.authRepository.rotateRefreshToken(
        this.hashToken(refreshToken),
        this.hashToken(newRefreshToken),
      );

    if (!session) {
      throw new UnauthorizedException(
        'Invalid or expired session',
      );
    }

    return this.issueTokens(
      session.userId,
      session.id,
      newRefreshToken,
    );
  }

  // LOGOUT

  async logout(
    sessionId: string,
    userId: string,
  ): Promise<void> {
    await this.authRepository.revokeSession(
      sessionId,
      userId,
    );
  }

  // Logout accepts a correctly signed, expired access token only to revoke its
  // own session. It never authenticates a request or issues new credentials.
  async revokeAccessToken(token: string): Promise<void> {
    let payload: AccessTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        ignoreExpiration: true,
      });
    } catch {
      throw new UnauthorizedException('Invalid access token');
    }
    if (payload?.kind !== 'access' || typeof payload.sub !== 'string' ||
        typeof payload.sid !== 'string') {
      throw new UnauthorizedException('Invalid access token');
    }
    await this.logout(payload.sid, payload.sub);
  }

  // ACCESS TOKEN VALIDATION

  async authenticateAccessToken(
    token: string,
  ): Promise<AuthPrincipal> {
    let payload: AccessTokenPayload;

    try {
      payload =
        await this.jwtService.verifyAsync<AccessTokenPayload>(
          token,
        );
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired access token',
      );
    }

    if (
      payload?.kind !== 'access' ||
      typeof payload.sub !== 'string' ||
      typeof payload.sid !== 'string'
    ) {
      throw new UnauthorizedException(
        'Invalid access token',
      );
    }

    const session =
      await this.authRepository.findActiveSession(
        payload.sid,
        payload.sub,
      );

    if (!session) {
      throw new UnauthorizedException(
        'Invalid or expired session',
      );
    }

    return {
      sessionId: session.id,
      user: {
        ...session.user,
        isPlatformAdmin: isPlatformAdmin(session.user.id),
      },
    };
  }

  // PRIVATE METHODS

  private async issueTokens(
    userId: string,
    sessionId: string,
    refreshToken: string,
  ): Promise<AuthTokens> {
    const payload: AccessTokenPayload = {
      sub: userId,
      sid: sessionId,
      kind: 'access',
    };

    const accessToken =
      await this.jwtService.signAsync(payload, {
        expiresIn: this.accessTokenLifetime,
      });

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.accessTokenLifetime,
    };
  }

  private generateRefreshToken(): string {
    return randomBytes(32).toString('base64url');
  }

  private hashToken(token: string): string {
    return createHash('sha256')
      .update(token)
      .digest('hex');
  }
}