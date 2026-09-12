# MyTabs

[![Status](https://img.shields.io/badge/status-active-success?style=flat-square)](https://github.com/your-username/quotexjournal)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow?style=flat-square)](LICENSE)

MyTabs is a self-directed trading journal and analytics platform for Quotex trade history. It turns broker CSV exports and payment records into a searchable ledger, balance timeline, performance dashboards, calendar heatmaps, and risk-management insights.

MyTabs is an analytics and record-keeping tool. It does not execute trades, manage funds, or provide financial advice.

## Features

- Import Quotex trade history from CSV files.
- Record deposits and withdrawals alongside trading activity.
- Track balance, funded capital, profit, win rate, drawdown, and expectancy.
- Explore performance by asset, session, duration, market type, and timeframe.
- Review daily results in a monthly trading calendar.
- Search, filter, sort, paginate, and export journal records.
- Log individual trades manually with calculated payout and profit data.
- Configure starting balance, stake defaults, profit targets, and loss limits.
- Run locally with SQLite and Prisma for simple, private data storage.

## Built With

- [Next.js 16](https://nextjs.org/) with the App Router and Turbopack
- [React 19](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Prisma](https://www.prisma.io/) with [SQLite](https://www.sqlite.org/)
- [Recharts](https://recharts.org/) for data visualization
- [Lucide React](https://lucide.dev/) for interface icons
- [PapaParse](https://www.papaparse.com/) for CSV parsing
- Custom CSS design system with PostCSS and Tailwind tooling

## Prerequisites

- Node.js 20.9 or newer
- npm 10 or newer
- A modern browser

Node.js 20.9 is required by Next.js 16. The application uses a local SQLite database by default, so no external database service is required for development.

## Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/ajxtechofficial/quotex.git
   cd quotex
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create the local environment file:

   ```bash
   copy .env.example .env
   ```

   On macOS or Linux, use `cp .env.example .env` instead.

4. Generate the Prisma client and create the SQLite schema:

   ```bash
   npx prisma generate
   npx prisma db push
   ```

   The local database is created at `prisma/dev.db`. It is intentionally ignored by Git because it contains local journal data.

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
npx prisma db push
npm run dev
```

The `Copy-Item` command creates the local `.env` file from the safe template. Restore any private environment values manually; never commit `.env`.

Before wiping the old Windows installation, manually copy these private files to a secure USB drive or backup:

- `.env` or `.env.local`, if present, including any private database URLs, tokens, or API keys.
- `prisma/dev.db` (and any other `*.db`, `*.sqlite`, or `*.sqlite3` file) if you need to preserve local journal data.
- Any private CSV exports or other local files containing trade, payment, or personal information.

These files are intentionally ignored by Git and cannot be restored by cloning the repository.

For a production build:

```bash
npm run build
npm run start
```

## CSV Import Format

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

Trade and payment records are stored in the local SQLite database configured by `DATABASE_URL`. Do not commit `.env`, `.env.local`, `prisma/dev.db`, exports, or other files containing personal or financial information.

## Contributing

1. Create a feature branch from the default branch.
2. Keep changes focused and include relevant documentation or tests.
3. Run `npm run lint`, `npx tsc --noEmit`, and `npm run build` before opening a pull request.
4. Describe user-facing changes and database changes clearly in the pull request.

## License

This project is licensed under the [MIT License](LICENSE).

## Disclaimer

MyTabs is provided for personal record-keeping and analytics. Trading digital options, foreign exchange, and other financial products involves substantial risk. Nothing in this project is financial, investment, legal, or tax advice.
