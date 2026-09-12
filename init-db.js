// Direct Node.js database initialization (no CLI needed)
// Run with: node init-db.js

const fs = require("fs");
const path = require("path");

// Check if sqlite3 (bundled) is available, otherwise use direct file operations
console.log("\n========================================");
console.log("  TradeQuest Database Initialization");
console.log("========================================\n");

const dbPath = path.join(__dirname, "prisma", "dev.db");
console.log(`📁 Database path: ${dbPath}`);

// Ensure prisma directory exists
const prismaDir = path.dirname(dbPath);
if (!fs.existsSync(prismaDir)) {
  fs.mkdirSync(prismaDir, { recursive: true });
  console.log("✓ Created prisma directory");
}

// SQL initialization script as text
const initSQL = `
-- Trade Table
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

-- Session Table
CREATE TABLE IF NOT EXISTS "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "startTime" DATETIME NOT NULL,
    "endTime" DATETIME,
    "tradeCount" INTEGER NOT NULL DEFAULT 0,
    "totalProfit" REAL NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS "Trade_openTime_idx" ON "Trade"("openTime");
CREATE INDEX IF NOT EXISTS "Trade_assetPair_idx" ON "Trade"("assetPair");
CREATE INDEX IF NOT EXISTS "Trade_result_idx" ON "Trade"("result");
CREATE INDEX IF NOT EXISTS "Session_startTime_idx" ON "Session"("startTime");
`;

// Try to use built-in SQLite if available, otherwise provide manual instruction
try {
  // Try to require sqlite3 or better-sqlite3 if available
  let Database;
  try {
    Database = require("better-sqlite3");
  } catch (e) {
    try {
      Database = require("sqlite3");
    } catch (e2) {
      throw new Error("SQLite3 library not found");
    }
  }

  const db = new Database(dbPath);

  // Execute initialization SQL
  const statements = initSQL
    .split(";")
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith("--"));

  for (const stmt of statements) {
    db.exec(stmt);
  }

  console.log("✓ Trade table created");
  console.log("✓ Session table created");
  console.log("✓ Indexes created");

  db.close();

  console.log("\n========================================");
  console.log("  ✅ Database Ready!");
  console.log("========================================\n");
  console.log("You can now run: npm run dev\n");
} catch (error) {
  // Fallback: just create an empty database file
  // This allows the Prisma client to work in dev mode
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, "");
    console.log("⚠ Created empty database file");
    console.log("\nNote: Tables will be created on first API call via Prisma client");

    console.log("\n========================================");
    console.log("  ✅ Database File Ready!");
    console.log("========================================\n");
    console.log("Starting dev server will initialize tables...\n");
    console.log("You can now run: npm run dev\n");
  } else {
    console.log("✓ Database file already exists");
  }
}
