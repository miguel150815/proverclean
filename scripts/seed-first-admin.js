/* eslint-disable @typescript-eslint/no-require-imports */
/* Temporary script to create the first admin in Supabase.
   Usage (PowerShell):
   $env:NEXT_PUBLIC_SUPABASE_URL="..."
   $env:SUPABASE_SERVICE_ROLE_KEY="..."
   node scripts/seed-first-admin.js --email admin@proverclean.com --password "TuClave" --name "Admin"
*/

const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const ITERATIONS = 100_000;
const KEY_LENGTH = 32;
const DIGEST = 'sha256';

function bufferToHex(buf) {
  return Buffer.from(buf).toString('hex');
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derived = crypto.pbkdf2Sync(password, salt, ITERATIONS, KEY_LENGTH, DIGEST);
  return `${bufferToHex(salt)}:${bufferToHex(derived)}`;
}

function argValue(name, fallback) {
  const idx = process.argv.indexOf(`--${name}`);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1];
  return fallback;
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('Missing env vars: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }

  const email = (argValue('email', 'admin@proverclean.com') || '').trim().toLowerCase();
  const password = argValue('password', '');
  const name = argValue('name', 'Admin ProverClean');
  const phone = argValue('phone', null);

  if (!email || !password) {
    console.error('Provide --email and --password');
    process.exit(1);
  }

  const supabase = createClient(url, key);

  // If there is already any admin, don't seed.
  const { data: existingAdmin, error: adminErr } = await supabase
    .from('users')
    .select('id')
    .eq('role', 'admin')
    .limit(1);

  if (adminErr) {
    console.error('Error checking existing admins:', adminErr.message);
    process.exit(1);
  }
  if (existingAdmin && existingAdmin.length > 0) {
    console.log('An admin already exists. Seed aborted.');
    return;
  }

  const { data: existingEmail, error: emailErr } = await supabase
    .from('users')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (emailErr) {
    console.error('Error checking email:', emailErr.message);
    process.exit(1);
  }
  if (existingEmail) {
    console.log('A user with that email already exists. Update role/password manually if needed.');
    return;
  }

  const password_hash = hashPassword(password);

  const { data, error } = await supabase
    .from('users')
    .insert({ name, email, phone, role: 'admin', password_hash })
    .select('id, name, email, role')
    .single();

  if (error) {
    console.error('Error creating admin:', error.message);
    process.exit(1);
  }

  console.log('Admin created:', data);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

