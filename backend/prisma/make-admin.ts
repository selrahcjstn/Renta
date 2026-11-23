import 'dotenv/config';
import { db } from '../src/prisma/db.js';

/**
 * Admin account setup (PRD 11, phase 1). There is no admin sign-up: an existing account is made an
 * admin from the command line by someone with database access.
 *
 *   npm run admin:grant -- someone@example.com
 *   npm run admin:grant -- someone@example.com --revoke
 *
 * Revoking gives the account back the owner role if it has a shop, otherwise the renter role.
 */
const [email, flag] = process.argv.slice(2);
if (!email || (flag && flag !== '--revoke')) {
  console.error('Usage: npm run admin:grant -- <email> [--revoke]');
  process.exit(1);
}

const users = db.orm.public.User;
const user = await users.where({ email: email.trim().toLowerCase() }).first();
if (!user) {
  console.error(`No account with the email ${email}`);
  process.exitCode = 1;
} else if (flag === '--revoke') {
  const shop = await db.orm.public.ProviderProfile.where({ ownerId: user.id }).first();
  await users.where({ id: user.id }).update({ role: shop ? 'owner' : 'renter' });
  console.log(`${user.email} is no longer an admin`);
} else if (user.status !== 'active') {
  console.error(`${user.email} is ${user.status}; reactivate it first`);
  process.exitCode = 1;
} else {
  await users.where({ id: user.id }).update({ role: 'admin' });
  console.log(`${user.email} is now an admin`);
}

await db.close();
