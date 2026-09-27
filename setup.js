#!/usr/bin/env node

const { execFileSync } = require("node:child_process");
const path = require("node:path");

const prismaCommand = path.join(
  process.cwd(),
  "node_modules",
  ".bin",
  process.platform === "win32" ? "prisma.cmd" : "prisma"
);

console.log("Applying PostgreSQL Prisma migrations...");
execFileSync(prismaCommand, ["migrate", "deploy"], {
  stdio: "inherit",
});

console.log("Database setup complete. Run `npm run dev` to start the application.");
