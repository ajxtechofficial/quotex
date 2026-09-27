import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { authErrorResponse } from "@/lib/api-auth";

const PAGE_SIZE = 25;
type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const target = await prisma.user.findFirst({ where: { id, role: "MEMBER" }, select: { id: true } });
    if (!target) return NextResponse.json({ error: "Member not found" }, { status: 404 });
    const page = Math.min(10_000, Math.max(1, Number.parseInt(request.nextUrl.searchParams.get("page") ?? "1", 10) || 1));
    const [trades, total] = await Promise.all([
      prisma.trade.findMany({
        where: { userId: target.id },
        orderBy: { openTime: "desc" },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        select: { id: true, assetPair: true, direction: true, amount: true, income: true, result: true, openTime: true, duration: true },
      }),
      prisma.trade.count({ where: { userId: target.id } }),
    ]);
    return NextResponse.json({ trades, page, pageSize: PAGE_SIZE, total, totalPages: Math.ceil(total / PAGE_SIZE) });
  } catch (error) {
    const response = authErrorResponse(error);
    if (response) return response;
    console.error("Admin member trades failed:", error);
    return NextResponse.json({ error: "Unable to load member trades" }, { status: 500 });
  }
}
