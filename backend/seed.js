// CodeThrone demo-data seed script (thin CLI around services/demoData.js).
//
//   node seed.js            -> create / update demo data (idempotent)
//   node seed.js --reset    -> remove ONLY demo records first, then re-seed
//   node seed.js --force    -> required when NODE_ENV=production
//
// Safe by design: only demo records (emails @demo.codethrone.dev, problems with
// serialNumber 9001-9020 and the fixed demo titles, fixed demo discussion /
// contest / announcement titles) are ever modified or deleted.
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });
dotenv.config({ path: path.join(__dirname, '.env') });

const args = process.argv.slice(2);
const RESET = args.includes('--reset');
const FORCE = args.includes('--force');

if (process.env.NODE_ENV === 'production' && !FORCE) {
  console.error('Refusing to seed while NODE_ENV=production. Re-run with --force if you really mean it.');
  process.exit(1);
}

const { seedDemoData, removeDemoData, USERS, PROBLEMS, DEMO_DOMAIN, ADMIN_PASSWORD, USER_PASSWORD } =
  await import('./services/demoData.js');

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/codearena';
console.log('Connecting to', uri.replace(/\/\/.*@/, '//***:***@'));
await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
console.log('Connected to database:', mongoose.connection.name);

try {
  if (RESET) await removeDemoData({ log: console.log });
  const summary = await seedDemoData({ includeDemoAdmin: true, log: console.log });
  const idByTitle = Object.fromEntries(summary.problems.map((p) => [p.title, p.id]));

  console.log('\n==================== DEMO DATA READY ====================');
  console.log('Login (username OR email works):');
  console.log(`  admin : admin${DEMO_DOMAIN}   / ${ADMIN_PASSWORD}   (username: demo_admin)`);
  for (const u of USERS.filter((x) => x.role === 'user')) {
    console.log(`  user  : ${u.email.padEnd(36)} / ${USER_PASSWORD}   (username: ${u.username})`);
  }
  const c = summary.counts;
  console.log(`\nCreated: ${c.users} users, ${c.problems} problems, ${c.submissions} submissions, ${c.discussions} discussions, ${c.contests} contests, ${c.announcements} announcements,`);
  console.log(`         ${c.chatRooms} chat rooms (${c.chatMessages} messages), ${c.games} 1v1 games, ${c.rapidFireGames} rapid fire games, ${c.mcqQuestions} MCQs, ${c.redeemItems} store items.`);
  console.log('\nProblems (open /problems/<id> in the frontend):');
  for (const p of PROBLEMS) {
    if (idByTitle[p.title]) console.log(`  [${p.difficulty.padEnd(6)}] ${p.title.padEnd(48)} /problems/${idByTitle[p.title]}`);
  }
  console.log('\nCommunity Insights: "Approaches & Insights: <title>" discussions (tag "approaches", linked via problem field).');
  console.log('=========================================================');
} catch (err) {
  console.error('Seed failed:', err);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
