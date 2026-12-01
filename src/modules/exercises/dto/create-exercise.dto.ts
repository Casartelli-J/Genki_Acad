import { Transform } from 'class-transformer';

import {
  IsString,
  IsEnum,
  IsOptional,
  IsUrl,
  MinLength,
  MaxLength,
} from 'class-validator';

import {
  MuscleGroup,
  TrackingType,
} from '../../../generated/prisma/enums';

export class CreateExerciseDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @IsEnum(MuscleGroup)
  muscleGroup!: MuscleGroup;

  @IsEnum(TrackingType)
  trackingType!: TrackingType;

  @IsOptional()
  @IsUrl({
    protocols: ['https'],
    require_protocol: true,
  })
  @MaxLength(2048)
  videoUrl?: string | null;
}