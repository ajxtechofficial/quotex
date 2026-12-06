# MyTabs

[![Status](https://img.shields.io/badge/status-active-success?style=flat-square)](https://github.com/your-username/quotexjournal)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow?style=flat-square)](LICENSE)

MyTabs is a self-directed trading journal and analytics platform for Quotex trade history. It turns broker CSV exports and payment records into a searchable ledger, balance timeline, performance dashboards, calendar heatmaps, and risk-management insights.

MyTabs is an analytics and record-keeping tool. It does not execute trades, manage funds, or provide financial advice.

Deploying the Supabase branch? Follow the [Vercel deployment guide](docs/DEPLOYMENT.md) for setup, migrations, and launch checks.

## Features

- Import Quotex trade history from CSV files.
- Record deposits and withdrawals alongside trading activity.
- Track balance, funded capital, profit, win rate, drawdown, and expectancy.
- Explore performance by asset, session, duration, market type, and timeframe.
- Review daily results in a monthly trading calendar.
- Search, filter, sort, paginate, and export journal records.
- Log individual trades manually with calculated payout and profit data.
- Configure starting balance, stake defaults, profit targets, and loss limits.
- Use hosted PostgreSQL with Prisma migrations for persistent data storage.

## Built With

- [Next.js 16](https://nextjs.org/) with the App Router and Turbopack
- [React 19](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Prisma](https://www.prisma.io/) with [PostgreSQL](https://www.postgresql.org/)
- [Recharts](https://recharts.org/) for data visualization
- [Lucide React](https://lucide.dev/) for interface icons
- [PapaParse](https://www.papaparse.com/) for CSV parsing
- Custom CSS design system with PostCSS and Tailwind tooling

## Prerequisites

- Node.js 22.x
- npm 10 or newer
- A modern browser

The build and production runtime target Node.js 22.x. A PostgreSQL database is required for development and production.

## Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/ajxtechofficial/quotex.git
   cd quotex
   ```

2. Install dependencies:

   ```bash
   npm ci
   ```

3. Create the local environment file:

   ```bash
   copy .env.example .env
   ```

   On macOS or Linux, use `cp .env.example .env` instead.

4. Set `DATABASE_URL` for Prisma Client and `DIRECT_URL` for Prisma CLI commands. For an unpooled local database, both can use the same PostgreSQL connection string. Set the public Supabase variables using your development project, then generate Prisma Client:

   ```bash
   npx prisma generate
   ```

   Never commit `.env` or database credentials.

5. Apply migrations:

   ```bash
   npx prisma migrate deploy
   ```

   The ownership migration requires every existing trade and payment to have an
   owner. If this is an existing database with legacy unowned rows, create or
   verify the intended admin owner, set `LEGACY_OWNER_USER_ID` to that admin's
   Prisma ID, run `scripts/backfill-legacy-owner.ts` with a TypeScript runner,
   and then run `npx prisma migrate deploy`. The backfill refuses to select an
   owner implicitly and must never be replaced with an arbitrary member ID.

## Usage

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Post-Windows Reinstall Quickstart

After reinstalling Windows, open PowerShell and run:

```powershell
git clone https://github.com/ajxtechofficial/quotex.git
cd quotex
npm install
Copy-Item .env.example .env
npx prisma generate
npx prisma migrate deploy
npm run dev
```

The `Copy-Item` command creates the local `.env` file from the safe template. Restore any private environment values manually; never commit `.env`.

Before wiping the old Windows installation, securely back up `.env` or `.env.local` and any private CSV exports. Never commit credentials or financial data.

For a production build:

```bash
npm run build
npm run start
```

## CSV Import Format

CSV imports require an approved account and are processed in memory only. The
server accepts files smaller than 500 KB and rejects files with more than
5,000 data rows. Quotex export headers and required numeric/date fields are
validated before insertion; malformed rows are rejected and duplicate global
Quotex IDs are skipped. Uploaded CSV files are not stored.

The importer expects the standard Quotex trade-history fields below. Column names are normalized by the parser, but the source export should contain equivalent information.

| Field | Purpose | Example |
| --- | --- | --- |
| `Info` | Asset pair | `EUR/USD (OTC)` |
| `Profit` | Payout percentage | `85%` |
| `ID` | Unique broker trade ID | `c7a2-48f1-...` |
| `Open time` | Entry timestamp | `2026-08-29 18:30:00` |
| `Open Price` | Entry price | `1.15240` |
| `Close Time` | Expiration timestamp | `2026-08-29 18:31:00` |
| `Close Price` | Exit price | `1.15280` |
| `Type` | Trade direction | `Up` or `Down` |
| `Amount` | Stake amount | `10.00` |
| `Income` | Trade result or payout | `18.50` or `0.00` |

## Project Structure

```text
quotexjournal/
├── app/
│   ├── api/
│   │   ├── analytics/       # Analytics and balance calculations
│   │   ├── health/          # Health-check endpoint
│   │   ├── payments/        # Payment CRUD endpoints
│   │   └── trades/          # Trade CRUD and CSV import endpoint
│   ├── help/                # Help page
│   ├── privacy/             # Privacy page
│   ├── terms/               # Terms page
│   ├── globals.css          # Global design system
│   ├── layout.tsx           # Root layout and metadata
│   └── page.tsx             # Main application shell
├── components/              # Dashboard, journal, charts, and forms
├── lib/
│   ├── csvParser.ts         # CSV parsing and trade calculations
│   └── prisma.ts            # Prisma client singleton
├── prisma/
│   ├── migrations/          # Database migration history
│   ├── schema.prisma        # Trade and payment models
│   └── seed.ts               # Optional seed script
├── public/                  # Logos and favicon assets
├── scripts/                 # Database setup and maintenance scripts
├── eslint.config.mjs        # ESLint flat configuration
├── next.config.js           # Next.js configuration
├── package.json             # Scripts and dependencies
└── tsconfig.json            # TypeScript configuration
```

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Create an optimized production build. |
| `npm run start` | Serve the production build. |
| `npm run lint` | Run ESLint across the project. |
| `npx tsc --noEmit` | Check TypeScript without emitting files. |
| `npm run prisma:generate` | Generate the Prisma client. |
| `npm run prisma:migrate` | Create and apply a Prisma migration. |
| `npm run prisma:studio` | Open Prisma Studio. |
| `npm run init-db` | Run the project database initialization script. |

## Data and Privacy

Trade and payment records are stored in the PostgreSQL database configured by the server-only `DATABASE_URL`. Do not expose it through client-side environment variables, and do not commit `.env`, `.env.local`, exports, or other files containing personal or financial information.

## Contributing

1. Create a feature branch from the default branch.
2. Keep changes focused and include relevant documentation or tests.
3. Run `npm run lint`, `npx tsc --noEmit`, and `npm run build` before opening a pull request.
4. Describe user-facing changes and database changes clearly in the pull request.

## License

This project is licensed under the [MIT License](LICENSE).

## Disclaimer

MyTabs is provided for personal record-keeping and analytics. Trading digital options, foreign exchange, and other financial products involves substantial risk. Nothing in this project is financial, investment, legal, or tax advice.
