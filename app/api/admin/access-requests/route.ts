import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    await requireAdmin();
    const requests = await prisma.accessRequest.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        traderId: true,
        status: true,
        rejectionReason: true,
        reviewedAt: true,
        createdAt: true,
        user: { select: { name: true, email: true } },
      },
    });

    return NextResponse.json({ requests });
  } catch (error) {
    if (error instanceof Error && error.message === "AUTHENTICATION_REQUIRED") {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "ADMIN_REQUIRED") {
      return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
    }

    console.error("Admin access request lookup failed:", error);
    return NextResponse.json({ error: "Unable to load access requests" }, { status: 500 });
  }
}
