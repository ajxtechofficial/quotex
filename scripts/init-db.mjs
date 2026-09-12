#!/usr/bin/env node

/**
 * Direct database initialization script
 * This initializes the SQLite database without relying on Prisma migrations
 */

import sqlite3 from "sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = path.join(__dirname, "prisma", "dev.db");

console.log("🚀 Initializing TradeQuest Database...");
console.log(`📁 Database path: ${dbPath}`);

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("❌ Error opening database:", err);
    process.exit(1);
  }

  console.log("✓ Database connection established");

  // Create tables
  const createTablesSQL = `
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

    CREATE TABLE IF NOT EXISTS "Session" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "startTime" DATETIME NOT NULL,
      "endTime" DATETIME,
      "tradeCount" INTEGER NOT NULL DEFAULT 0,
      "totalProfit" REAL NOT NULL DEFAULT 0,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL
    );

    CREATE INDEX IF NOT EXISTS "Trade_openTime_idx" ON "Trade"("openTime");
    CREATE INDEX IF NOT EXISTS "Trade_assetPair_idx" ON "Trade"("assetPair");
    CREATE INDEX IF NOT EXISTS "Trade_result_idx" ON "Trade"("result");
    CREATE INDEX IF NOT EXISTS "Session_startTime_idx" ON "Session"("startTime");
  `;

  db.exec(createTablesSQL, (err) => {
    if (err) {
      console.error("❌ Error creating tables:", err);
      process.exit(1);
    }

    console.log("✓ Database tables created successfully");
    console.log("✓ Indexes created successfully");
    console.log("\n========================================");
    console.log("✅ Database initialized successfully!");
    console.log("========================================\n");
    console.log("You can now run: npm run dev\n");

    db.close();
    process.exit(0);
  });
});
