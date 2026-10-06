/**
 * Shared TypeScript interfaces for the AI Agent test generation pipeline.
 */

/** A single XRAY test step (action → expected result). */
export interface TestStep {
  index: number;
  action: string;
  data?: string;
  expectedResult: string;
}

/** Linked Jira story context. */
export interface StoryContext {
  key: string;
  summary: string;
  description?: string;
  acceptanceCriteria: string[];
}

/** Full context fetched from Jira/XRAY for a test case. */
export interface TestCaseContext {
  key: string;
  summary: string;
  description?: string;
  preconditions?: string;
  steps: TestStep[];
  linkedStory?: StoryContext;
  labels: string[];
  component?: string;
}

/** Single entry in the batch input file. */
export interface BatchInputEntry {
  key: string;
  category?: string;
  seedFile?: string;
}

/** Batch input file structure. */
export interface BatchInput {
  testCases: BatchInputEntry[];
  defaults?: {
    category?: string;
    seedFile?: string;
  };
}

/** Jira connection configuration. */
export interface JiraConfig {
  baseUrl: string;
  email: string;
  apiToken: string;
}

/** XRAY connection configuration. */
export interface XrayConfig {
  clientId: string;
  clientSecret: string;
  cloudApiBase?: string;
}

/** Full agent configuration. */
export interface AgentConfig {
  jira: JiraConfig;
  xray: XrayConfig;
  defaults: {
    category: string;
    seedFile: string;
    baseURL: string;
  };
}
