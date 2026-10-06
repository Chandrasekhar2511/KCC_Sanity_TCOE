/**
 * Credential Management
 * Loads credentials from environment variables
 * Credentials are NEVER stored in committed files for security
 */

import readline from 'readline';

export interface Credentials {
  username?: string;
  password?: string;
  authSecret?: string;
}

/**
 * Load credentials from environment variables
 * @returns Credentials object with optional username, password, authSecret
 */
export function loadCredentials(): Credentials {
  return {
    username: process.env.TEST_USERNAME,
    password: process.env.TEST_PASSWORD,
    authSecret: process.env.AUTH_SECRET,
  };
}

/**
 * Ensure credentials are available.
 * If all three env vars (TEST_USERNAME, TEST_PASSWORD, AUTH_SECRET) are already
 * set (e.g. loaded from .env.test), skip interactive prompts entirely.
 * Otherwise prompt for any missing values.
 */
export async function ensureCredentialsFromPrompt(): Promise<Credentials> {
  const existing = loadCredentials();

  if (existing.username && existing.password && existing.authSecret) {
    console.log('Credentials loaded from environment / .env.test — skipping prompt.');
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
