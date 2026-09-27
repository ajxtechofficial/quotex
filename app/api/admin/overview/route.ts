import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { authErrorResponse } from "@/lib/api-auth";

export async function GET() {
  try {
    await requireAdmin();
    const [members, publishedStrategies, draftStrategies, publishedVideos, draftVideos, recentRequests] =
      await Promise.all([
        prisma.user.groupBy({ by: ["status"], _count: { _all: true }, where: { role: "MEMBER" } }),
        prisma.strategy.count({ where: { published: true } }),
        prisma.strategy.count({ where: { published: false } }),
        prisma.vipVideo.count({ where: { published: true } }),
        prisma.vipVideo.count({ where: { published: false } }),
        prisma.accessRequest.findMany({
          take: 8,
          orderBy: { createdAt: "desc" },
          select: { id: true, traderId: true, status: true, createdAt: true, user: { select: { name: true, email: true } } },
        }),
      ]);

    const memberCounts = Object.fromEntries(members.map((entry) => [entry.status.toLowerCase(), entry._count._all]));
    return NextResponse.json({
      members: {
        total: Object.values(memberCounts).reduce((sum, count) => sum + count, 0),
        approved: memberCounts.approved ?? 0,
        pending: memberCounts.pending ?? 0,
        rejected: memberCounts.rejected ?? 0,
        suspended: memberCounts.suspended ?? 0,
      },
      content: { publishedStrategies, draftStrategies, publishedVideos, draftVideos },
      recentRequests,
    });
  } catch (error) {
    const response = authErrorResponse(error);
    if (response) return response;
    console.error("Admin overview failed:", error);
    return NextResponse.json({ error: "Unable to load admin overview" }, { status: 500 });
  }
}
