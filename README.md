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
cp .env.example .env.local   # optional: set NEXT_PUBLIC_API_URL
npm run dev                  # http://localhost:3000
```

With `NEXT_PUBLIC_API_URL` empty, screens use the sample data from the prototype (`src/lib/sample-data.ts`), so the panel runs without the backend.

| Script              | What it does                                                    |
| ------------------- | --------------------------------------------------------------- |
| `npm run dev`       | Dev server                                                      |
| `npm run build`     | Production build                                                |
| `npm run lint`      | ESLint                                                          |
| `npm run typecheck` | Generate route types and run `tsc --noEmit`                     |
| `npm run api:types` | Regenerate `src/lib/api/schema.d.ts` from `openapi.json`        |

To update the API types, copy the latest `openapi.json` from `pawly-app-backend` into the project root and run `npm run api:types`.

## Structure

```
src/
  app/
    (auth)/sign-in/        Two-step sign-in (email + password, then 6-digit code)
    (admin)/layout.tsx     Layout shell: sidebar, top bar, breadcrumbs
    (admin)/dashboard/     KPIs, queues that need people, system health, recent activity
    (admin)/audit-log/     Reference use of the reusable data table
    (admin)/[section]/     Placeholders for sections that arrive with their own stories
  components/
    shell/                 Sidebar, top bar, responsive drawer
    data-table/            DataTable (search, filters, sort, pagination, CSV export)
    ui/                    Button, Field/Input, Badge, Card, Avatar, OtpInput, ConfirmDialog
    dashboard/             Dashboard widgets
  config/navigation.ts     Sidebar sections, badges and breadcrumbs
  lib/api/                 Typed client (`api`), envelope unwrapping, query options
  lib/validation/          Zod schemas
  styles/tokens/           Pawly design tokens (generated)
```

### Data table

```tsx
<DataTable
  data={rows}
  columns={columns}               // DataTableColumn<Row>[]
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

- Real sign-in, roles, permissions and the audit trail: **KAN-173**. The sign-in screen validates input and continues to the dashboard without calling the backend.
- CI/CD and Vercel staging/production on the admin subdomain: **KAN-245**.
