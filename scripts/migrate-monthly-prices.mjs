// One-off migration: prices move from "per 60-minute lesson" to "per month".
//
// - teacherprofiles.pricePerLesson is renamed to pricePerMonth. A per-lesson value would read as a
//   monthly price that is far too low, so it is cleared and the tutor sets a monthly price again.
// - studentrequests.budget was per lesson, so it is cleared for the same reason.
//
// Dry run: npm run migrate:prices      Apply: npm run migrate:prices -- --apply
import mongoose from 'mongoose';

const apply = process.argv.includes('--apply');

async function main() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set. Add it to .env.');
  await mongoose.connect(process.env.MONGO_URI);
  const db = mongoose.connection.db;
  console.log(`${apply ? 'APPLYING' : 'DRY RUN'} on ${mongoose.connection.host}/${mongoose.connection.name}\n`);

  const tutors = db.collection('teacherprofiles');
  const oldPrices = await tutors.countDocuments({ pricePerLesson: { $exists: true } });
  console.log(`teacherprofiles with a per-lesson price: ${oldPrices}`);
  if (apply && oldPrices) await tutors.updateMany({ pricePerLesson: { $exists: true } }, { $unset: { pricePerLesson: '' } });

  const requests = db.collection('studentrequests');
  const oldBudgets = await requests.countDocuments({ budget: { $ne: null, $exists: true } });
  console.log(`studentrequests with a per-lesson budget: ${oldBudgets}`);
  if (apply && oldBudgets) await requests.updateMany({ budget: { $ne: null, $exists: true } }, { $set: { budget: null } });

  console.log(apply ? '\nDone.' : '\nRun again with --apply to write the changes.');
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
