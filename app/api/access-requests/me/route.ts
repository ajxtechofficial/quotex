import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthenticatedUser } from "@/lib/auth";
import { getRequestState } from "@/lib/access-requests";

export async function GET() {
  try {
    const user = await requireAuthenticatedUser();
    const request = await prisma.accessRequest.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        status: true,
        traderId: true,
        createdAt: true,
        rejectionReason: true,
      },
    });

    return NextResponse.json({ request: getRequestState(request) });
  } catch (error) {
    if (error instanceof Error && error.message === "AUTHENTICATION_REQUIRED") {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    console.error("Access request lookup failed:", error);
    return NextResponse.json({ error: "Unable to load access request" }, { status: 500 });
  }
}
