# Police Patrol Rostering — Frontend

![Police Patrol Rostering logo](public/logo.png)

A web dashboard for coordinating daily police patrol operations. The application brings personnel readiness, shift assignments, checkpoints, vehicles, support tools, and operational settings into one protected workspace.

This repository contains the Next.js frontend. It consumes the companion [NestJS backend](https://github.com/lhkhanhduy2212/schedule_be) through a typed client generated from the committed OpenAPI specification.

## Highlights

- Role-aware authentication and protected dashboard routes
- Daily roster planning with officer, vehicle, and equipment availability
- Personnel, team, post, checkpoint, ward, vehicle, and support-tool management
- User, shift-template, and system-configuration screens
- Server-state caching and mutation handling with TanStack Query
- Typed API integration generated from the backend OpenAPI contract
- Responsive Vietnamese-language interface built for operational workflows

## Technology

| Area | Stack |
| --- | --- |
| Framework | Next.js 15, React 19, TypeScript |
| UI | Ant Design, Tailwind CSS, Radix UI, Lucide React |
| Data | TanStack Query, Axios, generated `@hey-api/openapi-ts` client |
| Client state | Zustand |
| Forms and validation | React Hook Form, Zod |

## Architecture

```mermaid
flowchart LR
  User[Operations user] --> Web[Next.js dashboard]
  Web --> State[TanStack Query and Zustand]
  State --> Client[Generated Axios client]
  Client --> API[NestJS API]
  API --> DB[SQL Server]
```

## Getting started

### Prerequisites

- Node.js 20 or newer
- npm
- The backend API running locally, or access to another compatible API

### Installation

```bash
npm install
```

Create `.env.local` from [`.env.example`](.env.example) and update the URLs when necessary:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
NEXT_PUBLIC_APP_URL=http://localhost:3001
```

Start the development server:

```bash
npm run dev
```

The dashboard is available at `http://localhost:3001`. The development command refreshes the generated API client from the live backend when possible and falls back to the committed `openapi.json` contract.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Generate the API client and start Next.js on port 3001 |
| `npm run build` | Create a production build |
| `npm run start` | Run the production build |
| `npm run lint` | Run the Next.js ESLint checks |
| `npm run gen-api` | Regenerate the typed client from OpenAPI |
| `npm run gen-api:check` | Verify backend availability before regenerating the client |

## Project structure

```text
src/
├── app/                 # App Router pages and layouts
├── components/
│   ├── common/          # Shared application components
│   ├── features/        # Domain-specific UI
│   └── ui/              # Reusable UI primitives
├── constants/           # Navigation, messages, mappings, and locale data
├── hooks/               # Query and feature hooks
├── lib/                 # Permissions and generated API client
├── providers/           # Application providers
├── services/            # Backend service adapters
├── store/               # Client-side state
├── types/               # Domain types
└── utils/               # Formatting and shared utilities
```

Additional documentation:

- [Functional overview](docs/FUNCTIONAL_OVERVIEW.md)
- [Current project status](docs/PROJECT_STATUS.md)

## Security

Do not commit `.env.local` or production credentials. All environment files are ignored except the safe `.env.example` template.

## Project status

The product is under active development. Core roster and management workflows are implemented; automated test coverage and a public deployment are the main remaining portfolio milestones.
