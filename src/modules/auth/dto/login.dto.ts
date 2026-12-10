import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsString,
  IsNotEmpty,
  MaxLength,
  IsIn,
  IsOptional,
} from 'class-validator';

export type LoginProfile = 'TEAM' | 'STUDENT' | 'PERSONAL';

export class LoginDto {
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim().toLowerCase()
      : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  password!: string;

  // Optional for existing API clients; the website always sends a profile.
  @IsOptional()
  @IsIn(['TEAM', 'STUDENT', 'PERSONAL'])
  profile?: LoginProfile;
}