import { NextResponse } from "next/server";
import { spawn } from "child_process";
import path from "path";

export async function GET() {
  return NextResponse.json({
    message: "Database initialization endpoint",
    instructions: "Run 'npx prisma db push' in the project root directory",
  });
}
