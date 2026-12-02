# Figma Integration — Complete Setup ✅

## What's Included

### 📝 Scripts
- **`scripts/figma-variables-export.js`** — Local Tailwind variables (no API needed)
- **`scripts/figma-sync-api.js`** — Full Figma API sync (requires token)

### 📚 Documentation
- **`docs/FIGMA_SYNC_SETUP.md`** — Step-by-step setup guide
- **`docs/DESIGN_SYSTEM_WORKFLOW.md`** — Complete workflow
- **`docs/DESIGN_SYSTEM.md`** — Variable reference (auto-updated)

### 🔧 Configuration
- **`figma.config.json`** — Code Connect mapping (future)
- **`.env.local`** — Token storage (create locally)

### 📦 Generated Files
- **`src/lib/design-tokens.figma.ts`** — TypeScript export
- **`docs/FIGMA_SYNC_META.json`** — Sync metadata

---

## Quick Start

### Option A: Local Variables (No API)
```bash
npm run sync-figma
```
- Uses hardcoded Tailwind variables
- No Figma token needed
- Good for testing

### Option B: Real Figma Sync (With API)
```bash
# 1. Get token from https://www.figma.com/developers/api
# 2. Create .env.local
echo "FIGMA_TOKEN=your_token" > .env.local

# 3. Sync
npm run sync-figma-api
```
- Pulls variables from real Figma file
- Auto-generates TypeScript
- Updates metadata with sync time

---

## Workflow

```
Figma Design System (zzqnlORKgXOrWByUNIVvKT)
        ↓
npm run sync-figma-api
        ↓
src/lib/design-tokens.figma.ts
        ↓
import { figmaVariables } from '@/lib/design-tokens.figma'
        ↓
Use in React components
```

---

## File Structure

```
freelance-os/
├── scripts/
│   ├── figma-variables-export.js      ← Local sync (no API)
│   └── figma-sync-api.js              ← Real Figma sync (API)
│
├── docs/
│   ├── FIGMA_SYNC_SETUP.md            ← Setup guide
│   ├── FIGMA_SYNC_META.json           ← Sync metadata (auto)
│   ├── DESIGN_SYSTEM_WORKFLOW.md      ← Workflow guide
│   └── DESIGN_SYSTEM.md               ← Variable reference (auto)
│
├── src/lib/
│   ├── design-tokens.figma.ts         ← Generated variables
│   └── design-tokens.ts               ← Semantic tokens
│
└── figma.config.json                  ← Code Connect config
```

---

## Next Steps

1. **Setup Figma Token**
   - Read: `docs/FIGMA_SYNC_SETUP.md`
   - Get token: https://www.figma.com/developers/api
   - Create `.env.local`

2. **Test Sync**
   ```bash
   npm run sync-figma-api
   ```

3. **Use in Code**
   ```typescript
   import { figmaVariables } from '@/lib/design-tokens.figma';
   const bp = figmaVariables.breakpoints.md; // 768
   ```

4. **CI/CD Setup** (optional)
   - Add GitHub Actions workflow (see guide)
   - Auto-sync weekly or on push

5. **Code Connect** (future)
   - Map Figma components to React code
   - Designers can "Get code" from Figma

---

## Current Status

✅ Local sync ready (`npm run sync-figma`)
✅ API sync ready (`npm run sync-figma-api`)
✅ TypeScript exports working
✅ Documentation complete
⏳ Code Connect setup (next phase)
⏳ GitHub Actions CI/CD (next phase)

---

## Troubleshooting

See: `docs/FIGMA_SYNC_SETUP.md#troubleshooting`

Or ask Claude for help with:
- Token issues
- API errors
- TypeScript generation
