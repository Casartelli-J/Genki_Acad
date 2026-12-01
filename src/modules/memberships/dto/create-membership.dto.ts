import { IsUUID } from 'class-validator';
import { AddRoleDto } from './add-role.dto';

export class CreateMembershipDto extends AddRoleDto {
  @IsUUID()
  userId!: string;
}