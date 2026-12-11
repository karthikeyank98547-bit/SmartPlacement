# SmartPlacement

A placement-management and analytics application for organizing campus recruitment workflows and monitoring placement performance.

## Overview

SmartPlacement combines student and recruitment management with an analytics dashboard. The application supports role-based accounts for administrators, placement officers, recruiters, and students.

## Features

- **Placement dashboard:** overview metrics, placement trends, department-wise analysis, application-status summaries, company performance, salary statistics, and recent activity.
- **Student management:** search and filter student records by department, academic year, and graduation year.
- **Recruitment management:** manage companies, job drives, applications, and interviews.
- **Eligibility and reporting:** review eligible students, apply analytics filters, and export placement data to CSV.
- **Live dashboard updates:** the server exposes a Server-Sent Events (SSE) update stream for analytics changes.
- **Authentication:** JWT-based request authentication and role values defined for the application.

## Technology

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router |
| Backend | Node.js, Express, TypeScript |
| Database | SQLite with better-sqlite3 |
| Authentication | JSON Web Tokens (JWT) |
| UI / visualization | Recharts, Lucide React, Motion |

## Architecture

```text
React + TypeScript UI
        |
        | HTTP / JSON + SSE
        v
Express API (server.ts)
        |
        +-- Analytics service
        +-- Management service
        |
        v
SQLite database (better-sqlite3)
```

## Getting started

### Prerequisites

- Node.js (LTS recommended)
- npm

### Install dependencies

```bash
npm install
```

### Configure environment

The application reads these optional environment variables:

| Variable | Purpose | Default |
|---|---|---|
| PORT | Express server port | 3000 |
| DB_PATH | SQLite database file path | data/smartplacement.db |
| JWT_SECRET | Secret used to sign JWTs | Development fallback in source |

For any shared or deployed environment, set a strong, private `JWT_SECRET`. Do not commit real secrets or production credentials.

### Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Build

```bash
npm run build
```

### Type-check

```bash
npm run lint
```

## Main application areas

- Dashboard
- Students
- Companies
- Job Drives
- Applications
- Interviews
- Reports
- Settings

## Data and security notes

- The SQLite database is initialized by the backend and defaults to `data/smartplacement.db`.
- The frontend stores the JWT under the browser local-storage key `smartplacement_jwt`.
- Use synthetic or properly authorized data when testing. Do not commit personal student records, database files, API keys, or credentials.
- Replace development secrets before deployment.

## Repository

[Source code](https://github.com/karthikeyank98547-bit/SmartPlacement)

---

Built by **Karthikeyan K**.
