# AGENTS.md

## Purpose
Shared instructions for AI coding agents working in this repository.

## Project Snapshot
This repository currently contains planning and design documentation for a Playwright-based Frontend Sanity Test Suite.
Primary source documents:
- [README.md](README.md)
- [requirements.md](requirements.md)
- [design.md](design.md)
- [tasks.md](tasks.md)

## First Read Order
1. Read [README.md](README.md) for execution commands and intended folder layout.
2. Read [requirements.md](requirements.md) for normative requirements and constraints.
3. Read [design.md](design.md) for architecture and implementation patterns.
4. Read [tasks.md](tasks.md) for implementation sequencing and dependency order.

## Commands To Prefer
Use npm scripts from [README.md](README.md):
- `npm install`
- `npx playwright install`
- `npm run e2e`
- `npm run e2e:sanity`
- `npm run e2e:integration`
- `npm run e2e:formulas`
- `npm run e2e:e2e`
- `npm run e2e:report`

If scripts are missing in package metadata, align changes with documented command names instead of inventing alternatives.

## Implementation Conventions
- Keep selectors in page objects only, not in spec files.
- Prefer Page Object Model structure and naming from [design.md](design.md).
- Keep test data centralized and non-sensitive, per [requirements.md](requirements.md).
- Use explicit waits for API behavior; avoid hard-coded delays.
- Enforce environment separation (`TEST_ENV=preprod|production`) and production read-only behavior.
- Keep failure diagnostics enabled (screenshots/videos/reports) as described in docs.

## Scope Guardrails
- Follow the minimal viable scope in docs (sanity + integration + formula + limited e2e flows).
- Do not duplicate long requirement text into code comments or new docs.
- Link to existing docs when context is needed instead of copying content.

## Agent Workflow Expectations
- Before coding, verify whether files already exist and preserve existing style.
- Prefer small, targeted patches over broad refactors.
- Run focused validation relevant to changed files.
- If the repository structure differs from docs, note the mismatch and proceed with the documented intent unless instructed otherwise.

## Active Customizations
The following workspace customizations are available and should be used:
1. `.github/instructions/tests.instructions.md` for test-file-specific conventions (`applyTo: "e2e/**/*.ts"`).
2. `.github/prompts/new-test.prompt.md` to scaffold category-specific test files consistently.
3. `.github/skills/debug-playwright/SKILL.md` for repeatable failure triage workflow.
