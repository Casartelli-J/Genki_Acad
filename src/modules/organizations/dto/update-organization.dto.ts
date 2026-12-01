import { Transform } from 'class-transformer';
import {
  IsString,
  MinLength,
  MaxLength,
} from 'class-validator';

export class UpdateOrganizationDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;
}