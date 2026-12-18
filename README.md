# Pawly Admin

The web panel for Pawly's operations, finance, support and content teams (Jira **KAN-172**, part of KAN-93 Admin Panel).

Built against the admin designs:

- [Admin · sign in](https://tend-chi-nine.vercel.app/prototype/admin-sign-in)
- [Admin · dashboard](https://tend-chi-nine.vercel.app/prototype/admin-dashboard)
- [Design system · tokens](https://tend-chi-nine.vercel.app/design-system#tokens)

## Stack

- **Next.js 16** (App Router, Turbopack, Cache Components), **TypeScript strict**
- **Tailwind CSS v4** with the shared Pawly design tokens (`src/styles/tokens/`, copied from the design system; do not edit by hand)
- **Typed API client** generated from the backend OpenAPI spec (`openapi-typescript` + `openapi-fetch`)
- **TanStack Query** for server state, **TanStack Table v9** for the data table
- **React Hook Form + Zod** for forms

## Getting started

```bash
npm install
# optional: create .env.local with the variables listed under "Backend"
npm run dev                  # http://localhost:3000
```

Sign in with an account that has an admin role (`SUPER_ADMIN`, `OPS`, `SUPPORT`, `FINANCE` or `CONTENT`).

### Backend

The panel uses the Pawly API documented at <https://pawly-api-1242.onrender.com/api/docs>.

| Variable                      | Default                               | Purpose                                                                      |
| ----------------------------- | ------------------------------------- | ---------------------------------------------------------------------------- |
| `PAWLY_API_URL`               | `https://pawly-api-1242.onrender.com` | Backend the app forwards `/api/*` to (set it in Vercel for each environment) |
| `NEXT_PUBLIC_USE_SAMPLE_DATA` | `false`                               | `true` runs every screen on the prototype's sample data, with no sign-in     |

The browser never calls the API host directly: it calls this app's `/api/*`, and a rewrite in `next.config.ts` forwards the request. The API does not send CORS headers for the admin domains, so direct calls would be blocked. On Render's free tier the first request after a quiet spell can take up to a minute while the API wakes up.

Sign-in uses `POST /api/v1/auth/login`; the access and refresh tokens are kept in `sessionStorage` (one tab, gone when it closes), the access token is refreshed before it expires, and a `401` on a read is retried once after a refresh. Accounts without an admin role are signed straight out again.

| Script              | What it does                                                          |
| ------------------- | --------------------------------------------------------------------- |
| `npm run dev`       | Dev server                                                            |
| `npm run build`     | Production build                                                      |
| `npm run lint`      | ESLint                                                                |
| `npm run typecheck` | Generate route types and run `tsc --noEmit`                           |
| `npm run api:pull`  | Download `openapi.json` from `PAWLY_API_URL` and regenerate the types |
| `npm run api:types` | Regenerate `src/lib/api/schema.d.ts` from `openapi.json`              |

## Structure

```
src/
  app/
    (auth)/sign-in/        Password (/auth/login), then 2FA: set-up with QR + backup codes, or a code (/auth/2fa/*)
    (admin)/layout.tsx     Layout shell: sidebar, top bar, breadcrumbs
    (admin)/dashboard/     KPIs and queues (analytics/overview), health (health/ready), recent activity (audit-logs)
    (admin)/audit-log/     Audit log: kinds of entry, person/action/object/date filters, entry details
    (admin)/settings/      Team (add, change role, deactivate, reset 2FA, sign out), permission matrix, sign-in rules
    (admin)/[section]/     Placeholders for sections that arrive with their own stories
  components/
    shell/                 Sidebar, top bar, responsive drawer
    data-table/            DataTable (search, filters, sort, pagination, CSV export)
    ui/                    Button, Field/Input, Badge, Card, Avatar, OtpInput, ConfirmDialog
    dashboard/             Dashboard widgets
  config/navigation.ts     Sidebar sections, badges and breadcrumbs
  config/permissions.ts    Role → permission table (mirrors the API), menu access, permission matrix
  lib/api/                 Typed client (`api`), token refresh, envelope unwrapping, query options
  lib/auth/                Admin session (sessionStorage), permissions hook, idle/12-hour session timeout
  lib/validation/          Zod schemas
  styles/tokens/           Pawly design tokens (generated)
```

### Data table

```tsx
<DataTable
  data={rows}
  columns={columns} // DataTableColumn<Row>[]
  filters={[{ columnId: "role", label: "Roles", options }]}
  searchPlaceholder="Search people, actions or IDs"
  exportFileName="pawly-audit-log" // shows "Export CSV" (exports the filtered rows)
/>
```

### API calls

```ts
import { api, unwrap } from "@/lib/api/client";

const logs = await unwrap(api.GET("/api/v1/admin/audit-logs", { params: { query: { limit: 50 } } }));
```

`unwrap` strips the backend's `{ success, message, data }` envelope and throws `ApiError` on failure. Wrap calls in `queryOptions` in `src/lib/api/queries.ts` so screens share cache keys.

## Access control (KAN-173)

- **Two-step verification** is required for every admin. The first sign-in sets it up (QR code or key, then 10 one-time
  backup codes); later sign-ins ask for a code from the app or a backup code. Five wrong codes lock it for 30 minutes.
  The API enforces this: staff tokens without a fresh code get `403 TWO_FACTOR_REQUIRED` on every admin route, and the
  panel sends the admin back to the code step. Against an API from before KAN-173 (no `/auth/2fa`), sign-in falls back
  to password only and the sidebar says "2FA not available".
- **Sessions** end after 30 minutes without activity or 12 hours after signing in, with the reason shown on sign-in.
- **Roles**: Super admin, Operations, Finance, Support, Content. `src/config/permissions.ts` mirrors the API's
  `ROLE_PERMISSIONS`. Menu items a role can't use are hidden and their pages show "Your role can't open…"; read-only
  ones show a lock. The API checks every request, so the panel only hides what would be refused anyway.
- **Team** (Settings): a Super admin adds an existing Pawly account by email and chooses a role, changes roles, resets
  2FA, or removes someone. Operations can deactivate, reactivate and sign people out. Every change is in the audit log.
- **Super admin console** (`/super-admin`): a separate panel in the same app and theme, with its own sign-in
  (`/super-admin/sign-in`, same password and 2FA steps, turns away every other role) and its own menu:
  - Overview: team counts by role, what needs attention (one Super admin, no 2FA, low backup codes, lockouts, people
    who never or rarely sign in), the last 7 days of role, money and lockout changes, and system health.
  - Team: add people, change roles, reset 2FA, deactivate. Permissions: the read-only matrix of every permission per
    role. Sign-in and security: sign-in rules, 2FA per person, sign-in events. Audit log.
  - Both panels share one session; "Super admin console" and "Back to the admin panel" switch between them.

## Not in this story

- Moving tokens from sessionStorage to httpOnly cookies.
- Editing permissions per role: roles are fixed in the API.
- Locking sign-in after wrong passwords (the API rate-limits sign-in; wrong 2FA codes do lock).
- The audit log is readable by Super admins only (`audit:read` in the API); the design also shows it to other roles.
- CI/CD and Vercel staging/production on the admin subdomain: **KAN-245**.
