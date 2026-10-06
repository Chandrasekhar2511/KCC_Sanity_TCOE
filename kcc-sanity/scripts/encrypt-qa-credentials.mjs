import {
  createCipheriv,
  randomBytes,
  scryptSync,
} from 'node:crypto';
import {
  appendFileSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const ALGORITHM = 'aes-256-gcm';
const FIXED_SALT = 'kcc-sanity-credentials-v1';
const KEY_LENGTH = 32;
const IV_LENGTH = 12;
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const packageRoot = path.resolve(currentDirectory, '..');
const envPath = path.join(packageRoot, '.env');
const vaultPath = path.join(packageRoot, 'test-data', 'qa.credentials.json');

dotenv.config({ path: envPath });

const requiredVariables = ['TEST_USERNAME', 'TEST_PASSWORD', 'AUTH_SECRET'];
const missingVariables = requiredVariables.filter(
  (name) => !process.env[name]?.trim()
);

if (missingVariables.length > 0) {
  throw new Error(
    `Cannot encrypt credentials. Missing variables: ${missingVariables.join(', ')}`
  );
}

let encryptionKey = process.env.ENCRYPTION_KEY?.trim();
if (!encryptionKey) {
  encryptionKey = randomBytes(32).toString('hex');
  const existingEnv = readFileSync(envPath, 'utf8');
  const separator = existingEnv.endsWith('\n') ? '' : '\n';
  appendFileSync(envPath, `${separator}ENCRYPTION_KEY=${encryptionKey}\n`);
  process.env.ENCRYPTION_KEY = encryptionKey;
}

function encryptCredential(value) {
  const key = scryptSync(encryptionKey, FIXED_SALT, KEY_LENGTH);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(value, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `ENC:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

const encryptedCredentials = {
  username: encryptCredential(process.env.TEST_USERNAME),
  password: encryptCredential(process.env.TEST_PASSWORD),
  authSecret: encryptCredential(process.env.AUTH_SECRET),
};

writeFileSync(vaultPath, `${JSON.stringify(encryptedCredentials, null, 2)}\n`);
console.log('Encrypted QA credential vault updated. No plaintext values were written.');