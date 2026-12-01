import { IsBoolean } from 'class-validator';

export class UpdateExerciseStatusDto {
  @IsBoolean()
  isActive!: boolean;
}