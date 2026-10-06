# Authentication Methods - Quick Reference

## Current Status
✅ **TOTP Authentication (PRIMARY)**  
✅ **Manual Authentication (FALLBACK)**  
✅ **Authorization Token Based - No Email Required**

---

## 📱 TOTP Authentication (Primary)

### Setup
```bash
# In .env file:
AUTH_SECRET=your-totp-secret-key
```

### How It Works
1. Set `AUTH_SECRET` with your TOTP secret from Salesforce
2. System uses `generateTOTP()` function
3. Returns 6-digit code automatically

### Pros
- ✅ No external dependencies
- ✅ Instant code generation
- ✅ No email required
- ✅ Fully automated
- ✅ Uses authorization token

### Cons
- ⚠️ Requires TOTP secret from Salesforce

---

## 🔀 Switching Between Methods

### Current Configuration
```bash
# .env file (LOCAL ONLY - not committed)

# TOTP is PRIMARY
AUTH_SECRET=your-totp-secret
```

### To Use Manual Authentication Only
```bash
# Comment out TOTP:
# AUTH_SECRET=your-totp-secret

# Test will use manual authentication
```

---

## 🔄 Authentication Priority Chain

```
┌─────────────────────────────────┐
│ Start Authentication             │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│ AUTH_SECRET set?                │
└────────────┬────────────────────┘
             │
    ┌────────┴────────┐
    │ YES         NO  │
    ▼                 ▼
 [Try TOTP]    ┌─────────────────────────────────┐
    │          │ Use Manual Authentication       │
    │          │ (User presses Enter in terminal)│
    │          └─────────────────────────────────┘
    │
    └───────┬─────────┘
            │
            ▼
   ┌─────────────────────────────────┐
   │ Return Auth Code                │
   │ (Code logged to console)        │
   └─────────────────────────────────┘
```

---

## 📝 Code Example

```typescript
import { manualAuthentication } from './fixtures/auth.fixture';

test('Login with TOTP authentication', async ({ page }) => {
  // Navigate and fill credentials
  await page.goto('https://app.example.com/login');
  await page.fill('[data-testid="username"]', 'user@example.com');
  await page.fill('[data-testid="password"]', 'password');
  await page.click('[data-testid="login"]');

  // This tries: TOTP → MANUAL
  // Code is retrieved automatically and logged
  await manualAuthentication(page);
  
  // If code was found, it's logged. Example:
  // ✓ Automated authentication successful
  //   Method: TOTP
  //   Code: 525626

  // Your test continues...
  await expect(page).toHaveURL(/.*dashboard/);
});
```

---

## ✅ Setup Verification

Run this to verify your setup:

```bash
# 1. Check .env exists
test -f .env && echo "✓ .env file found" || echo "✗ .env missing"

# 2. Check credentials are loaded
node -e "require('dotenv').config(); console.log('AUTH_SECRET:', process.env.AUTH_SECRET)"

# 3. Run a test
npm run e2e:sanity
```

---

## 🐛 Troubleshooting

| Issue | Cause | Fix |
|-------|-------|-----|
| "TOTP code not generated" | AUTH_SECRET invalid or missing | Verify TOTP secret in .env is correct |
| "No automated method available" | AUTH_SECRET not set | Set AUTH_SECRET in .env file |
| Falls back to manual | TOTP failed | Check credentials, test internet |

---

## 📚 Files Modified

- ✅ `e2e/fixtures/auth.fixture.ts` - Uses TOTP → MANUAL
- ✅ `e2e/utils/totp-helper.ts` - TOTP code generation
- ✅ `.env.example` - TOTP credentials template
- ✅ `.gitignore` - Ensures `.env` is never committed

---

## 🚀 Quick Start

```bash
# 1. Copy template
cp .env.example .env

# 2. Edit with your credentials
nano .env
# Set:
# AUTH_SECRET=your-totp-secret

# 3. Run tests
npm run e2e

# Tests will now use TOTP authentication automatically!
```

---

## Summary

| Aspect | Status |
|--------|--------|
| TOTP Auth | ✅ Primary |
| Manual Auth | ✅ Fallback |
| Authorization Token | ✅ Configured |
| Credentials Safe | ✅ Protected by .gitignore |
| Easy Switching | ✅ Via environment variables |

You're ready to go! 🎉
