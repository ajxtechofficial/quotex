# Deploy MyTabs to Vercel

Use the `agents/technical-audit-implementation-plan` branch. It contains the Supabase Auth, PostgreSQL, member approval, and single-administrator app. The application uses Next.js 16.4.6, React 19, Prisma 6.19.0, and npm.

## 1. Prepare GitHub and the Vercel project

1. In the Supabase worktree, review the branch with `git status --short --branch` and confirm the commit you intend to deploy with `git log -1 --oneline`. Keep `.env`, `.env.local`, credentials, database exports, and member records out of Git. Commit only the reviewed files and the placeholder `.env.example`.
2. Once the push is approved, publish this branch to the private GitHub repository. For the existing remote, the branch-specific command is `git push -u origin agents/technical-audit-implementation-plan`. Verify the reviewed commit and the branch are visible in GitHub.
3. In Vercel, select the intended team and connect the GitHub repository. Vercel may select `main` automatically during import. If the import screen would immediately deploy `main`, create an empty project using `vercel project add` and connect the repository under **Settings → Git → Connected Git Repository**. In **Settings → Environments → Production → Branch Tracking**, enter `agents/technical-audit-implementation-plan` before creating the first production deployment. [Vercel Git setup](https://vercel.com/docs/git) · [Create a project](https://vercel.com/docs/cli/project)
4. In the project build settings, use the following values. [Vercel build settings](https://vercel.com/docs/builds/configure-a-build)

| Setting | Value |
| --- | --- |
| Framework preset | Next.js |
| Root directory | Repository root, `.` |
| Node.js version | 22.x |
| Install command | `npm ci --include=dev` |
| Build command | `npm run build` |
| Output directory | Next.js default. Leave the override blank. |

The build uses the committed npm lockfile and runs `prisma generate` before `next build`. Prisma Client generation and static rendering work without a database connection. The admin pages and database API routes render on demand with the Next.js Node.js runtime. The icon reads a bundled logo during its build. Uploads are parsed in memory and saved through Prisma to PostgreSQL. Display preferences stay in browser storage.

## 2. Set environment variables and database connections

In **Vercel → Project → Settings → Environment Variables**, choose **Production** and add the three Vercel values below. Use separate Supabase and PostgreSQL resources if you configure a preview deployment. Public Supabase values are embedded in the client bundle, so changes require a new build. [Vercel environment variables](https://vercel.com/docs/environment-variables)

| Variable | Where to set it | Phase and exposure |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel Production | Required at build and runtime. Public project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel Production | Required at build and runtime. Use the project's publishable key or legacy anon key. |
| `DATABASE_URL` | Vercel Production, marked sensitive | Required at runtime. Server-only pooled PostgreSQL URI. |
| `DIRECT_URL` | Authorized migration machine | Required by Prisma validation and migration commands. Server-only. Exclude it from the Vercel environment. |
| `LEGACY_OWNER_USER_ID` | Authorized migration machine when needed | Optional application admin ID for the one-time ownership backfill. |
| `NODE_ENV` | Set by Next.js and Vercel | Controls production cookie behavior. Leave the platform default. |

In Supabase, use **Connect** to copy the URI variants for this project, and **Settings → API Keys** for the browser key. Keep database passwords and any service-role or secret API keys out of browser variables. Use [.env.example](../.env.example) to identify placeholders and preserve existing local environment files.

### Configure the Prisma connections

1. In Supabase project `hpsfetwsndmdsublsdqq`, open **Connect → Transaction pooler** and copy the shared pooler URI privately. Keep the displayed username, host, database and port **6543**. Insert the database password with any reserved characters percent-encoded once. Set the query string to the following value:

   ```text
   ?pgbouncer=true&connection_limit=1&sslmode=require&sslaccept=strict&sslcert=prod-ca-2021.crt
   ```

2. In **Vercel → Project → Settings → Environment Variables**, open `DATABASE_URL` for **Production**, set the complete URI as a **Sensitive** value and save. Enter it without surrounding quotes. The app resolves `sslcert=prod-ca-2021.crt` to the absolute path of the bundled CA before creating Prisma Client. Keep the filename in the Vercel variable so the deployment can supply its own filesystem root. The repository supplies the public CA in `prisma/prod-ca-2021.crt`, and `next.config.js` includes it in server output traces. Keep this variable server-only. Activate it with a separately authorized **new Production deployment of the commit containing the CA**. Check `/api/health` for HTTP 200 after deployment. [Prisma 6 PostgreSQL options](https://www.prisma.io/docs/orm/v6/overview/databases/postgresql) · [Vercel environment variables](https://vercel.com/docs/environment-variables)
3. On the authorized migration machine, set `DIRECT_URL` privately from **Connect → Session pooler**, port **5432**, for the same project and database. Use the following query, replacing the path with the absolute path to the committed CA in that checkout (percent-encode special characters in the path). The existing migration role owns the app tables. Keep the runtime URI on the transaction pooler and the migration URI on the migration machine. [Supabase database connections](https://supabase.com/docs/guides/database/connecting-to-postgres)

   ```text
   ?sslmode=require&sslaccept=strict&sslcert=/absolute/path/to/prisma/prod-ca-2021.crt
   ```

The certificate comes from Supabase's official download. When Supabase rotates its CA, check the project's **Database → Settings → SSL Configuration → Download certificate**, verify the replacement, and test the new bundle before switching production. [Official Supabase CA](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt)

### Enable TLS on the pooler-to-database connection

1. Schedule an interruption window with the project owner. Check that each database client can reconnect with TLS. The two client-to-pooler connections above have been verified against production. Supabase can disconnect sessions when applying SSL enforcement.
2. After separate approval, open **Supabase → project hpsfetwsndmdsublsdqq → Database → Settings → SSL Configuration**. Enable **Enforce SSL on incoming connections**, save, and confirm the change if prompted.
3. Reconnect on **6543** and **5432** in fresh certificate-verified sessions. Run the query below in each session and confirm `ssl` is true and a TLS version is present. A dashboard SQL Editor session tests a different connection path. Verify the deployed app's health and sign-in after reconnecting. [Supabase SSL enforcement](https://supabase.com/docs/guides/platform/ssl-enforcement) · [Checking the pooler's TLS connection](https://supabase.com/kb/troubleshooting/pg_stat_ssl-shows-ssl-false-when-connecting-via-the-connection-pooler-59edc3)

   ```sql
   SELECT ssl, version FROM pg_stat_ssl WHERE pid = pg_backend_pid();
   ```

### Browser access to application data

- Under **Integrations → Data API**, disable **Enable Data API** if this Supabase project serves this app alone. On a shared project, leave unrelated integrations in place and verify that browser roles cannot access the six MyTabs tables. Verify RLS is enabled with no policies that grant browser roles access, and review the grants. Also restrict access to `_prisma_migrations` if the Data API exposes its schema. MyTabs uses the Data API key for Auth and reads application records through Prisma. [Supabase Data API security](https://supabase.com/docs/guides/api/securing-your-api)

## 3. Configure Supabase Auth

1. Pick the canonical production HTTPS origin, such as `https://your-project.vercel.app`. In **Authentication → URL Configuration**, set **Site URL** to that origin. Add the exact URL `https://your-project.vercel.app/auth/callback` to **Redirect URLs**, substituting the real origin. If a custom domain becomes canonical, update Site URL and add its exact callback before switching traffic. Add development or stable preview callbacks to the matching development project. [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
2. Under **Authentication → Sign In / Providers**, enable **Email**, enable **Confirm email**, and require a minimum password length of at least eight characters. Enable sign-ups when ready to accept new accounts. Keep the default **Confirm signup** email template using `{{ .ConfirmationURL }}`. The app sends the email confirmation flow to the same `/auth/callback` used by OAuth. If the browser that opens the confirmation link lacks the original PKCE verifier, sign in with the newly confirmed account on `/login`. [Supabase email and password setup](https://supabase.com/docs/guides/auth/passwords)
3. Under **Authentication → Emails → SMTP Settings**, configure the existing production SMTP service before inviting addresses outside the project team. Use a verified sender domain, turn off link rewriting for auth messages, and send a confirmation to a test address. Review **Authentication → Rate Limits** for sign-up and sign-in before opening access. [Supabase SMTP setup](https://supabase.com/docs/guides/auth/auth-smtp)
4. For the existing **Google** provider, open its Supabase provider settings and copy the displayed callback URI, normally `https://PROJECT_REF.supabase.co/auth/v1/callback`. In the Google OAuth web client, add this exact URI to **Authorized redirect URIs** and add your Vercel origin to **Authorized JavaScript origins**. Put the Google Client ID and Client Secret in the Supabase Google provider settings. Verify the Google consent screen permits your intended users. [Supabase Google setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

## 4. Apply the database migrations with approval

All six committed migrations and the subsequent browser-role privilege cleanup have already been verified on production project `hpsfetwsndmdsublsdqq`. For a new or restored database, check the migration history and the application table grants separately. The privilege cleanup was an owner operation outside Prisma migration history. Its exact SQL and scope are recorded in [the project status](PROJECT_STATUS.md).

Run the following from the reviewed branch on a trusted machine, with Node.js 22 and the two PostgreSQL variables supplied through a private environment. Keep migrations out of Vercel's build and run them only after the production target and backup have been approved.

1. Take a database backup and confirm the restore procedure. Rehearse this release on a staging copy if the target contains existing data. For an existing production database, compare the known migration history and check for unowned rows with the read-only queries below. A database with existing app tables but no matching Prisma history needs an explicit baseline review before deployment.

   ```sql
   SELECT count(*) AS unowned_trades FROM "Trade" WHERE "userId" IS NULL;
   SELECT count(*) AS unowned_payments FROM "Payment" WHERE "userId" IS NULL;
   ```

2. Install and validate, then inspect migration status. On a new empty database, a report that the migration table is missing and migrations are pending is expected.

   ```bash
   npm ci --include=dev
   npm exec --no -- prisma validate
   npm exec --no -- prisma generate
   npm exec --no -- prisma migrate status
   ```

3. If unowned rows exist, verify that they belong to the same existing administrator. Check that user has role `ADMIN` and set `LEGACY_OWNER_USER_ID` to their application `"User".id`. Review both PostgreSQL URLs before running the backfill. It writes through `DATABASE_URL` and changes only rows without an owner. Confirm both unowned counts are then zero.

   ```bash
   node --experimental-strip-types scripts/backfill-legacy-owner.ts
   ```

4. Run the reviewed migrations and verify the applied history. The ownership migration refuses to proceed while rows are unowned. The last migration enables RLS on `User`, `Trade`, `Payment`, `AccessRequest`, `Strategy`, and `VipVideo`. It replaces global external-ID indexes with per-member indexes and preserves records. Large journals may need a maintenance window while PostgreSQL builds the new indexes.

   ```bash
   npm exec --no -- prisma migrate deploy
   npm exec --no -- prisma migrate status
   ```

   If Prisma records a failed ownership migration, pause and inspect the database and migration log. Once the failure is verified as the ownership guard and the backfill has been reviewed and completed, the recovery command is `npm exec --no -- prisma migrate resolve --rolled-back 20260928024000_require_trade_payment_ownership`, followed by `npm exec --no -- prisma migrate deploy`. Use a separate approval for corrective production migration actions. Never run `prisma migrate reset`, `prisma migrate dev`, or `prisma db push` on production. [Prisma production migration workflow](https://www.prisma.io/docs/orm/prisma-migrate/workflows/development-and-production)

## 5. Deploy the reviewed commit and verify the first admin

1. Confirm the production branch, commit, environment, and build settings in Vercel. Create a deployment from the full Git branch or reviewed commit in **Deployments → Create Deployment**. Confirm the deployment is for **Production** and wait for the build to publish. [Create deployments from Git](https://vercel.com/docs/git)
2. Open the canonical HTTPS origin. Check `/login` and `/register`, then open `/api/health`. Expect HTTP 200 with `{"status":"ok"}`. HTTP 503 indicates a database connection problem. Migration status confirms the schema independently.
3. If no administrator exists, use the intended owner's verified account to sign in once so the app provisions its internal User row. Find the owner's Supabase Auth user ID in **Authentication → Users**. In the SQL Editor, first inspect the recorded admin and matching application user using the SELECT below. If an administrator already exists, verify that account and skip promotion. For an approved first promotion, replace both placeholders in the UPDATE, run it separately, and confirm that exactly one row returns.

   ```sql
   SELECT id, email, role, status, "supabaseId" FROM "User"
   WHERE role = 'ADMIN' OR "supabaseId" = '<VERIFIED_AUTH_USER_ID>';

   UPDATE "User"
   SET role = 'ADMIN', status = 'APPROVED', "updatedAt" = CURRENT_TIMESTAMP
   WHERE "supabaseId" = '<VERIFIED_AUTH_USER_ID>'
     AND email = '<LOWERCASE_OWNER_EMAIL>'
     AND NOT EXISTS (SELECT 1 FROM "User" WHERE role = 'ADMIN')
   RETURNING id, role, status;
   ```

4. Sign out and sign back in. The owner should reach `/admin`. Secure access to the owner's Supabase account and to the Vercel, Supabase, and GitHub dashboards. Keep the application to one administrator.

## 6. Run the production acceptance checks

Use synthetic records and a second browser profile. The local production smoke tests used disposable PostgreSQL and simulated Supabase Auth. These checks exercise the real domain and providers.

| Flow | Expected result |
| --- | --- |
| Registration, confirmation, password login, and Google | The email arrives, both sign-in options return to the canonical domain, and a new user lands on onboarding. |
| Logout and session refresh | A reload preserves a valid session. Sign-out clears access. Authenticated responses are private and no-store, and production auth cookies carry Secure and SameSite=Lax. |
| Approval and oversight | The test member submits a Trader ID. Pending and rejected accounts are denied journal data. Approve an account and suspend/reactivate it from member management. The admin sees requests and member oversight. |
| Trading and CSV | The approved dashboard loads. Add a manual trade, import a known sample twice, and check duplicate counts, analytics, and the journal. Repeat with a second approved member using the same external ID and verify that each sees only its own records. |
| Payments | Add synthetic payments and verify balances and the ledger for each member. |
| Strategies and VIP videos | Publish a strategy and a valid test YouTube entry, and verify an approved member sees only published content. Verify ordinary members cannot publish and logged-out users cannot read the libraries. |
| Access and data privacy | Visit admin pages while signed out and while signed in as a member. Confirm API denials and verify that Supabase's browser roles cannot retrieve MyTabs tables through the Data API. |

The CSV route accepts `.csv` files below **500 KiB** and up to **5,000 rows**, with header and row validation. Split larger files before importing. The API saves valid rows in a bounded bulk operation and returns counts. Test a representative upper-size journal against your Vercel plan's request, response, and execution limits. Vercel documents a standard 4.5 MB function response limit. The trade and analytics endpoints can return large histories. Unlisted YouTube videos can be shared by viewers who have the video link. [Vercel function limits](https://vercel.com/docs/functions/limitations)

## 7. Diagnose, redeploy, and roll back

- **Build fails.** Check the commit, root, Node.js 22.x, lockfile, and install settings in **Deployments → Build Logs**. Verify the build log shows Prisma generation before Next.js compilation.
- **Health returns 503 or journal pages fail.** Check Vercel **Logs**, the pooler host and ports, URI password encoding, CA trust, and Supabase database availability. Verify the deployed runtime role can access app tables and check the Prisma migration status from the migration machine. Restart with a new deployment after changing runtime environment variables.
- **Investigate a database 503.** Open the affected deployment's **Runtime Logs**, request `/api/health`, and look for `Database health check failed`. The browser receives only a status. The server entry reports a Prisma code when available, an error category, and configuration checks. A missing or invalid `databaseUrl` means checking the Production scope and URI formatting, including accidental surrounding quotes. For the documented Production URI, expect `transactionPooler`, `strictTls`, `bundledCaSelected`, and `bundledCaPresent` to be true. If the CA is absent, check the deployed source and build traces. For `P1000`, check the database login privately. For `P1001`, check the pooler host, port and network reachability. For a TLS error, confirm that the CA matches the Supabase project and compare both pooler connections from a trusted machine. An engine error calls for checking Prisma generation and the native engine in the deployed function. Keep certificate verification enabled.
- **Verify the live revision and runtime.** Open the deployment assigned to the production hostname and check its **Source** commit and environment. Under **Settings → Build and Deployment → Node.js Version**, select **22.x** to match `package.json`. Under **Settings → Environments → Production → Branch Tracking**, select `agents/technical-audit-implementation-plan` before publishing future releases. Check the install and build commands against section 1. Environment edits apply to new deployments. [Vercel Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) · [Vercel branch tracking](https://vercel.com/docs/git)
- **Auth redirects or sessions fail.** Compare the browser origin with the Supabase Site URL and callback allowlist. For Google, check its redirect URI on the Google client. For email, check Supabase Auth logs and SMTP delivery. Verify caching headers and cookie attributes in browser developer tools without capturing cookie values.
- **CSV or ledger requests fail.** Check the CSV size, row count, and columns first. A 413 from Vercel may indicate the function payload limit. Check Vercel function duration and response size on representative journal data.
- **Redeploy.** After local verification, push the approved commit to the tracked branch or use **Deployments → ⋯ → Redeploy** for changes to the environment. Check the new commit, health response, and the affected acceptance checks. Apply any reviewed database migrations separately.
- **Roll back.** In Vercel **Overview → Instant Rollback**, select a previous Supabase/PostgreSQL deployment that is compatible with the current database schema. Rollback restores the previous build and its environment configuration. Database changes stay in place. For a schema incident, preserve the database and prepare a reviewed forward fix. When a corrected release is ready, use **Undo Rollback** or promote the verified deployment to restore normal automatic production assignment. [Vercel Instant Rollback](https://vercel.com/docs/instant-rollback)

Before onboarding real users, finish the acceptance checks, confirm backups and a restore rehearsal, exercise authentication rate limits, and monitor authenticated upload and access-request traffic. Add platform rate controls if your traffic or abuse tests require them. Keep production log access restricted and avoid storing credentials, cookies, raw CSV files, or member financial records in logs or support reports.
