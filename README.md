## Police Patrol Rostering Frontend

Next.js 15 (App Router) dashboard for the Police Patrol Rostering System. The
UI orchestrates daily force readiness, patrol assignments, vehicle/tools
tracking, and integrates with the Spring Boot backend running on
`http://localhost:8080`.

### Tech stack

- Next.js 15 + React 19 RC + TypeScript
- Tailwind CSS + `shadcn/ui` (New York theme)
- Zustand for roster/auth state
- Axios with auth-aware interceptors
- Lucide React icon set

### Project structure

```
src/
  app/
    (public)/login          → Public login entry point
    (dashboard)/dashboard   → Protected workspace with sidebar layout
      roster                → Daily status + assignment engine
      personnel             → CRUD placeholder
      vehicles              → CRUD placeholder
      tools                 → CRUD placeholder
  components/
    navigation/SidebarNav   → Dashboard sidebar links
    roster/RosterSandbox    → Demo view for roster filter logic
  data/mock                 → Temporary fixtures while APIs are wired
  lib/axiosClient.ts        → Axios instance w/ auth interceptors
  store/useRosterStore.ts   → Filtering/assignment logic via Zustand
  types/roster.ts           → Shared domain types
```

### Scripts

```bash
npm run dev     # start Next.js dev server (Turbopack)
npm run build   # production build
npm run start   # run production build locally
npm run lint    # Next.js ESLint rules
```

Set `NEXT_PUBLIC_API_BASE_URL` if the backend URL differs from the default.
