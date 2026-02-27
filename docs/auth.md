# Auth Coding Standards

## Auth Provider

**This app uses [Clerk](https://clerk.com) exclusively for authentication.**

- Do NOT implement custom authentication logic
- Do NOT use NextAuth, Auth.js, Supabase Auth, or any other auth library
- All sign-in, sign-up, session management, and user management is handled by Clerk

## Getting the Current User

**Always use Clerk's `auth()` helper to retrieve the current user's ID in Server Components and data helpers.**

```ts
import { auth } from "@clerk/nextjs/server"

const { userId } = await auth()
```

- Do NOT read user identity from cookies, headers, or request parameters manually
- Do NOT pass `userId` in from client-side code — always derive it server-side via `auth()`

## Protecting Pages

**All authenticated routes must be protected using Clerk's `auth()` in the Server Component.**

Redirect unauthenticated users rather than rendering protected content:

```ts
// src/app/dashboard/page.tsx
import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"

export default async function DashboardPage() {
  const { userId } = await auth()

  if (!userId) {
    redirect("/sign-in")
  }

  // ...
}
```

- Do NOT rely solely on middleware for page-level protection — always guard in the page itself
- Do NOT render any user-specific data if `userId` is null or undefined

## Middleware

Route-level protection is configured in `src/middleware.ts` using Clerk's `clerkMiddleware`.

```ts
// src/middleware.ts
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server"

const isPublicRoute = createRouteMatcher(["/", "/sign-in(.*)", "/sign-up(.*)"])

export default clerkMiddleware(async (auth, request) => {
  if (!isPublicRoute(request)) {
    await auth.protect()
  }
})

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
}
```

## UI Components

**Use Clerk's pre-built components for all auth-related UI.**

- Do NOT build custom sign-in, sign-up, or user profile forms
- Use `<SignIn />`, `<SignUp />`, and `<UserButton />` from `@clerk/nextjs`

```ts
import { UserButton } from "@clerk/nextjs"

// Renders the signed-in user's avatar with a dropdown for account management
<UserButton />
```

## Passing userId to Data Helpers

The `userId` retrieved from `auth()` must be passed explicitly to all data helper functions that query user-specific data. See `/docs/data-fetching.md` for the full rules on data access security.

```ts
// src/app/dashboard/page.tsx
import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { getWorkoutsForUser } from "@/data/workouts"

export default async function DashboardPage() {
  const { userId } = await auth()

  if (!userId) {
    redirect("/sign-in")
  }

  const workouts = await getWorkoutsForUser(userId)
  // ...
}
```
