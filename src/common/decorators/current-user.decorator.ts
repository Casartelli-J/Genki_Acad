import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';

import type {
  AuthenticatedRequest,
} from '../../modules/auth/types/auth.types';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    if (!request.auth?.user) {
      throw new UnauthorizedException();
    }

    return request.auth.user;
  },
);