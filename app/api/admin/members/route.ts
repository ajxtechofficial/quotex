import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { authErrorResponse } from "@/lib/api-auth";

const PAGE_SIZE = 25;
const statuses = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"] as const;

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const params = request.nextUrl.searchParams;
    const page = Math.min(10_000, Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1));
    const search = (params.get("search")?.trim() ?? "").slice(0, 100);
    const status = params.get("status");
    const where = {
      role: "MEMBER" as const,
      ...(status && statuses.includes(status as (typeof statuses)[number]) ? { status: status as (typeof statuses)[number] } : {}),
      ...(search
        ? { OR: [{ name: { contains: search, mode: "insensitive" as const } }, { email: { contains: search, mode: "insensitive" as const } }, { traderId: { contains: search, mode: "insensitive" as const } }] }
        : {}),
    };
    const [members, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        select: { id: true, name: true, email: true, traderId: true, status: true, createdAt: true, _count: { select: { trades: true } } },
      }),
      prisma.user.count({ where }),
    ]);
    return NextResponse.json({ members, page, pageSize: PAGE_SIZE, total, totalPages: Math.ceil(total / PAGE_SIZE) });
  } catch (error) {
    const response = authErrorResponse(error);
    if (response) return response;
    console.error("Admin member lookup failed:", error);
    return NextResponse.json({ error: "Unable to load members" }, { status: 500 });
  }
}
