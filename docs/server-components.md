# Server Component Standards

## What Are Server Components

Server Components are the default in the Next.js App Router. They run exclusively on the server, can directly access the database, and never ship JavaScript to the browser.

- All `page.tsx`, `layout.tsx`, and any component without `"use client"` at the top are Server Components
- Do NOT add `"use client"` to a component unless it requires interactivity (event handlers, state, browser APIs)
- Do NOT use hooks (`useState`, `useEffect`, etc.) in Server Components

## Async Server Components

**All page-level Server Components MUST be declared `async`.**

```ts
export default async function DashboardPage() {
  // ...
}
```

This is required because Server Components commonly `await` auth, params, and data fetching calls.

## Params MUST Be Awaited

**In Next.js App Router, `params` is a Promise and MUST be awaited before accessing its properties.**

Accessing params directly without awaiting will result in incorrect or undefined values.

### Correct

```ts
// src/app/dashboard/workout/[workoutId]/page.tsx
interface EditWorkoutPageProps {
  params: Promise<{ workoutId: string }>
}

export default async function EditWorkoutPage({ params }: EditWorkoutPageProps) {
  const { workoutId } = await params
  // ...
}
```

### Wrong — never do this

```ts
// WRONG: params is a Promise — accessing properties without awaiting returns undefined
export default async function EditWorkoutPage({ params }: { params: { workoutId: string } }) {
  const { workoutId } = params // undefined at runtime
  // ...
}
```

The same rule applies to `searchParams`:

```ts
interface DashboardPageProps {
  searchParams: Promise<{ date?: string }>
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const { date } = await searchParams
  // ...
}
```

## Standard Page Structure

Every authenticated page follows this order:

1. Await `params` / `searchParams` if present
2. Authenticate with `auth()` and redirect if unauthenticated
3. Parse and validate any URL parameters
4. Fetch data via helper functions from `/data`
5. Return JSX

```ts
// src/app/dashboard/workout/[workoutId]/page.tsx
import { auth } from "@clerk/nextjs/server"
import { redirect, notFound } from "next/navigation"
import { getWorkoutById } from "@/data/workouts"

interface EditWorkoutPageProps {
  params: Promise<{ workoutId: string }>
}

export default async function EditWorkoutPage({ params }: EditWorkoutPageProps) {
  const { workoutId: workoutIdParam } = await params
  const workoutId = parseInt(workoutIdParam, 10)
  if (isNaN(workoutId)) notFound()

  const { userId } = await auth()
  if (!userId) redirect("/sign-in")

  const workout = await getWorkoutById(workoutId, userId)
  if (!workout) notFound()

  return (
    // ...
  )
}
```

## Passing Data to Client Components

**Do NOT pass `Date` objects or other non-serializable values as props to Client Components.**

Server Components serialize props at the server–client boundary. `Date` objects are timezone-sensitive — formatting them on the server and re-formatting on the client can produce different strings, causing React hydration mismatches.

### Correct — pass pre-formatted strings

```ts
import { format } from "date-fns"

const startedAt = workout.startedAt ?? new Date()
const initialDateStr = format(startedAt, "yyyy-MM-dd")
const initialTimeStr = format(startedAt, "HH:mm")

return <EditWorkoutForm initialDateStr={initialDateStr} initialTimeStr={initialTimeStr} />
```

### Wrong — passing a Date object

```ts
// WRONG: Date objects cause hydration mismatches due to timezone differences
return <EditWorkoutForm initialDate={workout.startedAt} />
```

## Not Found and Error States

- Use `notFound()` from `next/navigation` when a resource does not exist or does not belong to the current user
- Use `redirect("/sign-in")` when the user is unauthenticated
- Do NOT return `null` or render an empty page for missing resources

```ts
const workout = await getWorkoutById(workoutId, userId)
if (!workout) notFound()
```

## Related Docs

- `/docs/auth.md` — how to authenticate and protect pages
- `/docs/data-fetching.md` — how to fetch data in Server Components
- `/docs/data-mutations.md` — how to handle form submissions and Server Actions
