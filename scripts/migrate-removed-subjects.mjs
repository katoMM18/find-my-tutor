// One-off migration: drops subjects that left the catalog (Economics, Software Engineering)
// from tutor profiles, student profiles and student requests.
//
// Dry run (prints the changes, writes nothing):
//   npm run migrate:subjects
// Apply:
//   npm run migrate:subjects -- --apply
//
// Reads MONGO_URI from .env.
import mongoose from 'mongoose';

const REMOVED = ['Economics', 'economics', 'Software Engineering', 'SoftwareEngineering', 'softwareengineering'];
const apply = process.argv.includes('--apply');

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI is not set. Add it to .env.');

  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  console.log(`${apply ? 'APPLYING' : 'DRY RUN'} on ${mongoose.connection.host}/${mongoose.connection.name}\n`);

  for (const name of ['teacherprofiles', 'studentprofiles']) {
    const profiles = db.collection(name);
    const affected = await profiles.find({ subjects: { $in: REMOVED } }, { projection: { userId: 1, subjects: 1 } }).toArray();
    for (const profile of affected) {
      const kept = profile.subjects.filter((subject) => !REMOVED.includes(subject));
      const warning = kept.length === 0 ? '  (no subjects left)' : '';
      console.log(`${name} ${profile._id}: ${JSON.stringify(profile.subjects)} -> ${JSON.stringify(kept)}${warning}`);
    }
    if (apply && affected.length) await profiles.updateMany({ subjects: { $in: REMOVED } }, { $pull: { subjects: { $in: REMOVED } } });
    console.log(`${name}: ${affected.length} ${apply ? 'updated' : 'would change'}\n`);
  }

  const requests = await db.collection('studentrequests').countDocuments({ subject: { $in: REMOVED } });
  if (requests) console.log(`studentrequests: ${requests} still ask for a removed subject; left unchanged, they stay readable.`);

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
