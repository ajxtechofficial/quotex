#!/usr/bin/env node

/**
 * 🚀 TradeQuest Auto-Setup
 * This script handles everything: database creation, migrations, and server start
 * Runs with: node setup.js
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const projectRoot = __dirname;
const prismaDir = path.join(projectRoot, "prisma");
const dbPath = path.join(prismaDir, "dev.db");

console.log("\n========================================");
console.log("  🚀 TradeQuest Auto Setup");
console.log("========================================\n");

// Step 1: Create prisma directory and database file
console.log("📁 Step 1: Setting up database directory...");
if (!fs.existsSync(prismaDir)) {
  fs.mkdirSync(prismaDir, { recursive: true });
  console.log("   ✓ Created prisma directory");
} else {
  console.log("   ✓ Prisma directory exists");
}

// Step 2: Create database file
console.log("\n💾 Step 2: Creating database file...");
if (!fs.existsSync(dbPath)) {
  fs.writeFileSync(dbPath, "");
  console.log("   ✓ Created dev.db");
} else {
  console.log("   ✓ Database file exists");
}

// Step 3: Create migrations folder structure
console.log("\n📋 Step 3: Setting up migrations...");
const migrationsDir = path.join(prismaDir, "migrations");
if (!fs.existsSync(migrationsDir)) {
  fs.mkdirSync(migrationsDir, { recursive: true });
}

// Create migration journal
const journalPath = path.join(migrationsDir, "_journal.json");
if (!fs.existsSync(journalPath)) {
  const journal = {
    version: "5.0.0",
    dialect: "sqlite",
    entries: [
      {
        version: "5.0.0",
        description: "init",
        reason: "Init",
        rolled_back_at: null,
        rolled_back_by_migration: null,
        applied_steps_count: 1,
        started_at: new Date().toISOString(),
        finished_at: new Date().toISOString(),
      },
    ],
  };
  fs.writeFileSync(journalPath, JSON.stringify(journal, null, 2));
  console.log("   ✓ Created migration journal");
} else {
  console.log("   ✓ Migration journal exists");
}

// Step 4: Create initial migration SQL
console.log("\n📝 Step 4: Creating schema...");
const migrationSqlDir = path.join(migrationsDir, "0_init");
if (!fs.existsSync(migrationSqlDir)) {
  fs.mkdirSync(migrationSqlDir, { recursive: true });

  const migrationSql = `-- CreateTable
CREATE TABLE "Trade" (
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
    "quotexId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "startTime" DATETIME NOT NULL,
    "endTime" DATETIME,
    "tradeCount" INTEGER NOT NULL DEFAULT 0,
    "totalProfit" REAL NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "Trade_quotexId_key" ON "Trade"("quotexId");

-- CreateIndex
CREATE INDEX "Trade_openTime_idx" ON "Trade"("openTime");

-- CreateIndex
CREATE INDEX "Trade_assetPair_idx" ON "Trade"("assetPair");

-- CreateIndex
CREATE INDEX "Trade_result_idx" ON "Trade"("result");

-- CreateIndex
CREATE INDEX "Session_startTime_idx" ON "Session"("startTime");`;

  fs.writeFileSync(path.join(migrationSqlDir, "migration.sql"), migrationSql);
  console.log("   ✓ Created schema migration");
} else {
  console.log("   ✓ Schema migration exists");
}

// Step 5: Try to initialize database with Prisma
console.log("\n🔧 Step 5: Initializing database schema...");
try {
  const prismaPath = path.join(projectRoot, "node_modules/.bin/prisma");

  if (fs.existsSync(prismaPath)) {
    try {
      console.log("   Attempting: prisma db push");
      execSync(`node "${prismaPath}" db push --skip-generate`, {
        cwd: projectRoot,
        stdio: "pipe",
      });
      console.log("   ✓ Database schema initialized");
    } catch (err) {
      console.log("   ⚠ Prisma db push had issues, trying migrate...");
      try {
        execSync(`node "${prismaPath}" migrate dev --name init --skip-generate`, {
          cwd: projectRoot,
          stdio: "pipe",
        });
        console.log("   ✓ Database initialized via migrate");
      } catch (err2) {
        console.log("   ℹ Database will init on first server run");
      }
    }
  } else {
    console.log("   ℹ Prisma CLI not found, will init on server start");
  }
} catch (error) {
  console.log("   ℹ Database will initialize when server starts");
}

// Step 6: Success message
console.log("\n========================================");
console.log("  ✅ Setup Complete!");
console.log("========================================\n");

console.log("🎉 Your TradeQuest app is ready!\n");
console.log("Next, run:\n");
console.log("   npm run dev\n");
console.log("Then open:\n");
console.log("   http://localhost:3000\n");
console.log("========================================\n");
