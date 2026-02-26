# UI Coding Standards

## Component Library

**ONLY shadcn/ui components may be used for UI in this project.**

- Do NOT create custom UI components (buttons, inputs, modals, cards, etc.)
- Do NOT use any other component library
- If a shadcn/ui component does not exist for a use case, install it via the CLI:
  ```bash
  npx shadcn@latest add <component-name>
  ```
- All installed components live under `src/components/ui/` and must not be modified

## Date Formatting

All date formatting must use **date-fns**.

Dates must be formatted using ordinal day, abbreviated month, and full year:

```
1st Sep 2025
2nd Aug 2025
3rd Jan 2026
4th Jun 2024
```

Use the format string `do MMM yyyy` with date-fns:

```ts
import { format } from "date-fns"

format(date, "do MMM yyyy") // e.g. "1st Sep 2025"
```
