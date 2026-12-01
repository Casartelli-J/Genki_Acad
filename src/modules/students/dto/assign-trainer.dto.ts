import { IsUUID } from 'class-validator';

export class AssignTrainerDto {
  @IsUUID()
  trainerMembershipId!: string;
}