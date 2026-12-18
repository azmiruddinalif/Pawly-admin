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
    (auth)/sign-in/        Sign-in against /auth/login (the 2FA step shows in sample mode only)
    (admin)/layout.tsx     Layout shell: sidebar, top bar, breadcrumbs
    (admin)/dashboard/     KPIs and queues (analytics/overview), health (health/ready), recent activity (audit-logs)
    (admin)/audit-log/     Reference use of the reusable data table
    (admin)/[section]/     Placeholders for sections that arrive with their own stories
  components/
    shell/                 Sidebar, top bar, responsive drawer
    data-table/            DataTable (search, filters, sort, pagination, CSV export)
    ui/                    Button, Field/Input, Badge, Card, Avatar, OtpInput, ConfirmDialog
    dashboard/             Dashboard widgets
  config/navigation.ts     Sidebar sections, badges and breadcrumbs
  lib/api/                 Typed client (`api`), token refresh, envelope unwrapping, query options
  lib/auth/                Admin session (sessionStorage) and the signed-in admin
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

## Not in this story

- Two-step verification, per-role permissions on screens, and moving tokens to httpOnly cookies: **KAN-173**. The API has no admin 2FA endpoint yet, so the authenticator-code step from the design only appears in sample mode.
- CI/CD and Vercel staging/production on the admin subdomain: **KAN-245**.
