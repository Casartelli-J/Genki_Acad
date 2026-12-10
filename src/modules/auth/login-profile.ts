import type { LoginProfile } from './dto/login.dto';

// Keep these rules aligned with frontend/src/config.js. The database is authoritative.
export function matchesLoginProfile(
  membership: { roles: { role: string }[]; organization: { type: string } },
  profile: LoginProfile,
): boolean {
  const roles = membership.roles.map(r => r.role);
  const independent = membership.organization.type === 'PERSONAL_TRAINER' && roles.includes('OWNER') && roles.includes('TRAINER');
  switch (profile) {
    case 'STUDENT': return roles.includes('STUDENT');
    case 'PERSONAL': return independent;
    case 'TEAM': return !independent && ['OWNER', 'ADMIN', 'TRAINER', 'RECEPTIONIST'].some(r => roles.includes(r));
    default: return false;
  }
}
