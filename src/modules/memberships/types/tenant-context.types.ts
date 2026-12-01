import type { Role } from '../../../generated/prisma/enums';

import type {
  AuthenticatedRequest,
} from '../../auth/types/auth.types';

export interface TenantContext {
  organizationId: string;
  membershipId: string;
  userId: string;
  roles: Role[];
}

export interface TenantRequest extends AuthenticatedRequest {
  params: Record<string, string | undefined>;
  tenant?: TenantContext;
}