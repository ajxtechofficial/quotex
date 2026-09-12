/**
 * Direct SQLite Database Initialization
 * Bypasses Prisma CLI issues by creating tables directly
 */

import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, "..", "prisma", "dev.db");

console.log("\n========================================");
console.log("  TradeQuest Database Initialization");
console.log("========================================\n");

console.log(`📁 Database path: ${dbPath}`);

const db = new Database(dbPath);

try {
  // Enable foreign keys
  db.pragma("foreign_keys = ON");

  // Create Trade table
  db.exec(`
    CREATE TABLE IF NOT EXISTS "Trade" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "assetPair" TEXT NOT NULL,
      "direction" TEXT NOT NULL,
      "entryPrice" REAL NOT NULL,
      "exitPrice" REAL NOT NULL,
      "amount" REAL NOT NULL,
      "income" REAL NOT NULL,
      "profitRate" REAL NOT NULL,
      "openTime" DATETIME NOT NULL,
      "closeTime" DATETIME NOT NULL,
      "duration" INTEGER NOT NULL,
      "result" TEXT NOT NULL,
      "quotexId" TEXT NOT NULL UNIQUE,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL
    );
  `);

  console.log("✓ Trade table created");

  // Create Session table
  db.exec(`
    CREATE TABLE IF NOT EXISTS "Session" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "startTime" DATETIME NOT NULL,
      "endTime" DATETIME,
      "tradeCount" INTEGER NOT NULL DEFAULT 0,
      "totalProfit" REAL NOT NULL DEFAULT 0,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL
    );
  `);

  console.log("✓ Session table created");

  // Create indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS "Trade_openTime_idx" ON "Trade"("openTime");
    CREATE INDEX IF NOT EXISTS "Trade_assetPair_idx" ON "Trade"("assetPair");
    CREATE INDEX IF NOT EXISTS "Trade_result_idx" ON "Trade"("result");
    CREATE INDEX IF NOT EXISTS "Session_startTime_idx" ON "Session"("startTime");
  `);

  console.log("✓ Indexes created");

  // Verify tables
  const tables = db
    .prepare(
      `SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'`
    )
    .all();

  console.log(`\n✓ Database initialized with ${tables.length} tables:`);
  tables.forEach((t) => console.log(`  - ${t.name}`));

  db.close();

  console.log("\n========================================");
  console.log("  ✅ Database Ready!");
  console.log("========================================\n");
  console.log("You can now run: npm run dev\n");

  process.exit(0);
} catch (error) {
  console.error("❌ Error:", error.message);
  db.close();
  process.exit(1);
}
