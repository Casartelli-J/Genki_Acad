import {
  Injectable,
  ConflictException,
} from '@nestjs/common';

import * as argon2 from 'argon2';

import { Prisma } from '../../generated/prisma/client';
import { UsersRepository } from './users.repository';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
  ) {}

  async create(dto: CreateUserDto) {
    const passwordHash = await argon2.hash(
      dto.password,
      {
        type: argon2.argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
      },
    );

    try {
      return await this.usersRepository.create({
        name: dto.name,
        email: dto.email,
        passwordHash,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'Email already registered',
        );
      }

      throw error;
    }
  }

  async findByEmailForAuth(email: string) {
  return this.usersRepository.findByEmailForAuth(
    email.trim().toLowerCase(),
  );
  }
}