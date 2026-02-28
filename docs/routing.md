# Routing Standards

## Protected Routes

**All routes in the app should be accessed via `/dashboard` and must be protected to only allow logged-in users.**

The `/dashboard` page and all sub-pages are authenticated routes. Unauthenticated users must not be able to access any routes under `/dashboard`.

## Route Protection

**Route protection is implemented via Next.js middleware using Clerk's `clerkMiddleware`.**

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

This middleware:
- Allows public routes (`/`, `/sign-in`, `/sign-up`) without authentication
- Protects all other routes, including `/dashboard` and any sub-routes
- Redirects unauthenticated users to the Clerk sign-in page

## Page-Level Protection

In addition to middleware protection, always use Clerk's `auth()` in the page Server Component to verify the user is logged in before rendering protected content. See `/docs/auth.md` for detailed examples.

```ts
// src/app/dashboard/page.tsx
import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"

export default async function DashboardPage() {
  const { userId } = await auth()

  if (!userId) {
    redirect("/sign-in")
  }

  // Render dashboard content
}
```

This ensures double-layer protection: middleware prevents unauthorized access, and page-level checks provide additional safety for sensitive data.

## Dashboard Sub-Routes

All routes nested under `/dashboard` follow the same protection rules:
- Protected by middleware
- Verified with `auth()` in the page Server Component
- Must redirect unauthenticated users to `/sign-in`

Example: `/dashboard/workout` would be created as `src/app/dashboard/workout/page.tsx` and follows the same protection pattern.
