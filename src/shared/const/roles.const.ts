// Every account has exactly one role. 'teacher' is shown as "Tutor" in the interface.
// Admins can open /admin. Sign-up only offers student and teacher; admin is given from the admin panel or MongoDB.
export const ACCOUNT_ROLES = ['student', 'teacher', 'admin'] as const;

export type AccountRole = (typeof ACCOUNT_ROLES)[number];

// Extra permissions on top of the role. An admin who switches to student or tutor keeps 'admin' here.
// Can also be granted by hand in MongoDB:
// db.users.updateOne({ email: 'you@example.com' }, { $addToSet: { roles: 'admin' } })
export const USER_ROLES = ['admin'] as const;

export type UserRole = (typeof USER_ROLES)[number];
