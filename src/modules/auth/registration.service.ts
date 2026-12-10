import { ConflictException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import * as argon2 from 'argon2';
import { Prisma } from '../../generated/prisma/client';
import { RegisterBusinessDto } from './dto/register-business.dto';
import { RegistrationRepository } from './registration.repository';

@Injectable()
export class RegistrationService {
  // Local safeguard for this single-process MVP. Use a shared, edge-side rate
  // limiter / bot protection before deploying publicly across multiple instances.
  private readonly attempts = new Map<string, { count: number; until: number }>();
  private readonly windowMs = 15 * 60 * 1000;
  private readonly maxKeys = 10_000;

  constructor(private readonly repository: RegistrationRepository) {}

  async register(dto: RegisterBusinessDto, ip: string) {
    this.limit(ip);
    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1,
    });
    const prefix = dto.organizationName.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
      .slice(0, 40).replace(/-+$/g, '') || 'genki';
    const slug = `${prefix}-${randomBytes(8).toString('hex')}`;
    try {
      return await this.repository.create({
        name: dto.name, email: dto.email, passwordHash,
        organizationName: dto.organizationName, type: dto.type, slug,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const target = error.meta?.target;
        if (Array.isArray(target) && target.includes('email')) {
          throw new ConflictException('Este e-mail já está cadastrado. Entre com sua conta ou contate o suporte.');
        }
        throw new ConflictException('Não foi possível concluir o cadastro. Tente novamente ou entre se já tiver uma conta.');
      }
      throw error;
    }
  }

  private limit(ip: string) {
    const now = Date.now();
    const key = ip || 'unknown';
    const current = this.attempts.get(key);
    if (current && current.until > now) {
      if (current.count >= 5) throw new HttpException('Muitas tentativas de cadastro. Tente novamente em alguns minutos.', HttpStatus.TOO_MANY_REQUESTS);
      current.count++;
      return;
    }
    if (this.attempts.size >= this.maxKeys) {
      for (const [k, v] of this.attempts) if (v.until <= now) this.attempts.delete(k);
      if (!this.attempts.has(key) && this.attempts.size >= this.maxKeys) {
        throw new HttpException('Muitas tentativas de cadastro. Tente novamente mais tarde.', HttpStatus.TOO_MANY_REQUESTS);
      }
    }
    this.attempts.set(key, { count: 1, until: now + this.windowMs });
  }
}
