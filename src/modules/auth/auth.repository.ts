import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

type CreateSessionData = {
  userId: string;
  refreshTokenHash: string;
  expiresAt: Date;
};

@Injectable()
export class AuthRepository {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async findLoginMemberships(userId: string) {
    return this.prisma.membership.findMany({
      where: {
        userId,
        status: { in: ['ACTIVE', 'INVITED'] },
        organization: { status: 'ACTIVE' },
      },
      select: { roles: { select: { role: true } }, organization: { select: { type: true } } },
    });
  }

  async createSession(data: CreateSessionData) {
    return this.prisma.authSession.create({
      data,
      select: {
        id: true,
        userId: true,
      },
    });
  }

  async findActiveSession(
    sessionId: string,
    userId: string,
  ) {
    return this.prisma.authSession.findFirst({
      where: {
        id: sessionId,
        userId,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
        user: {
          isActive: true,
        },
      },
      select: {
        id: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  async rotateRefreshToken(
    currentHash: string,
    newHash: string,
  ) {
    const sessions =
      await this.prisma.authSession.updateManyAndReturn({
        where: {
          refreshTokenHash: currentHash,
          revokedAt: null,
          expiresAt: {
            gt: new Date(),
          },
          user: {
            isActive: true,
          },
        },
        data: {
          refreshTokenHash: newHash,
        },
        select: {
          id: true,
          userId: true,
        },
      });

    return sessions[0] ?? null;
  }

  async revokeSession(
    sessionId: string,
    userId: string,
  ) {
    return this.prisma.authSession.updateMany({
      where: {
        id: sessionId,
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }
}