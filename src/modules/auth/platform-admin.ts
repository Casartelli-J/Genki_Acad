// Explicit server-side allowlist of immutable user UUIDs. No public request or
// organization-level role may grant platform administration.
export function isPlatformAdmin(userId: string): boolean {
  return (process.env.PLATFORM_ADMIN_USER_IDS ?? '')
    .split(',')
    .map(id => id.trim().toLowerCase())
    .filter(Boolean)
    .includes(userId.toLowerCase());
}
