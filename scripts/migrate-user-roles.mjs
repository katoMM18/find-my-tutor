// One-off migration: users.role (single string) -> users.roles (list).
//
//   role: 'teacher'                  -> roles: ['teacher']
//   role: 'admin'                    -> roles: ['student', 'admin']
//   role: 'student', roles: ['admin'] -> roles: ['student', 'admin']
//
// Every user ends with exactly one of student/teacher, plus 'admin' when they had it either way.
// The old `role` field is removed.
//
// Dry run (prints the changes, writes nothing):
//   npm run migrate:roles
// Apply:
//   npm run migrate:roles -- --apply
//
// Reads MONGO_URI from .env. Point it at production only when you mean to.
import mongoose from 'mongoose';

const ACCOUNT_ROLES = ['student', 'teacher', 'admin'];
const apply = process.argv.includes('--apply');

// Same rules as accountRoles() in src/shared/utils/roles.ts.
function toRoles(user) {
  const listed = Array.isArray(user.roles) ? user.roles.filter((role) => ACCOUNT_ROLES.includes(role)) : [];
  const legacy = ACCOUNT_ROLES.includes(user.role) ? user.role : undefined;
  const roles = new Set(listed);
  if (legacy === 'admin') roles.add('admin');
  if (!roles.has('student') && !roles.has('teacher')) roles.add(legacy === 'teacher' ? 'teacher' : 'student');
  if (roles.has('teacher')) roles.delete('student');
  return ACCOUNT_ROLES.filter((role) => roles.has(role));
}

const sameList = (a, b) => Array.isArray(a) && a.length === b.length && a.every((value, index) => value === b[index]);

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI is not set. Add it to .env.');

  await mongoose.connect(uri);
  const users = mongoose.connection.db.collection('users');
  const host = mongoose.connection.host;
  console.log(`${apply ? 'APPLYING' : 'DRY RUN'} on ${host}/${mongoose.connection.name}\n`);

  const cursor = users.find({}, { projection: { email: 1, role: 1, roles: 1 } });
  let changed = 0;
  let total = 0;

  for await (const user of cursor) {
    total += 1;
    const roles = toRoles(user);
    const hasLegacy = Object.prototype.hasOwnProperty.call(user, 'role');
    if (!hasLegacy && sameList(user.roles, roles)) continue;

    changed += 1;
    console.log(`${user.email}: role=${JSON.stringify(user.role)} roles=${JSON.stringify(user.roles)} -> roles=${JSON.stringify(roles)}`);
    if (apply) await users.updateOne({ _id: user._id }, { $set: { roles }, $unset: { role: '' } });
  }

  console.log(`\n${changed} of ${total} users ${apply ? 'updated' : 'would change'}.`);
  if (!apply && changed > 0) console.log('Run again with --apply to write the changes.');
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
