import {
  Injectable,
  CanActivate,
  ExecutionContext,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';

import { isUUID } from 'class-validator';

import {
  MembershipsService,
} from '../../modules/memberships/memberships.service';

import type {
  TenantRequest,
} from '../../modules/memberships/types/tenant-context.types';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private readonly membershipsService:
      MembershipsService,
  ) {}

  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<TenantRequest>();

    const user = request.auth?.user;

    if (!user) {
      throw new UnauthorizedException();
    }

    const organizationId =
      request.params.organizationId;

    if (
      !organizationId ||
      !isUUID(organizationId)
    ) {
      throw new BadRequestException(
        'Invalid organization ID',
      );
    }

    request.tenant =
      await this.membershipsService
        .getTenantContext(
          organizationId,
          user.id,
        );

    return true;
  }
}