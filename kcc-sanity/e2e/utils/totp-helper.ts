import { generateSync } from 'otplib';

/**
 * Generate a time-based OTP from the provided secret key.
 * The secret is sourced from the AUTH_SECRET environment variable at runtime.
 */
export function generateTOTP(secret: string): string {
  if (!secret) {
    throw new Error('AUTH_SECRET is not set. Provide the TOTP secret key during the pre-run credential prompt.');
  }
  return generateSync({ secret });
}
