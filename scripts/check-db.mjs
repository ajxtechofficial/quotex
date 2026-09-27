#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import path from "node:path";

const prismaCommand = path.join(
  process.cwd(),
  "node_modules",
  ".bin",
  process.platform === "win32" ? "prisma.cmd" : "prisma"
);

console.log("Checking PostgreSQL migration status...");
execFileSync(prismaCommand, ["migrate", "status"], {
  stdio: "inherit",
});
