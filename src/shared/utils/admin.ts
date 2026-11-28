type SessionUserWithRoles = { isAdmin?: boolean } | null | undefined;

// Reads the admin flag the jwt callback put on the session (refreshed from the database on every request).
export function isAdminSession(user: SessionUserWithRoles): boolean {
  return user?.isAdmin === true;
}
