# Secure Credential Management Guide

## Overview
This guide explains how to securely store and use authentication credentials for the Playwright test suite using **environment variables** and **masked password files**.

## Why Masking Matters

🔒 **Security Risks:**
- ❌ Storing plain-text passwords in files
- ❌ Committing credentials to version control
- ❌ Logging or displaying passwords in console
- ❌ Sharing credential files via email/chat

✅ **Best Practices:**
- ✓ Use environment variables (not in files)
- ✓ Use `.env` file locally (add to `.gitignore`)
- ✓ Use CI/CD secrets for pipelines
- ✓ Use App Passwords instead of regular passwords
- ✓ Mask passwords with placeholder values in `.env.example`

## Method 1: Using .env File (Local Development)

### Step 1: Copy .env.example to .env
```bash
cp .env.example .env
```

### Step 2: Edit .env with Your Real Credentials
```bash
# .env (NEVER COMMIT THIS FILE - it's in .gitignore)
EMAIL_USER=your.email@company.com
EMAIL_PASSWORD=your-actual-app-password-here
EMAIL_SUBJECT_KEYWORD=Sandbox: Verify your identity in Salesforce
```

### Step 3: Verify .env is Ignored
Check `.gitignore` contains:
```
.env
.env.test
.env.local
.env.*.local
```

### Step 4: Load Credentials at Test Runtime
Credentials in `.env` are automatically loaded by the test runner (dotenv is already configured).

### Verify Setup
```bash
# Check that dotenv can find your .env file
node -e "require('dotenv').config(); console.log(process.env.EMAIL_USER)"
```

---

## Method 2: Using GitHub Secrets (CI/CD Pipelines)

For GitHub Actions workflows:

### Step 1: Add Repository Secrets
1. Go to **Settings > Secrets and variables > Actions**
2. Click **New repository secret**
3. Add each credential:
   - `EMAIL_USER` = your email
   - `EMAIL_PASSWORD` = your app password
   - `EMAIL_SUBJECT_KEYWORD` = email subject

### Step 2: Reference in Workflow
```yaml
jobs:
  test:
    runs-on: ubuntu-latest
    env:
      EMAIL_USER: ${{ secrets.EMAIL_USER }}
      EMAIL_PASSWORD: ${{ secrets.EMAIL_PASSWORD }}
      EMAIL_SUBJECT_KEYWORD: ${{ secrets.EMAIL_SUBJECT_KEYWORD }}
    steps:
      - run: npm run e2e
```

---

## Method 3: Using Azure DevOps Secrets

For Azure Pipelines:

```yaml
variables:
  EMAIL_USER: $(EmailUser)
  EMAIL_PASSWORD: $(EmailPassword)
  EMAIL_SUBJECT_KEYWORD: $(EmailSubject)

trigger:
  - main

pool:
  vmImage: 'ubuntu-latest'

steps:
  - task: NodeTool@0
    inputs:
      versionSpec: '18.x'
  - script: npm install
  - script: npm run e2e
    env:
      EMAIL_USER: $(EMAIL_USER)
      EMAIL_PASSWORD: $(EMAIL_PASSWORD)
```

---

## Masking Passwords in Example Files

### ✅ Correct (.env.example - Safe to Commit)
```bash
# TOTP authentication
AUTH_SECRET=your-totp-secret-key    # ← Placeholder only
```

### How to Get TOTP Secret

**From Salesforce:**
1. Go to your Salesforce Security Settings
2. Find the "Time-based One-Time Password" section
3. Copy the secret key provided
4. Store it securely in `.env` (never commit to git)

---

## Full .env.example Template

This is the current template (safe to commit):

```bash
# ============================================================
# AUTHENTICATION METHODS
# ============================================================

# EMAIL-BASED (PRIMARY - Recommended)
EMAIL_USER=your.email@company.com
EMAIL_PASSWORD=xxxx-xxxx-xxxx-xxxx          ← Use App Password
EMAIL_SUBJECT_KEYWORD=Sandbox: Verify your identity in Salesforce

# TOTP (BACKUP - Keep available)
# AUTH_SECRET=your-totp-secret-key-here

# ============================================================
# ENVIRONMENT CONFIGURATION
# ============================================================
TARGET_ENV=env2
PW_INCLUDE_SETUP=false
SKIP_AUTH=false

# ============================================================
# SALESFORCE URLS
# ============================================================
SF_CRM_FULL_SANDBOX_HOME_URL=https://kone--full.sandbox.lightning.force.com/lightning/page/home
SF_CRM_FULL_SANDBOX_LOGIN_URL=https://kone--full.sandbox.my.salesforce.com/
```

---

## How Code Accesses Credentials

The test code reads credentials from environment variables:

```typescript
// Credentials are automatically loaded from .env
const totpSecret = process.env.AUTH_SECRET;  // → your-totp-secret-key (in example)

// At runtime, this is replaced with actual value from your .env file
const code = generateTOTP(totpSecret);
```

---

## Security Checklist

Before running tests with credentials:

- [ ] ✓ `.env` file created and populated with real credentials
- [ ] ✓ `.env` is in `.gitignore` (never committed)
- [ ] ✓ `.env.example` uses masked passwords (safe to commit)
- [ ] ✓ Using App Password, not regular password
- [ ] ✓ `.env` is not printed in logs or console
- [ ] ✓ CI/CD secrets are configured (if using pipelines)
- [ ] ✓ No credentials in commit history

---

## Troubleshooting

### "EMAIL_USER is undefined"
**Cause:** `.env` file not loaded  
**Fix:** Ensure `.env` file exists in project root and contains `EMAIL_USER=...`

### "Module not found: dotenv"
**Cause:** dotenv package not installed  
**Fix:** `npm install` (already in package.json)

### "Cannot use real password in code"
**Cause:** Trying to hardcode password  
**Fix:** Always use environment variables via `process.env.EMAIL_PASSWORD`

### "Password visible in console output"
**Cause:** Code logging credentials  
**Fix:** Check logs don't include `process.env.EMAIL_PASSWORD`

---

## Testing Locally

### Step 1: Create Your .env File
```bash
cp .env.example .env
nano .env  # or your editor
```

### Step 2: Fill in Real Credentials
```
EMAIL_USER=your.email@company.com
EMAIL_PASSWORD=your-16-char-app-password
EMAIL_SUBJECT_KEYWORD=Sandbox: Verify your identity in Salesforce
```

### Step 3: Run Tests
```bash
npm run e2e
# Credentials are loaded from .env automatically
```

### Step 4: Verify It Works
- Test should retrieve code from your email
- No error messages about missing credentials
- No passwords printed in console

---

## Additional Resources

- [dotenv NPM Package](https://www.npmjs.com/package/dotenv)
- [GitHub Secrets Documentation](https://docs.github.com/en/actions/security-guides/encrypted-secrets)
- [Microsoft App Passwords](https://account.microsoft.com/security/app-passwords)
- [Azure Pipelines Secrets](https://learn.microsoft.com/en-us/azure/devops/pipelines/process/variables?view=azure-devops&tabs=yaml%2Cbatch)

---

## Summary

| Method | Local Dev | CI/CD | Security |
|--------|-----------|-------|----------|
| `.env` file | ✅ Yes | ❌ No | ⭐⭐⭐ High |
| GitHub Secrets | ❌ No | ✅ Yes | ⭐⭐⭐⭐ Very High |
| Azure Secrets | ❌ No | ✅ Yes | ⭐⭐⭐⭐ Very High |
| Hardcoded | ❌ Never | ❌ Never | ⭐ None |

**Best Practice:** Use `.env` locally + Secrets in CI/CD pipelines
