import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    message: "Database migration endpoint",
    instructions: "Run 'npx prisma migrate deploy' with DATABASE_URL configured",
  });
}
