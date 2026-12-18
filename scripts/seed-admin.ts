import { hashPassword } from '../src/lib/auth';
import { one } from '../src/lib/db';

async function main() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const name = process.env.ADMIN_NAME || 'Admin';

  if (!email || password.length < 8) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters).');
    process.exit(1);
  }

  const existing = await one<{ id: string }>('select id from users where lower(email) = $1', [email]);
  if (existing) {
    console.log(`Admin ${email} already exists.`);
    process.exit(0);
  }

  await one('insert into users (email, password_hash, name, role) values ($1, $2, $3, $4) returning id', [
    email,
    hashPassword(password),
    name,
    'admin',
  ]);

  console.log(`Admin ${email} created.`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
