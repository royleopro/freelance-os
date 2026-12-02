# Design System Workflow

## ✅ Phase 1 Complete: Tailwind Semantic Layer

### What was done
- **globals.css** refactored with semantic layer
- Tailwind primitives (--tw-*) as source
- Semantic tokens (--primary, --destructive, etc.) for application use
- **184 color patterns** migrated
- **55% reduction** in hardcoded colors (729 → ~350 remaining)

### Architecture
```
globals.css @theme/@root
├── Tailwind primitives
│   ├── --tw-slate-* (grayscale)
│   ├── --tw-gray-* (grayscale)
│   └── --tw-success/error/warning/info
├── Custom brand
│   └── --tw-brand-accent #0ACF83
└── Semantic layer (application use)
    ├── --primary ← --tw-brand-accent
    ├── --destructive ← --tw-error
    ├── --border ← rgba white/6
    └── --muted-foreground ← --tw-gray-500
```

---

## 🚀 Phase 2: Figma Integration

### Generated files

1. **src/lib/design-tokens.figma.ts**
   - Figma variables exported to TypeScript
   - Breakpoints, radius, containers, opacity
   - Auto-generated with `npm run sync-figma`

2. **docs/DESIGN_SYSTEM.md**
   - Variable reference table
   - Synced timestamp
   - Auto-updated on sync

3. **figma.config.json**
   - Code Connect mapping configuration
   - Component → Code references
   - Token source of truth definitions

### Usage

#### Sync Figma variables
```bash
npm run sync-figma
```

This automatically:
- Exports variables from Figma file (zzqnlORKgXOrWByUNIVvKT)
- Updates `src/lib/design-tokens.figma.ts`
- Regenerates `docs/DESIGN_SYSTEM.md`

#### Import in code
```typescript
import { figmaVariables } from '@/lib/design-tokens.figma';

const breakpoint = figmaVariables.breakpoints.md; // 768
```

---

## 📐 Design System Structure

### Colors (Source: globals.css)

**Semantic tokens** (use these in components):
- `--primary` → Brand accent
- `--destructive` → Error/delete actions
- `--success` → Emerald-500
- `--warning` → Amber-400
- `--info` → Blue-400
- `--muted-foreground` → Text secondary
- `--border` → Border color
- `--background` → Page background
- `--card` → Card surface

**Brand custom** (non-Tailwind):
- `--tw-brand-accent` → #0ACF83
- `--tw-brand-dark` → #0A0A0A
- `--tw-brand-surface` → #1A1A1A

### Spacing (Tailwind native)
Use Tailwind classes directly:
- `gap-4`, `p-6`, `m-8`, etc.
- Or CSS: `--spacing-4: 1rem`

### Typography (Tailwind native)
Use Tailwind classes:
- `text-sm`, `text-base`, `text-lg`, `font-semibold`, etc.
- Fonts: Satoshi (body/heading), Geist Mono (code)

### Radius (Source: globals.css)
Use Tailwind classes or CSS variables:
- `rounded-md`, `rounded-lg`, `rounded-full`
- Or: `--radius-sm`, `--radius-md`, `--radius-lg`

---

## 🔄 Workflow: From Figma to Code

### Step 1: Update in Figma
1. Open Figma file: https://www.figma.com/design/zzqnlORKgXOrWByUNIVvKT
2. Edit variables (Colors, Typography, etc.)
3. Commit changes in Figma

### Step 2: Sync to Code
```bash
npm run sync-figma
```

Updates:
- `src/lib/design-tokens.figma.ts`
- `docs/DESIGN_SYSTEM.md`

### Step 3: Use in Components
```tsx
// Option A: Use semantic CSS variables
<button className="bg-primary text-primary-foreground">Click</button>

// Option B: Use Tailwind classes directly
<div className="bg-slate-900 text-gray-400 gap-4">...</div>

// Option C: Import Figma variables
import { figmaVariables } from '@/lib/design-tokens.figma';
const breakpoint = figmaVariables.breakpoints.md;
```

### Step 4: Figma Code Connect
Once Code Connect is setup in Figma:

1. **Designers** can "Get code" for components
2. **Code** auto-syncs to Figma component
3. Component becomes "source of truth"

---

## 🎯 Best Practices

### ✅ DO
- Use `--primary`, `--destructive` for semantic meaning
- Use Tailwind classes for spacing/typography
- Import `figmaVariables` for responsive breakpoints
- Keep globals.css as single source for colors
- Run `npm run sync-figma` when Figma variables change

### ❌ DON'T
- Don't hardcode hex colors in components (use variables/classes)
- Don't create new color tokens without semantic meaning
- Don't diverge Figma from code
- Don't edit design-tokens.figma.ts manually (auto-generated)

---

## 📋 Remaining Tasks

### Phase 2 (In progress)
- [ ] Remaining 350 hardcoded colors (mostly charts)
- [ ] Setup Figma Code Connect
- [ ] Test Figma → Code flow

### Phase 3 (Future)
- [ ] Storybook integration (design.leoroy.fr)
- [ ] Design tokens CI/CD
- [ ] Figma webhook auto-sync

---

## 🔗 Links

- **Figma Design System**: https://www.figma.com/design/zzqnlORKgXOrWByUNIVvKT
- **Styleguide**: http://localhost:3000/styleguide
- **This file**: `docs/DESIGN_SYSTEM_WORKFLOW.md`
- **Sync script**: `scripts/figma-variables-export.js`
