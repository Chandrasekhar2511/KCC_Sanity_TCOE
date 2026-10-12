# KCC E2E Suite

This directory contains the executable Playwright source for the KCC pre-sanity release suite. Run commands from `kcc-sanity/`, or use the `kcc:*` wrappers from the repository root.

## Setup

```powershell
npm install
npm run playwright:install
```

Credentials are loaded from environment variables, ignored local environment files, or the encrypted `test-data/qa.credentials.json` vault. The vault requires `ENCRYPTION_KEY`. Never commit plaintext credentials or authentication state.

## Supported Workflows

```powershell
# Ordered Salesforce-to-KCC pre-sanity workflow
npm run e2e:sanity

# Alias for the same ordered integration workflow
npm run e2e:integration

# Discover or run environment-routed specs directly
$env:TARGET_ENV='env2'; npm run e2e -- --list
```

The ordered workflow runs with one worker and stops after a failed dependency:

1. Create an Elevator opportunity in Salesforce.
2. Complete the Elevator KCC scenario.
3. Create an Escalator opportunity in Salesforce.
4. Complete the Escalator KCC scenario.

After every completed local run, whether passed or failed, the latest Allure report is generated and opened automatically. Set `PW_SKIP_REPORT=true` to suppress that behavior. Discovery commands such as `--list` never open a report.

Do not retry the complete workflow automatically because each run creates Salesforce data.

## Authentication Setup

```powershell
# Bootstrap ENV1 KCC state
npm run e2e:auth:bootstrap:env1

# Bootstrap ENV2 KCC state
npm run e2e:auth:bootstrap

# Bootstrap Salesforce state
npm run e2e:sf:auth:bootstrap
```

Authentication state is written under `playwright/.auth/` and must remain ignored.

## Source Layout

```text
e2e/
|-- config/                 Environment and credential loading
|-- fixtures/               ENV2 authenticated-page fixture
|-- pages/                  Shared and environment-specific page objects
|-- scripts/                Ordered integration launcher
|-- specs/
|   |-- env1/setup/         ENV1 authentication bootstrap
|   `-- env2/
|       |-- setup/          KCC and Salesforce authentication bootstrap
|       `-- sanity/         Active pre-sanity scenarios
|-- utils/                  TOTP and Salesforce handoff helpers
|-- global-setup.ts
`-- global-teardown.ts
```

Keep selectors in page objects, assertions in specs, and workflow data under `test-data/`. Add a Playwright project dependency when a scenario consumes data created by another scenario.

## Diagnostics

```powershell
npm run test:debug
npm run e2e:report:technical
npm run e2e:report
```

Failed runs retain traces, screenshots, and videos. Use the Playwright report for technical triage and Allure for stakeholder reporting.