import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  calculateStats,
  calculateDrawdown,
  getAssetStats,
  getConfidenceStats,
  getDailyStats,
  getHourlyStats,
  getDurationStats,
  getMarketTypeStats,
  getBalanceTimeline,
  getTradingInsights,
  ParsedTrade,
  ParsedPayment,
} from "@/lib/csvParser";
import { requireApprovedUser } from "@/lib/auth";
import { authErrorResponse } from "@/lib/api-auth";

export async function GET(request: NextRequest) {
  try {
    const user = await requireApprovedUser();
    const { searchParams } = new URL(request.url);
    const startingBalance = parseFloat(searchParams.get("startingBalance") || "1000") || 1000;
    const timeframe = searchParams.get("timeframe") || "30d";

    const [trades, payments] = await Promise.all([
      prisma.trade.findMany({
        where: { userId: user.id },
        orderBy: { openTime: "asc" },
      }),
      prisma.payment.findMany({
        where: { userId: user.id },
        orderBy: { date: "asc" },
      }),
    ]);

    const parsedTrades: ParsedTrade[] = trades.map((t) => ({
      assetPair: t.assetPair,
      direction: t.direction,
      entryPrice: t.entryPrice,
      exitPrice: t.exitPrice,
      amount: t.amount,
      income: t.income >= 0 ? t.income : 0,
      profitRate: t.profitRate,
      openTime: new Date(t.openTime),
      closeTime: new Date(t.closeTime),
      duration: t.duration,
      result: (t.income - t.amount) > 0 ? "WIN" : (t.income - t.amount) === 0 ? "TIE" : "LOSS",
      quotexId: t.quotexId,
    }));

    const parsedPayments: ParsedPayment[] = payments.map((p) => ({
      id: p.id,
      transactionId: p.transactionId,
      type: p.type as "Deposit" | "Withdrawal",
      amount: p.amount,
      paymentSystem: p.paymentSystem,
      status: p.status,
      date: new Date(p.date),
    }));

    const stats = calculateStats(parsedTrades);
    const assetStats = getAssetStats(parsedTrades);
    const dailyStats = getDailyStats(parsedTrades);
    const confidenceStats = getConfidenceStats(parsedTrades);
    const hourlyStats = getHourlyStats(parsedTrades);
    const durationStats = getDurationStats(parsedTrades);
    const marketStats = getMarketTypeStats(parsedTrades);
    const balanceTimeline = getBalanceTimeline(parsedTrades, parsedPayments, startingBalance, timeframe);
    const drawdown = calculateDrawdown(
      parsedTrades,
      balanceTimeline.summary.netCapitalFunded ?? (parsedPayments.length ? startingBalance : 0)
    );
    const insights = getTradingInsights(parsedTrades);

    return NextResponse.json(
      {
        stats,
        assetStats,
        dailyStats,
        confidenceStats,
        hourlyStats,
        durationStats,
        marketStats,
        balanceTimeline,
        drawdown,
        insights,
        payments: parsedPayments,
        totalTradesCount: parsedTrades.length,
      },
      { status: 200 }
    );
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    console.error("Analytics error:", error);
    return NextResponse.json(
      { error: "Failed to calculate analytics" },
      { status: 500 }
    );
  }
}
