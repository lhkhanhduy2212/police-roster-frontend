# Project Status

Last updated: 2026-08-21

## Project health

- **Framework:** Next.js 15 App Router with TypeScript
- **UI:** Ant Design, Tailwind CSS, and Radix UI primitives
- **API integration:** Axios plus an OpenAPI-generated typed client
- **Server state:** TanStack Query
- **Client state:** Zustand
- **Backend:** NestJS API at `http://localhost:8080` by default

## Module status

| Module | Status | Notes |
| --- | --- | --- |
| Authentication | Implemented | Login, logout, auth initialization, and protected routes |
| Dashboard | Implemented | Readiness summary, operational statistics, and activity data |
| Daily roster | Implemented | Assignments, availability, shift editing, posts, tools, and vehicles |
| Personnel | Implemented | Officer listing, create/edit flows, and import UI |
| Teams | Implemented | Team management and team-based roster views |
| Posts and checkpoints | Implemented | Master posts, checkpoint configuration, and ward management |
| Vehicles | Implemented | Fleet listing, forms, cards, availability, and import UI |
| Support tools | Implemented | Tool inventory, assignment, forms, statistics, and import UI |
| Administration | Implemented | User, shift-template, and system-setting screens |
| Automated tests | Planned | No maintained unit or end-to-end suite is currently included |
| Public deployment | Planned | Local development is supported; no public production URL is documented yet |

## Current priorities

1. Add automated tests around authentication, roster assignments, and management forms.
2. Add CI checks for linting and production builds.
3. Publish a safe demonstration environment with non-sensitive sample data.
4. Add screenshots or a short walkthrough to the repository documentation.
