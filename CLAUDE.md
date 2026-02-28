# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## IMPORTANT: Docs-First Requirement

**Before generating any code, always read the relevant documentation file(s) in the `/docs` directory first.** These files contain project-specific guidelines, patterns, and conventions that must be followed. Do not generate code without first consulting the applicable doc(s):

- /docs/ui.md
- /docs/data-fetching.md
- /docs/data-mutations.md
- /docs/auth.md
- /docs/server-components.md
- /docs/routing.md

## Commands

```bash
npm run dev     # Start development server (http://localhost:3000)
npm run build   # Create production build
npm start       # Start production server (requires build first)
npm run lint    # Run ESLint
```

No test framework is configured yet.

## Architecture

This is a **Next.js 16 App Router** project bootstrapped with `create-next-app`. It uses:

- **React 19** with TypeScript (strict mode)
- **Tailwind CSS v4** for styling
- **ESLint 9** with flat config format (`eslint.config.mjs`)

### Key conventions

- All source code lives under `src/`
- Path alias `@/*` maps to `src/*`
- App Router pages/layouts are under `src/app/`
- Global styles and CSS variables are defined in `src/app/globals.css`
- Dark mode is implemented via CSS variables and `prefers-color-scheme`

### Structure

```
src/app/
├── layout.tsx    # Root layout: metadata, Geist fonts, global CSS
├── page.tsx      # Home page
└── globals.css   # Tailwind import + CSS variable theming
```

New routes are added as directories under `src/app/` following Next.js App Router conventions (e.g., `src/app/dashboard/page.tsx`).
