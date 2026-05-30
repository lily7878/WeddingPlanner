# EverAfter Wedding Planner

EverAfter is a wedding planning web application for couples, planners and an admin user. It includes event setup, guest management, venue selection, menus, seating plans, tasks, vendors, budget tracking and an admin dashboard.

## Tech Stack

- React + Vite
- TypeScript
- Tailwind CSS + shadcn/ui components
- Express API
- JSON file persistence in `server/data/db.json`
- Vitest for frontend/service and API tests

## Local Development

Install and run the frontend:

```bash
npm install
npm run dev
```

The frontend runs on `http://localhost:8080/`.

Install and run the API server:

```bash
cd server
npm install
npm run dev
```

The API runs on `http://localhost:5000/`.

## Demo Login Accounts

| Role | Email | Password | Access |
| --- | --- | --- | --- |
| Admin | `admin@everafter.local` | `admin123` | Admin Dashboard |
| Couple / Planner | `ana.planner@example.com` | `ana123` | Ana & Vlad Wedding |
| Couple / Planner | `bianca.planner@example.com` | `bianca123` | Bianca & Matei Wedding |
| Couple / Planner | `calin.planner@example.com` | `calin123` | Mara & Andrei Wedding |
| Couple / Planner | `diana.planner@example.com` | `diana123` | Diana & Radu Wedding |

## Main Features

- Authentication flow with admin and planner demo accounts
- Onboarding flow for creating a wedding planning file
- Admin dashboard with accounts, weddings and event halls
- Guest list management with RSVP status, groups, menu assignment and plus-one support
- CSV import/export for guests and vendors
- Menu booking and menu assignment
- Seating plan with tables and drag-and-drop style organization
- To-do list with priorities and due dates
- Vendor tracking with payment status
- Budget tracking with automatic and manual rows
- API-backed synchronization for events, guests, todos, vendors and manual budget items, with local fallback for demo usage

## Useful Scripts

```bash
npm run build
npm run lint
npm test
npx tsc --noEmit
```

On Windows PowerShell, use `npm.cmd` / `npx.cmd` if script execution policy blocks `npm.ps1`:

```bash
npm.cmd test
npm.cmd run lint
npx.cmd tsc --noEmit
```

## Testing

The project uses Vitest. Tests are in `src/test/`.

Current coverage includes:

- storage/authentication behavior
- guest plus-one logic
- vendor payment calculations
- CSV parsing and import logic
- Express API endpoints for events, guests, todos, vendors and budget items

Run all tests:

```bash
npm test
```

## API

The API stores data in `server/data/db.json`. For tests, `EVERAFTER_DB_PATH` can point the server to a temporary JSON database.

Full API documentation is in [API.md](./API.md).
