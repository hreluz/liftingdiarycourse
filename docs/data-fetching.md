# Data Fetching Standards

## Server Components Only

**ALL data fetching MUST be done exclusively via React Server Components.**

- Do NOT fetch data in Client Components (`"use client"`)
- Do NOT fetch data via Next.js Route Handlers (`src/app/api/`)
- Do NOT use `useEffect` + `fetch` or any client-side data fetching pattern
- Do NOT use SWR, React Query, or any client-side data fetching library

If a component needs data, it must either be a Server Component itself, or receive the data as props passed down from a parent Server Component.

## Database Queries via Helper Functions

**ALL database queries MUST go through helper functions in the `/data` directory.**

- Do NOT write inline database queries inside components or anywhere outside `/data`
- Do NOT use raw SQL — all queries must use **Drizzle ORM**
- Helper functions live under `src/data/` and are called from Server Components

### Example structure

```
src/data/
├── workouts.ts      # e.g. getWorkoutsForUser, getWorkoutById
├── exercises.ts     # e.g. getExercisesForUser
└── sets.ts          # e.g. getSetsForWorkout
```

### Example helper function

```ts
// src/data/workouts.ts
import { db } from "@/db"
import { workouts } from "@/db/schema"
import { eq } from "drizzle-orm"

export async function getWorkoutsForUser(userId: string) {
  return db.select().from(workouts).where(eq(workouts.userId, userId))
}
```

### Example Server Component consuming the helper

```ts
// src/app/dashboard/page.tsx
import { getWorkoutsForUser } from "@/data/workouts"

export default async function DashboardPage() {
  const workoutData = await getWorkoutsForUser(userId)
  // ...
}
```

## Data Access Security — CRITICAL

**A logged-in user must ONLY ever be able to access their own data.**

Every helper function that returns user-specific data MUST filter by the authenticated user's ID. Never return all rows and filter later — always apply the `userId` filter inside the database query itself.

### Rules

- Always retrieve the current user's ID from the auth session inside the helper function or pass it explicitly as a parameter
- Always include a `where` clause that filters by `userId` (or equivalent ownership field)
- Never expose a helper function that returns another user's data, even if the caller passes a different user ID — validate ownership at the query level
- Never trust user-supplied IDs from URL params or form inputs without verifying they belong to the authenticated user

### Secure example

```ts
// src/data/workouts.ts
import { db } from "@/db"
import { workouts } from "@/db/schema"
import { eq, and } from "drizzle-orm"

// Fetches a single workout only if it belongs to the requesting user
export async function getWorkoutById(workoutId: string, userId: string) {
  const [workout] = await db
    .select()
    .from(workouts)
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)))

  return workout ?? null
}
```

### Insecure — never do this

```ts
// WRONG: fetches by ID alone — any user could access any workout
export async function getWorkoutById(workoutId: string) {
  return db.select().from(workouts).where(eq(workouts.id, workoutId))
}
```
