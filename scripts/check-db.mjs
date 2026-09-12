#!/usr/bin/env node

/**
 * Automatic Database Initialization
 * This runs on app startup and creates tables if they don't exist
 */

import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, "..");
const dbPath = path.join(projectRoot, "prisma", "dev.db");

console.log("[TradeQuest] Checking database...");

// Ensure prisma directory exists
const prismaDir = path.dirname(dbPath);
if (!fs.existsSync(prismaDir)) {
  fs.mkdirSync(prismaDir, { recursive: true });
}

// Create empty database file if it doesn't exist
if (!fs.existsSync(dbPath)) {
  fs.writeFileSync(dbPath, "");
  console.log("[TradeQuest] Created database file at:", dbPath);

  // Try to initialize with Prisma
  console.log("[TradeQuest] Attempting to initialize schema...");

  try {
    // Try to execute Prisma commands via node
    const prismaPath = path.join(projectRoot, "node_modules", ".bin", "prisma");

    if (fs.existsSync(prismaPath)) {
      // Execute prisma db push (or migrate dev if available)
      const child = spawn("node", [prismaPath, "db", "push", "--skip-generate"], {
        cwd: projectRoot,
        stdio: "pipe",
      });

      child.on("close", (code) => {
        if (code === 0) {
          console.log("[TradeQuest] ✓ Database initialized");
        } else {
          console.log("[TradeQuest] ⚠ Database will be initialized on first API call");
        }
      });
    } else {
      console.log("[TradeQuest] ⚠ Prisma CLI not found, will init on first use");
    }
  } catch (error) {
    console.log("[TradeQuest] ⚠ Could not auto-init, will create on first use");
  }
} else {
  console.log("[TradeQuest] ✓ Database file exists");
}
