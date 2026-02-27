# Data Mutations Standards

## Helper Functions in `/data`

**ALL data mutations MUST go through helper functions in the `src/data/` directory.**

- Do NOT write inline database mutations inside Server Actions, components, or anywhere outside `src/data/`
- Do NOT use raw SQL — all mutations must use **Drizzle ORM**
- Helper functions live under `src/data/` alongside query helpers, called from Server Actions

### Example structure

```
src/data/
├── workouts.ts      # e.g. createWorkout, updateWorkout, deleteWorkout
├── exercises.ts     # e.g. createExercise, deleteExercise
└── sets.ts          # e.g. createSet, updateSet, deleteSet
```

### Example helper function

```ts
// src/data/workouts.ts
import { db } from "@/db"
import { workouts } from "@/db/schema"
import { eq, and } from "drizzle-orm"

export async function createWorkout(userId: string, name: string, date: Date) {
  const [workout] = await db
    .insert(workouts)
    .values({ userId, name, date })
    .returning()

  return workout
}

export async function deleteWorkout(workoutId: string, userId: string) {
  await db
    .delete(workouts)
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)))
}
```

## Server Actions

**ALL data mutations MUST be performed via Server Actions.**

- Do NOT mutate data via Next.js Route Handlers (`src/app/api/`)
- Do NOT mutate data directly inside Server Components or Client Components
- Server Actions must be defined in colocated `actions.ts` files — one per route segment

### File placement

Server Actions live in an `actions.ts` file colocated with the page or component they serve:

```
src/app/
├── dashboard/
│   ├── page.tsx
│   └── actions.ts       # Server Actions for the dashboard route
├── workouts/
│   ├── [id]/
│   │   ├── page.tsx
│   │   └── actions.ts   # Server Actions for a specific workout
│   └── new/
│       ├── page.tsx
│       └── actions.ts   # Server Actions for creating a workout
```

### Defining a Server Action

Every `actions.ts` file must begin with `"use server"` at the top of the file.

```ts
// src/app/workouts/new/actions.ts
"use server"
```

## Typed Parameters — No FormData

**ALL Server Action parameters MUST be explicitly typed. The `FormData` type is NOT allowed.**

- Do NOT use `FormData` as a parameter type
- Define a dedicated TypeScript type or interface for each action's input
- Parameters must reflect the actual data shape needed by the mutation

```ts
// CORRECT: explicit typed params
export async function createWorkoutAction(name: string, date: Date) { ... }

// CORRECT: typed object param
export async function createWorkoutAction(input: { name: string; date: Date }) { ... }

// WRONG: FormData is not allowed
export async function createWorkoutAction(formData: FormData) { ... }
```

## Validation with Zod

**ALL Server Actions MUST validate their arguments with Zod before performing any mutation.**

- Define a Zod schema for every Server Action's input
- Call `.parse()` or `.safeParse()` at the top of the action body before any other logic
- Do NOT trust client-supplied data without validation

### Example Server Action

```ts
// src/app/workouts/new/actions.ts
"use server"

import { z } from "zod"
import { createWorkout } from "@/data/workouts"

const createWorkoutSchema = z.object({
  name: z.string().min(1).max(100),
  date: z.coerce.date(),
})

export async function createWorkoutAction(input: { name: string; date: Date }) {
  const { name, date } = createWorkoutSchema.parse(input)

  // Retrieve the authenticated user's ID from the session here
  const userId = // ...auth session

  return createWorkout(userId, name, date)
}
```

## Redirects After Mutations

**Server Actions MUST NOT call `redirect()`. Redirects must be handled client-side.**

In Next.js, `redirect()` works by throwing a special internal error. When a Server Action is called from a Client Component and wrapped in a `try/catch` (as required for error handling), that error is caught and swallowed — silently preventing the navigation from ever happening.

- Do NOT import or call `redirect()` from `next/navigation` inside a Server Action
- Instead, return the destination URL as data from the action
- The calling Client Component handles navigation using `router.push()`

```ts
// CORRECT: return the redirect URL as data
export async function createWorkoutAction(input: { name: string; date: Date }) {
  // ... validate, mutate ...
  return { redirectUrl: `/dashboard?date=${format(date, "yyyy-MM-dd")}` }
}

// In the Client Component:
const { redirectUrl } = await createWorkoutAction(input)
router.push(redirectUrl)
```

```ts
// WRONG: redirect() inside a Server Action will be swallowed by try/catch
export async function createWorkoutAction(input: { name: string; date: Date }) {
  // ... validate, mutate ...
  redirect(`/dashboard?date=${format(date, "yyyy-MM-dd")}`) // ❌
}
```

## Data Access Security — CRITICAL

The same ownership rules from data fetching apply to mutations.

**A logged-in user must ONLY ever be able to mutate their own data.**

- Always retrieve the authenticated user's ID from the session inside the Server Action — never accept a `userId` from the client
- Always pass the authenticated `userId` to the data helper so the `WHERE` clause enforces ownership
- Never perform a mutation by ID alone — always scope it to the authenticated user

### Secure example

```ts
// src/app/workouts/[id]/actions.ts
"use server"

import { z } from "zod"
import { deleteWorkout } from "@/data/workouts"

const deleteWorkoutSchema = z.object({
  workoutId: z.string().uuid(),
})

export async function deleteWorkoutAction(input: { workoutId: string }) {
  const { workoutId } = deleteWorkoutSchema.parse(input)

  const userId = // ...auth session — never from the client

  await deleteWorkout(workoutId, userId)
}
```

### Insecure — never do this

```ts
// WRONG: accepts userId from the client — caller can pass any userId
export async function deleteWorkoutAction(input: { workoutId: string; userId: string }) {
  await deleteWorkout(input.workoutId, input.userId)
}
```
