# Command Centre

Centralized monitoring dashboard for the Entrepreneur Topics Ecosystem.

![Command Centre Banner](./src/assets/images/banner.webp)

## Overview

Command Centre is an enterprise-style administration dashboard used to monitor
and manage all applications within the Entrepreneur Topics Ecosystem from a
single interface.

Pages:

| Page           | Reads from                      | Shows                                                                          |
| -------------- | ------------------------------- | ------------------------------------------------------------------------------ |
| Command Centre | BFF                             | Ecosystem-wide totals, latest activity, domain-aware per-application overview  |
| Monitoring     | BFF                             | Health, uptime and infrastructure status                                       |
| Applications   | BFF SWR cache (fallback direct) | Resources per application (products, posts, books, employees, stocks, ...)     |
| Reviews        | BFF SWR cache (fallback direct) | Reviews across commerce-core and Leather Shelf (`/public/reviews`)             |
| Orders         | BFF SWR cache (fallback direct) | Public orders across all 5 commerce-core applications (`/public/orders`)       |
| Ecosystem Map  | —                               | How the applications relate to each other                                      |

## Requirements

- Node.js 20+
- **Command Centre BFF** running, for the Command Centre and Monitoring pages.
  It serves cached snapshots of all backends, so those pages open instantly
  even while the backends are asleep on Render.

## Applications

| Application        | Group           | Description                               | Backend     |
| ------------------ | --------------- | ----------------------------------------- | ----------- |
| ☕ Kings Brew      | commerce-core   | Coffee Ordering Platform                  | Deployed    |
| 🥩 Castle Kitchen  | commerce-core   | Steak & Restaurant Ordering Platform      | Deployed    |
| 🍔 Byte Burger     | commerce-core   | Food Ordering Platform                    | Deployed    |
| 🛒 Quantum Mart    | commerce-core   | E-Commerce Platform                       | Deployed    |
| 🏪 Trade Hub       | commerce-core   | Marketplace Platform                      | Deployed    |
| 🍍 Pineapple Stack | operations-core | Community Forum & Discussion Platform     | Deployed    |
| 👨‍💼 M-ployee        | operations-core | Employee Information System               | Deployed    |
| 📸 Codigram        | operations-core | Social Media Platform                     | Deployed    |
| 📚 Leather Shelf   | operations-core | Library Management Platform               | Deployed    |
| 📦 WareTrack       | operations-core | Warehouse & Inventory Management Platform | Deployed    |
| 🏡 Medieval Airbnb | template        | Property Booking Platform                 | Coming soon |
| 🧭 Nomad           | template        | Digital Nomad Platform                    | Coming soon |

Each application's tabs, endpoints and supported query params are declared in
`src/features/applications/config/application.config.ts`, based on that
backend's Swagger. Adding an application is a config change, not a new page.

## Features

**Dashboard and Monitoring**

- One request to the BFF per page instead of dozens to the backends
- Snapshot age shown as "updated N minutes ago", with per-application errors
- Applications still being refreshed are marked and polled until they answer
- Domain-specific metrics per application in `Applications Overview` (Threads/Posts/Employees/Books/Warehouses for `operations-core`; Products/Categories/Images/Reviews/Orders for `commerce-core`)
- Uptime percentage over the last 24 hours

**Application resources & performance**

- One data-driven page per application; tabs double as KPI cards backed by `/stats` across all 10 deployed apps
- All `operations-core` `/public/*` resources unlocked (M-ployee Employees & Dependents, WareTrack Stocks/Movements/Purchases/Transfers, Leather Shelf Reviews, Codigram & Pineapple Stack Notifications)
- Routed through BFF SWR upstream cache (`GET /upstream/:appId/*`) via `src/lib/upstream-client.ts`, with automatic direct fallback when the BFF is offline
- Hover/focus prefetching (`prefetch-application.ts`), idle prefetching of Orders/Reviews, `keepPreviousData` during pagination/filtering, and Vite vendor chunk splitting
- Search, category filter, sorting and pagination, only where the backend supports them
- Contextual detail panel for nested data, e.g. comments per post or reviews per book

**Reviews and Orders**

- Aggregated across all 5 `commerce-core` apps (`/public/orders`, `/reviews`) plus **Leather Shelf** book reviews (`/public/reviews` with UUID IDs)
- Each application is fetched separately via BFF SWR cache, so a slow backend only delays itself
- Template applications without a backend yet are listed as "Coming soon"

## Technology Stack

| Area    | Tools                                                          |
| ------- | -------------------------------------------------------------- |
| Core    | React 19, TypeScript, Vite                                     |
| Styling | Tailwind CSS, shadcn/ui, Radix UI, Framer Motion, Lucide React |
| Data    | TanStack Query, Axios                                          |
| Tables  | TanStack Table                                                 |
| Routing | React Router                                                   |
| Testing | Jest, ts-jest, Supertest                                       |

## Project Structure

```bash
src/
│
├── app/                  # App, providers, router, route paths
├── components/
│   ├── data-table/
│   ├── shared/           # Filters, page header, state, detail panel
│   └── ui/               # shadcn components
│
├── features/
│   ├── applications/     # Per-application resource pages
│   │   ├── api/
│   │   ├── columns/
│   │   ├── components/
│   │   ├── config/       # The 12 applications and their endpoints
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── tabs/
│   │   ├── types/
│   │   └── utils/
│   ├── bff/              # Client for the Command Centre BFF
│   │   ├── api/
│   │   ├── hooks/
│   │   ├── types/
│   │   └── utils/        # Maps BFF responses to the dashboard's shape
│   ├── dashboard/        # Command Centre overview
│   ├── ecosystem-map/
│   ├── monitoring/
│   ├── orders/
│   └── reviews/
│
├── layouts/
├── lib/                  # Axios, BFF upstream client, query client, retry policy, constants
└── main.tsx
```

## Getting Started

```bash
npm install
cp .env.example .env
npm run dev
```

The dev server runs on port 5000.

Start the BFF in a second terminal, otherwise the Command Centre and
Monitoring pages show a connection error:

```bash
cd ../bff && npm run db:create && npm run db:migrate && npm run start:dev
```

### Scripts

| Script               | Description                         |
| -------------------- | ----------------------------------- |
| `npm run dev`        | Development server on port 5000     |
| `npm run build`      | Type-check and build for production |
| `npm run preview`    | Serve the production build          |
| `npm run lint`       | ESLint                              |
| `npm test`           | Unit tests                          |
| `npm run test:watch` | Unit tests in watch mode            |

API contract tests hit the deployed Kings Brew API and are skipped by default:

```bash
RUN_INTEGRATION_TESTS=true npm test
```

## Environment Variables

Copy `.env.example` to `.env`.

| Variable                 | Description                                                      |
| ------------------------ | ---------------------------------------------------------------- |
| `VITE_APP_NAME`          | Display name of the dashboard                                    |
| `VITE_BFF_URL`           | Base URL of the Command Centre BFF, e.g. `http://localhost:3000` |
| `VITE_<APPLICATION>_URL` | Base URL of each backend. Empty means "not deployed"             |

See `.env.example` for the full list of application URLs.

## Design Principles

Inspired by Stripe Dashboard, Shopify Admin, GitHub Enterprise, Vercel
Dashboard and Linear:

- Simplicity
- Consistency
- Scalability
- Performance
- Data-first design

## License

MIT License

---

Built with ❤️ by Vincent Guizot
