import { NextResponse } from "next/server";
import { databaseHealthDiagnostic } from "@/lib/prisma-connection";

const headers = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    const { default: prisma } = await import("@/lib/prisma");
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok" }, { headers });
  } catch (error) {
    console.error("Database health check failed", databaseHealthDiagnostic(error));
    return NextResponse.json({ status: "unavailable" }, { status: 503, headers });
  }
}
