/**
 * Credential Management
 * Loads credentials from environment variables
 * Credentials are NEVER stored in committed files for security
 */

import { createDecipheriv, scryptSync } from 'crypto';
import { existsSync, readFileSync } from 'fs';
import readline from 'readline';
import { fileURLToPath } from 'url';

const ALGORITHM = 'aes-256-gcm';
const FIXED_SALT = 'kcc-sanity-credentials-v1';
const KEY_LENGTH = 32;
const ENCRYPTED_PREFIX = 'ENC:';
const credentialVaultPath = fileURLToPath(
  new URL('../../test-data/qa.credentials.json', import.meta.url)
);

export interface Credentials {
  username?: string;
  password?: string;
  authSecret?: string;
}

interface EncryptedCredentials {
  username: string;
  password: string;
  authSecret: string;
}

/**
 * Load credentials from environment variables or the encrypted QA vault.
 * @returns Credentials object with optional username, password, authSecret
 */
export function loadCredentials(): Credentials {
  const environmentCredentials = {
    username: process.env.TEST_USERNAME,
    password: process.env.TEST_PASSWORD,
    authSecret: process.env.AUTH_SECRET,
  };
  const needsStoredCredentials =
    !environmentCredentials.username ||
    !environmentCredentials.password ||
    (!environmentCredentials.authSecret && !process.env.EMAIL_USER);
  const storedCredentials = needsStoredCredentials ? loadEncryptedCredentials() : {};

  return {
    username: environmentCredentials.username ?? storedCredentials.username,
    password: environmentCredentials.password ?? storedCredentials.password,
    authSecret: environmentCredentials.authSecret ?? storedCredentials.authSecret,
  };
}

function loadEncryptedCredentials(): Credentials {
  if (!existsSync(credentialVaultPath)) {
    return {};
  }

  const encrypted = JSON.parse(
    readFileSync(credentialVaultPath, 'utf8')
  ) as EncryptedCredentials;

  return {
    username: decryptCredential(encrypted.username),
    password: decryptCredential(encrypted.password),
    authSecret: decryptCredential(encrypted.authSecret),
  };
}

function decryptCredential(value: string): string {
  if (!value.startsWith(ENCRYPTED_PREFIX)) {
    throw new Error('Committed QA credentials must use the ENC: encrypted format.');
  }

  const encryptionKey = process.env.ENCRYPTION_KEY;
  if (!encryptionKey) {
    throw new Error(
      'ENCRYPTION_KEY is required to load the committed QA credential vault.'
    );
  }

  const parts = value.slice(ENCRYPTED_PREFIX.length).split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted credential format.');
  }

  const [ivHex, authTagHex, encryptedHex] = parts;
  const key = scryptSync(encryptionKey, FIXED_SALT, KEY_LENGTH);
  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));

  return (
    decipher.update(Buffer.from(encryptedHex, 'hex')).toString('utf8') +
    decipher.final('utf8')
  );
}

/**
 * Ensure credentials are available.
 * If all three env vars (TEST_USERNAME, TEST_PASSWORD, AUTH_SECRET) are already
 * set (e.g. loaded from .env.test), skip interactive prompts entirely.
 * Otherwise prompt for any missing values.
 */
export async function ensureCredentialsFromPrompt(): Promise<Credentials> {
  const existing = loadCredentials();

  if (existing.username && !process.env.TEST_USERNAME) {
    process.env.TEST_USERNAME = existing.username;
  }
  if (existing.password && !process.env.TEST_PASSWORD) {
    process.env.TEST_PASSWORD = existing.password;
  }
  if (existing.authSecret && !process.env.AUTH_SECRET) {
    process.env.AUTH_SECRET = existing.authSecret;
  }

  if (existing.username && existing.password && existing.authSecret) {
    console.log('Credentials loaded from secure configuration — skipping prompt.');
    return existing;
  }

  console.log('Credential input required for login flow.');

  if (!process.env.TEST_USERNAME) {
    process.env.TEST_USERNAME = await promptRequiredInput('Enter username: ');
  }
  if (!process.env.TEST_PASSWORD) {
    process.env.TEST_PASSWORD = await promptRequiredInput('Enter password: ', true);
  }
  // AUTH_SECRET is optional if using email-based authentication
  if (!process.env.AUTH_SECRET && !process.env.EMAIL_USER) {
    process.env.AUTH_SECRET = await promptRequiredInput('Enter AUTH_SECRET (TOTP key) [optional - press Enter to skip]: ', true);
  }

  return loadCredentials();
}

/**
 * Prompt repeatedly until a non-empty value is provided.
 */
async function promptRequiredInput(prompt: string, isPassword = false): Promise<string> {
  while (true) {
    const value = await promptInput(prompt, isPassword);
    if (value) {
      return value;
    }
    console.log('Input is required.');
  }
}

/**
 * Prompt for a single terminal input.
 * If isPassword is true, typed characters are masked.
 */
async function promptInput(prompt: string, isPassword = false): Promise<string> {
  return await new Promise((resolve) => {
    process.stdin.resume();

    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    }) as readline.Interface & { stdoutMuted?: boolean };

    if (isPassword) {
      rl.stdoutMuted = true;
      (rl as any)._writeToOutput = function _writeToOutput(_stringToWrite: string) {
        if ((rl as any).stdoutMuted) {
          if (_stringToWrite.includes(prompt)) {
            process.stdout.write(_stringToWrite);
          } else {
            process.stdout.write('*');
          }
        } else {
          process.stdout.write(_stringToWrite);
        }
      };
    }

    rl.question(prompt, (answer) => {
      rl.close();
      const trimmed = answer.trim();
      if (isPassword) {
        process.stdout.write('\n');
      }
      resolve(trimmed);
    });
  });
}
