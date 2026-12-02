# Figma Integration Setup

## 🔗 Synchronize Figma Design System with Code

This guide sets up automated Figma → Code synchronization using the Figma API.

---

## Step 1: Get Figma Personal Access Token

1. Open https://www.figma.com/developers/api#authentication
2. Click **Create a new personal access token**
3. Name it: `freelance-os-sync`
4. Copy the token (it won't show again!)

---

## Step 2: Create `.env.local`

```bash
touch .env.local
echo "FIGMA_TOKEN=your_token_here" >> .env.local
```

⚠️ **Never commit .env.local** — it contains your token!

---

## Step 3: Run Sync

```bash
npm run sync-figma-api
```

This will:
1. Fetch all variables from Figma file (zzqnlORKgXOrWByUNIVvKT)
2. Generate `src/lib/design-tokens.figma.ts`
3. Update `docs/FIGMA_SYNC_META.json` with sync metadata

---

## Workflow

### For Designers
1. Edit variables in Figma: https://www.figma.com/design/zzqnlORKgXOrWByUNIVvKT
2. Commit changes in Figma

### For Developers
1. Run: `npm run sync-figma-api`
2. Code auto-updates with latest variables
3. Commit `design-tokens.figma.ts`

---

## Usage in Code

```typescript
import { figmaVariables } from '@/lib/design-tokens.figma';

// Access breakpoints
const mobileBreakpoint = figmaVariables.breakpoints.sm; // 640

// Access colors
const accentColor = figmaVariables.colors.primary; // "#0ACF83"

// Use in components
const media = `@media (min-width: ${figmaVariables.breakpoints.md}px)`;
```

---

## Troubleshooting

### "FIGMA_TOKEN not set"
```bash
# Make sure .env.local exists
cat .env.local

# Or pass directly
FIGMA_TOKEN=your_token npm run sync-figma-api
```

### "No variables found in Figma file"
1. Open Figma file in editor
2. Go to Assets panel → Variables
3. Make sure you have variables defined
4. Try again

### "Failed to parse response"
- Check token is valid
- Check file ID is correct (zzqnlORKgXOrWByUNIVvKT)
- Try: `curl -H "X-Figma-Token: $FIGMA_TOKEN" https://api.figma.com/v1/files/zzqnlORKgXOrWByUNIVvKT`

---

## Advanced: Automated CI/CD Sync

Add to `.github/workflows/figma-sync.yml`:

```yaml
name: Sync Figma Variables

on:
  schedule:
    - cron: '0 9 * * 1'  # Weekly Monday 9am

jobs:
  sync:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run sync-figma-api
        env:
          FIGMA_TOKEN: ${{ secrets.FIGMA_TOKEN }}
      - uses: stefanzweifel/git-auto-commit-action@v4
        with:
          commit_message: 'chore: sync Figma variables'
          file_pattern: 'src/lib/design-tokens.figma.ts docs/FIGMA_SYNC_META.json'
```

Then add `FIGMA_TOKEN` to GitHub Secrets.

---

## References

- **Figma API Docs**: https://www.figma.com/developers/api
- **Design Tokens**: `src/lib/design-tokens.figma.ts`
- **Figma File**: https://www.figma.com/design/zzqnlORKgXOrWByUNIVvKT
- **Workflow Guide**: `docs/DESIGN_SYSTEM_WORKFLOW.md`
