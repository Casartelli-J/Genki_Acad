import {
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

import type {
  TenantRequest,
} from '../../modules/memberships/types/tenant-context.types';

export const CurrentTenant = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => {
    const request = context
      .switchToHttp()
      .getRequest<TenantRequest>();

    if (!request.tenant) {
      throw new ForbiddenException(
        'Tenant context not available',
      );
    }

    return request.tenant;
  },
);