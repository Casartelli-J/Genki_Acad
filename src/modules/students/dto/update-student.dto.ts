import { Transform } from 'class-transformer';

import {
  IsString,
  IsDateString,
  Matches,
  MinLength,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class UpdateStudentDto {
  @ValidateIf((_, value) =>
    value !== undefined && value !== null,
  )
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  birthDate?: string | null;

  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim()
      : value,
  )
  @ValidateIf((_, value) =>
    value !== undefined && value !== null,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  objective?: string | null;
}