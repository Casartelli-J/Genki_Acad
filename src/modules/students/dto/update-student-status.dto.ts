import { IsEnum } from 'class-validator';

import {
  EnrollmentStatus,
} from '../../../generated/prisma/enums';

export class UpdateStudentStatusDto {
  @IsEnum(EnrollmentStatus)
  status!: EnrollmentStatus;
}