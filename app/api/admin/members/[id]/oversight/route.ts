import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { authErrorResponse } from "@/lib/api-auth";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const member = await prisma.user.findFirst({ where: { id, role: "MEMBER" }, select: { id: true } });
    if (!member) return NextResponse.json({ error: "Member not found" }, { status: 404 });

    const [tradeAggregate, tradeGroups, paymentAggregate, payments, recentTrades] = await Promise.all([
      prisma.trade.aggregate({ where: { userId: id }, _count: { _all: true }, _avg: { amount: true, income: true, duration: true }, _sum: { amount: true, income: true } }),
      prisma.trade.groupBy({ by: ["result"], where: { userId: id }, _count: { _all: true } }),
      prisma.payment.aggregate({ where: { userId: id }, _count: { _all: true }, _sum: { amount: true } }),
      prisma.payment.findMany({ where: { userId: id }, orderBy: { date: "desc" }, take: 5, select: { id: true, transactionId: true, type: true, amount: true, status: true, date: true } }),
      prisma.trade.findMany({ where: { userId: id }, orderBy: { openTime: "desc" }, take: 5, select: { id: true, assetPair: true, amount: true, income: true, result: true, openTime: true } }),
    ]);
    const wins = tradeGroups.find((group) => group.result === "WIN")?._count._all ?? 0;
    const losses = tradeGroups.find((group) => group.result === "LOSS")?._count._all ?? 0;
    return NextResponse.json({
      trades: {
        total: tradeAggregate._count._all,
        wins,
        losses,
        winRate: tradeAggregate._count._all ? (wins / tradeAggregate._count._all) * 100 : 0,
        totalProfitLoss: (tradeAggregate._sum.income ?? 0) - (tradeAggregate._sum.amount ?? 0),
        averageStake: tradeAggregate._avg.amount ?? 0,
        averagePayout: tradeAggregate._avg.income ?? 0,
        averageDuration: tradeAggregate._avg.duration ?? 0,
        recent: recentTrades,
      },
      payments: { count: paymentAggregate._count._all, totalAmount: paymentAggregate._sum.amount ?? 0, recent: payments },
    });
  } catch (error) {
    const response = authErrorResponse(error);
    if (response) return response;
    console.error("Admin member oversight failed:", error);
    return NextResponse.json({ error: "Unable to load member oversight" }, { status: 500 });
  }
}
