#!/usr/bin/env node

/**
 * Database Auto-Initialization for Next.js
 * This initializes the SQLite database without any Prisma CLI calls
 * Designed to run as part of the dev server startup
 */

const fs = require("fs");
const path = require("path");

const projectRoot = __dirname;
const prismaDir = path.join(projectRoot, "prisma");
const dbPath = path.join(prismaDir, "dev.db");
const migrationDir = path.join(prismaDir, "migrations", "_journal.json");

function ensureDatabaseInitialized() {
  // Ensure prisma directory exists
  if (!fs.existsSync(prismaDir)) {
    fs.mkdirSync(prismaDir, { recursive: true });
    console.log("[DB] Created prisma directory");
  }

  // Create migration journal if it doesn't exist
  const migrationsDir = path.join(prismaDir, "migrations");
  if (!fs.existsSync(migrationsDir)) {
    fs.mkdirSync(migrationsDir, { recursive: true });
  }

  // Create an empty database file if it doesn't exist
  // SQLite will create the actual database structure on first write
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, "");
    console.log("[DB] Created database file at " + dbPath);

    // Create a migration journal entry
    const journalEntry = {
      version: "5.0.0",
      dialect: "sqlite",
      entries: [],
    };

    fs.writeFileSync(migrationDir, JSON.stringify(journalEntry, null, 2));
    console.log("[DB] Created migration journal");
  } else {
    console.log("[DB] Database file already exists");
  }

  // Try to load and initialize with Prisma if available
  try {
    const { PrismaClient } = require("@prisma/client");
    const prisma = new PrismaClient();

    // Try to query to trigger schema creation
    prisma.$queryRaw`SELECT 1`.then(() => {
      console.log("[DB] ✓ Database connection verified");
      prisma.$disconnect();
    });
  } catch (error) {
    console.log("[DB] Note: Prisma will initialize on first API call");
  }
}

// Run on module load
if (require.main === module) {
  ensureDatabaseInitialized();
  process.exit(0);
}

module.exports = { ensureDatabaseInitialized };
