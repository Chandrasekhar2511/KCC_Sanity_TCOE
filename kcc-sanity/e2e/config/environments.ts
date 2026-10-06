/**
 * Environment Configuration
 * Defines URL and configuration for each environment (ENV1, ENV2)
 * These are entirely separate systems with independent data and credentials
 */

export type EnvironmentName = 'env1' | 'env2';

export interface EnvironmentConfig {
  name: EnvironmentName;
  label: string;
  url: string;
  description: string;
}

export const ENVIRONMENTS: Record<EnvironmentName, EnvironmentConfig> = {
  env1: {
    name: 'env1',
    label: 'ENV1',
    url: 'https://pre-konecarecontract.kone.com/',
    description: 'Pre-production Environment 1 (KONE CareContract)',
  },
  env2: {
    name: 'env2',
    label: 'ENV2',
    url: 'https://pre-konecarecontract2.kone.com/',
    description: 'Pre-production Environment 2 (Separate independent system)',
  },
};

/**
 * Get environment configuration by name
 * @param name Environment name ('env1' or 'env2')
 * @returns Environment configuration
 */
export function getEnvironmentConfig(name: EnvironmentName): EnvironmentConfig {
  const config = ENVIRONMENTS[name];
  if (!config) {
    throw new Error(`Invalid environment: ${name}. Valid options: env1, env2`);
  }
  return config;
}

/**
 * List all available environments for CLI prompt
 */
export function listEnvironments(): Array<{ value: EnvironmentName; label: string; description: string }> {
  return Object.values(ENVIRONMENTS).map((env) => ({
    value: env.name,
    label: `${env.label}: ${env.url}`,
    description: env.description,
  }));
}
