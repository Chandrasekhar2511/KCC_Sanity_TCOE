'use strict';
// Usage: node ./utils/encrypt-password.js <plain-text-password>
// Requires ENCRYPTION_KEY to be set as a Windows User Variable or in the terminal:
//   PowerShell:  $env:ENCRYPTION_KEY = "your-secret-passphrase"

const { createCipheriv, randomBytes, scryptSync } = require('crypto');

const ALGORITHM  = 'aes-256-gcm';
const FIXED_SALT = 'playwright-base-salt';
const KEY_LEN    = 32;
const IV_LEN     = 12;

const secret = process.env.ENCRYPTION_KEY;
if (!secret) {
  console.error('\nERROR: ENCRYPTION_KEY environment variable is not set.');
  console.error('  Set it as a Windows User Variable, or in PowerShell:');
  console.error('  $env:ENCRYPTION_KEY = "your-secret-passphrase"\n');
  process.exit(1);
}

const plaintext = process.argv[2];
if (!plaintext) {
  console.error('\nUsage: node ./utils/encrypt-password.js <password-to-encrypt>\n');
  process.exit(1);
}

const key       = scryptSync(secret, FIXED_SALT, KEY_LEN);
const iv        = randomBytes(IV_LEN);
const cipher    = createCipheriv(ALGORITHM, key, iv);
const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
const authTag   = cipher.getAuthTag();

const result = `ENC:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;

console.log('\nEncrypted value — paste this into env.json as the password value:');
console.log(result + '\n');
