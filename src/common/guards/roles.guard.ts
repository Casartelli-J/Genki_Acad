import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';

import { Role } from '../../generated/prisma/enums';

import {
  ROLES_KEY,
} from '../decorators/roles.decorator';

import type {
  TenantRequest,
} from '../../modules/memberships/types/tenant-context.types';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
  ) {}

  canActivate(
    context: ExecutionContext,
  ): boolean {
    const requiredRoles =
      this.reflector.getAllAndOverride<Role[]>(
        ROLES_KEY,
        [
          context.getHandler(),
          context.getClass(),
        ],
      );

    if (!requiredRoles?.length) {
      throw new ForbiddenException(
        'Required roles not configured',
      );
    }

    const request = context
      .switchToHttp()
      .getRequest<TenantRequest>();

    const tenant = request.tenant;

    if (!tenant) {
      throw new ForbiddenException(
        'Tenant context not available',
      );
    }

    const hasPermission = requiredRoles.some(
      (role) => tenant.roles.includes(role),
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        'Insufficient permissions',
      );
    }

    return true;
  }
}