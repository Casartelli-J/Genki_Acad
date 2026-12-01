import { IsIn } from 'class-validator';

import { Role } from '../../../generated/prisma/enums';

export class AddRoleDto {
  @IsIn([
    Role.ADMIN,
    Role.TRAINER,
    Role.STUDENT,
  ])
  role!: Role;
}