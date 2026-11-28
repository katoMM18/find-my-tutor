import { ACCOUNT_ROLES, type AccountRole, type MarketplaceRole } from '@/shared/const/roles.const';

type RoleSource = { roles?: readonly string[] | null; role?: string | null };

const isAccountRole = (value: string | null | undefined): value is AccountRole =>
  ACCOUNT_ROLES.some((role) => role === value);

// The user's roles, always with one marketplace role. Older documents kept a single `role` string;
// it still counts until the next sign-in rewrites the document.
export function accountRoles(user: RoleSource | null | undefined): AccountRole[] {
  const listed = (user?.roles ?? []).filter(isAccountRole);
  const legacy = isAccountRole(user?.role) ? user.role : undefined;
  const roles = new Set<AccountRole>(listed);
  if (legacy === 'admin') roles.add('admin');
  if (!roles.has('student') && !roles.has('teacher')) roles.add(legacy === 'teacher' ? 'teacher' : 'student');
  // Never both sides at once: tutor wins, matching the role switch.
  if (roles.has('teacher')) roles.delete('student');
  return ACCOUNT_ROLES.filter((role) => roles.has(role));
}

// Same as accountRoles, for raw values from the admin panel or a serialized document.
export function rolesFromValues(roles: unknown, role?: unknown): AccountRole[] {
  const listed = Array.isArray(roles) ? roles.filter((value): value is string => typeof value === 'string') : [];
  return accountRoles({ roles: listed, role: typeof role === 'string' ? role : undefined });
}

// Which side of the marketplace the user is on.
export function marketplaceRole(roles: readonly AccountRole[]): MarketplaceRole {
  return roles.includes('teacher') ? 'teacher' : 'student';
}

// Swaps the marketplace role and keeps every other role (admin).
export function withMarketplaceRole(roles: readonly AccountRole[], side: MarketplaceRole): AccountRole[] {
  const others: AccountRole[] = roles.filter((role) => role !== 'student' && role !== 'teacher');
  return ACCOUNT_ROLES.filter((role) => role === side || others.includes(role));
}

export function isAdminRoles(roles: readonly AccountRole[]): boolean {
  return roles.includes('admin');
}

// True when the document still carries the old single `role` field and should be rewritten.
export function hasLegacyRole(user: RoleSource | null | undefined): boolean {
  return typeof user?.role === 'string' && user.role.length > 0;
}
