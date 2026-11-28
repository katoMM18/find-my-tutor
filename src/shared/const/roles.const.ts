// A user holds a list of roles. Exactly one marketplace role (student or teacher, shown as "Tutor") decides which side
// of the site they use; 'admin' can be added on top and opens /admin. Sign-up only offers student and teacher;
// admin is granted from the admin panel or MongoDB: db.users.updateOne({ email }, { $addToSet: { roles: 'admin' } })
export const ACCOUNT_ROLES = ['student', 'teacher', 'admin'] as const;

export type AccountRole = (typeof ACCOUNT_ROLES)[number];

export const MARKETPLACE_ROLES = ['student', 'teacher'] as const;

export type MarketplaceRole = (typeof MARKETPLACE_ROLES)[number];
