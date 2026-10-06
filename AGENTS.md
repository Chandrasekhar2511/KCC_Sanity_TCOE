# AGENTS.md

## Framework Boundaries

This repository hosts two independently functioning Playwright suites:

- The existing TCoE framework remains at the repository root.
- The integrated KCC sanity suite lives under `kcc-sanity/`.

Do not overwrite, rename, or relocate existing TCoE tests, pages, flows, fixtures, utilities, configuration, agents, or reporting. Make KCC changes only under `kcc-sanity/` or through additive `kcc:*` root commands and KCC-scoped customizations.

## Commands

Use the existing root commands for TCoE workflows. Use these wrappers for KCC workflows:

- `npm run kcc:install`
- `npm run kcc:playwright:install`
- `npm run kcc:e2e`
- `npm run kcc:e2e:sanity`
- `npm run kcc:e2e:integration`
- `npm run kcc:e2e:formulas`
- `npm run kcc:e2e:e2e`
- `npm run kcc:e2e:report`

The `/run` prompt executes exactly one KCC integration run and must not retry the complete workflow automatically because a run creates Salesforce data.

## KCC Conventions

Follow documentation in `kcc-sanity/README.md`, `kcc-sanity/requirements.md`, and `kcc-sanity/design.md`. Keep selectors in KCC page objects and test data under `kcc-sanity/test-data/`.

KCC credentials are loaded from `kcc-sanity/.env.test`, `kcc-sanity/.env`, or process environment variables. Never print credential values or add local credential/auth-state files to Git.

## Customizations

- KCC agents: `.github/agents/kcc-playwright-*.agent.md`
- KCC test instructions: `.github/instructions/kcc-tests.instructions.md`
- Run and test prompts: `.github/prompts/`
- Debug workflow: `.github/skills/debug-playwright/SKILL.md`
- Existing TCoE agents and workflow files remain authoritative for root framework work.
