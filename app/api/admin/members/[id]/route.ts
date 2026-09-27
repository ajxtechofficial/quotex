import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { authErrorResponse } from "@/lib/api-auth";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const member = await prisma.user.findFirst({
      where: { id, role: "MEMBER" },
      select: {
        id: true, name: true, email: true, traderId: true, status: true, createdAt: true, supabaseId: true,
        accessRequests: { orderBy: { createdAt: "desc" }, select: { id: true, traderId: true, status: true, rejectionReason: true, createdAt: true, reviewedAt: true } },
        _count: { select: { trades: true, payments: true } },
      },
    });
    if (!member) return NextResponse.json({ error: "Member not found" }, { status: 404 });
    return NextResponse.json({ ...member, supabaseLinked: Boolean(member.supabaseId) });
  } catch (error) {
    const response = authErrorResponse(error);
    if (response) return response;
    console.error("Admin member detail failed:", error);
    return NextResponse.json({ error: "Unable to load member" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, context: Context) {
    try {
      await requireAdmin();
      const { id } = await context.params;
      const body = await request.json();
      if (body?.status !== "SUSPENDED" && body?.status !== "APPROVED") {
        return NextResponse.json({ error: "Invalid member status" }, { status: 400 });
      }
      const updated = await prisma.user.updateMany({
        where: { id, role: "MEMBER" },
        data: { status: body.status },
      });
      if (updated.count === 0) return NextResponse.json({ error: "Member not found" }, { status: 404 });
      return NextResponse.json({ status: body.status });
    } catch (error) {
      const response = authErrorResponse(error);
      if (response) return response;
      console.error("Admin member status update failed:", error);
      return NextResponse.json({ error: "Unable to update member status" }, { status: 500 });
  }
}
