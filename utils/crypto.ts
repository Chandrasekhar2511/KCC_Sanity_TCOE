import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';

const ALGORITHM  = 'aes-256-gcm';
const FIXED_SALT = 'playwright-base-salt';
const KEY_LEN    = 32;
const IV_LEN     = 12;
const ENC_PREFIX = 'ENC:';

function getKey(): Buffer {
  const secret = process.env.ENCRYPTION_KEY;
  if (!secret) {
    throw new Error(
      'ENCRYPTION_KEY environment variable is not set. ' +
      'Set it as a Windows User Variable or in a .env file before running tests.'
    );
  }
  return scryptSync(secret, FIXED_SALT, KEY_LEN) as Buffer;
}

/**
 * Encrypts plain-text using AES-256-GCM.
 * Returns a portable string: ENC:<iv_hex>:<authTag_hex>:<ciphertext_hex>
 */
export function encrypt(plaintext: string): string {
  const key       = getKey();
  const iv        = randomBytes(IV_LEN);
  const cipher    = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag   = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypts a value produced by encrypt().
 * Values without the ENC: prefix are returned as-is (plain-text pass-through).
 */
export function decrypt(value: string): string {
  if (!value.startsWith(ENC_PREFIX)) return value;

  const parts = value.slice(ENC_PREFIX.length).split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted value format. Expected ENC:<iv>:<authTag>:<ciphertext>.');
  }

  const [ivHex, authTagHex, encHex] = parts;
  const key      = getKey();
  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
  return decipher.update(Buffer.from(encHex, 'hex')).toString('utf8') + decipher.final('utf8');
}
