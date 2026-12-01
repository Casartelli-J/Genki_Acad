import { Transform } from 'class-transformer';

import {
  IsString,
  IsEnum,
  IsOptional,
  IsUrl,
  MinLength,
  MaxLength,
  ValidateIf,
} from 'class-validator';

import {
  MuscleGroup,
  TrackingType,
} from '../../../generated/prisma/enums';

export class UpdateExerciseDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(MuscleGroup)
  muscleGroup?: MuscleGroup;

  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(TrackingType)
  trackingType?: TrackingType;

  @IsOptional()
  @IsUrl({
    protocols: ['https'],
    require_protocol: true,
  })
  @MaxLength(2048)
  videoUrl?: string | null;
}