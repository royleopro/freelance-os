@AGENTS.md
# Freelance OS — CLAUDE.md

## Stack (Actualisé Oct 2026)
- **Next.js 16.2** (App Router, Turbopack, React 19.2)
- **TypeScript 5**
- **Tailwind v4.2** (CSS-first config, no tailwind.config.js)
- **shadcn/ui** (base-nova style, sur @base-ui/react, pas Radix)
- **Supabase** (auth, database)
- **Database**: Supabase PostgreSQL
- **Deployment**: Vercel (inferred from config)

## UI & Design System
- **Dark mode uniquement** (`.dark` class on `<html>`)
- **Fonts**: Satoshi (via Fontshare link, heading + body), Geist Mono (via next/font/google)
- **Design tokens**: CSS variables in `src/app/globals.css`
- **Component library**: shadcn/ui 20+ components + custom business components
- **Icons**: lucide-react
- **Forms**: react-hook-form + zod
- **Charts**: recharts
- **Drag & drop**: @dnd-kit
- **Styleguide**: `/styleguide` route (route group dashboard) — tokens, colors, components, debt tracking

## Structure
- `/app/(dashboard)` → Protected routes with sidebar (login-protected)
  - `/dashboard`, `/projets`, `/devis`, `/heures`, `/calendrier`, `/taches`, `/linkedin`
  - `/objectifs`, `/simulateur`, `/abonnements` (trésorerie), `/rapport`, `/parametres`, `/styleguide`
- `/app/login` → Authentication page
- `/app/api` → API routes (auth, calendar, backup, qonto sync, notion)
- `/components` → Reusable UI & business components
- `/lib` → Utilities (supabase client, types, etiquettes, privacy context)

## Composants clés
- `AppSidebar` → Navigation avec 13 entrées
- `Amount` → Affichage de montants avec mode privé
- `TaskCard`, `KanbanView`, `ListView` → Tâches
- `KPI` → Indicateurs clés (rapports)
- `PillToggle` → Filtres projet
- shadcn components: Button (6 variants × 8 sizes), Badge, Card, Dialog, Table, etc.

## Base de données (Supabase)
- Tables principales: clients, projets, sessions_heures, transactions_ca, objectifs, parametres, taches
- Tables auth: via @auth/supabase-adapter
- Intégrations: Google Calendar, Qonto, Notion

## Conventions de code
- ESLint + TypeScript strict
- Dark theme uniquement (pas de thème clair)
- Couleurs via CSS variables (--brand-*, --primary, --chart-*, etc.)
- Composants avec variants cva: Button, Badge, Sidebar
- Taux URSSAF: 25.6%, taux impôts: 2%

## Règles importantes
1. **Migrations SQL**: Après ALTER TABLE/CREATE VIEW, rappeler "⚠️ À exécuter manuellement dans Supabase SQL Editor"
2. **Styleguide**: Source de vérité = `src/app/(dashboard)/styleguide/_data/tokens.ts`
3. **Debt à tracer**: Design system sprawl (200+ hardcoded colors), 5x CustomTooltip dupliqué
4. **Pas de couleur forcée** : aucun composant ni page ne met de couleur dans `className` (`bg-emerald-500/20 text-emerald-400`), ni dans un objet de configuration. On utilise une variante du composant (`variant="success"`) ou un token sémantique. Exception en attente de décision : les étiquettes (`getEtiquette`, `etiquetteConfig`).

## Documentation (Storybook)
- Config : `.storybook/` (Storybook 10, framework `@storybook/nextjs-vite`). Stories : `src/components/ui/**/*.stories.tsx`.
- Fondations (tokens) : pages MDX dans `src/docs/fondations/`, blocs réutilisables dans `src/docs/blocks/`, lecture des sources dans `src/docs/tokens/`.
- Sélecteurs dans la barre Storybook : Thème (classe `.dark` sur `<html>`) et Contexte (`data-context` sur `<html>`).
- **Composants** : une page MDX par composant dans `src/docs/composants/`, avec le gabarit Rôle, Props, Tokens, Règles, Accessibilité, À éviter. Le lien Figma du composant figure en tête de page.
- **Règle : jamais de valeur en dur dans la doc.** Les valeurs viennent des fichiers CSS source (`globals.css`, `tailwindcss/theme.css`) ou de `getComputedStyle` au moment de l'affichage. Ne jamais recopier un token à la main dans un MDX.

## Liens utiles
- **Styleguide**: http://localhost:3000/styleguide (dev) — tokens, UI components, debt tracking
- **GitHub**: https://github.com/royleopro/freelance-os
- **Next.js 16 docs**: node_modules/next/dist/docs/01-app/
