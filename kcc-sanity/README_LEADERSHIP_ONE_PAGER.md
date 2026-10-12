# KONE CareContract Test Automation Framework

## One-Page Leadership Brief

## Positioning Statement
This is an autonomous quality framework, not a script collection. It combines Playwright execution, API validation, and an MCP-ready agent model to run a closed loop of Plan, Heal, and Execute for faster and more reliable release decisions.

## Why This Is Stronger Than Typical Frameworks
- Most frameworks stop at execution. This framework adds recovery intelligence through a triage-to-fix workflow anchored in [debug-playwright skill](.github/skills/debug-playwright/SKILL.md).
- Most frameworks are UI-heavy. This framework validates UI and API handoffs together (SAP, CRM, backend), aligned to [design.md](design.md).
- Most frameworks are static. This framework is structured for MCP agent extension so failures can be classified, healed, and re-validated with minimal human delay.

## Core Differentiator: Plan-Heal-Execute Model
### Plan
- Isolate failures with focused reruns and trace-first diagnostics.
- Classify issue type: selector drift, timing drift, API mismatch, test-data defect, or environment defect.

### Heal
- Apply the smallest viable fix in the right layer: page object, fixture, helper, or test data.
- Reuse framework utilities for deterministic waits and stable API assertions.

### Execute
- Re-run targeted scope first, then category scope for confidence.
- Publish evidence (trace, screenshot, video, JSON, JUnit, HTML) for technical and leadership audiences.

## Self-Healing Capability (Leadership View)
- Automatic retry for transient failures is already implemented.
- Failure artifacts are captured only on failure to reduce noise and improve signal.
- The framework is structured to plug MCP Playwright agents for semi-autonomous healing workflows.
- This creates a progressive maturity path: operator-assisted healing now, policy-driven autonomous healing next.

## API + Integration Strength
- The Salesforce API scenario validates field mapping, authentication, and response outcomes.
- The ordered integration workflow validates the Salesforce-to-KCC data handoff.
- Shared opportunity persistence supports exact-record traceability across dependent stages.
- Result: defects in system handoffs are detected before customer impact.

## Leadership Outcomes
- Lower release risk through earlier detection of high-impact regressions.
- Faster go or no-go decisions via evidence-backed reporting.
- Better engineering efficiency by reducing manual triage time.
- Stronger governance with auditable outputs and repeatable execution.

## KPI Model
- Autonomous Recovery Rate: failures healed without full manual rewrite.
- Mean Time To Diagnose: failure start to root-cause classification.
- Mean Time To Recovery: failure start to validated fix.
- Integration Confidence Score: pass trend for API and external-system validations.
- Release Readiness Score: weighted pass confidence across critical business journeys.

## 3-Minute Leadership Talk Track
1. We are shifting from test execution to autonomous quality operations.
2. The framework runs Plan-Heal-Execute with evidence-rich outputs.
3. API and integration validation are built in, not bolted on.
4. MCP Playwright agent extension is the force multiplier for next-stage maturity.
5. Leadership gets faster, safer release decisions with measurable quality economics.
