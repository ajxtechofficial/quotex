import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminMemberDetailPage({ params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof Error && error.message === "AUTHENTICATION_REQUIRED") redirect("/login");
    redirect("/onboarding");
  }
  const { id } = await params;
  const member = await prisma.user.findFirst({
    where: { id, role: "MEMBER" },
    select: {
      id: true, name: true, email: true, traderId: true, status: true, createdAt: true, supabaseId: true,
      accessRequests: { orderBy: { createdAt: "desc" }, select: { traderId: true, status: true, rejectionReason: true, createdAt: true, reviewedAt: true } },
    },
  });
  if (!member) notFound();
  const [tradeAggregate, tradeGroups, paymentAggregate, recentTrades, recentPayments] = await Promise.all([
    prisma.trade.aggregate({ where: { userId: id }, _count: { _all: true }, _avg: { amount: true, income: true, duration: true }, _sum: { amount: true, income: true } }),
    prisma.trade.groupBy({ by: ["result"], where: { userId: id }, _count: { _all: true } }),
    prisma.payment.aggregate({ where: { userId: id }, _count: { _all: true }, _sum: { amount: true } }),
    prisma.trade.findMany({ where: { userId: id }, orderBy: { openTime: "desc" }, take: 10, select: { id: true, assetPair: true, amount: true, income: true, result: true, openTime: true } }),
    prisma.payment.findMany({ where: { userId: id }, orderBy: { date: "desc" }, take: 10, select: { id: true, transactionId: true, type: true, amount: true, status: true, date: true } }),
  ]);
  const wins = tradeGroups.find((group) => group.result === "WIN")?._count._all ?? 0;
  const totalTrades = tradeAggregate._count._all;
  return (
    <main className="content-container">
      <p><Link href="/admin/members">← Members</Link></p>
      <h1>{member.name || "Unnamed member"}</h1>
      <p>{member.email} · Trader ID: {member.traderId || "—"} · Status: {member.status}</p>
      <p>Joined: {member.createdAt.toLocaleDateString()} · Supabase linked: {member.supabaseId ? "Yes" : "No"}</p>
      <section><h2>Read-only trading oversight</h2><p>{totalTrades} trades · {wins} wins · Win rate: {totalTrades ? ((wins / totalTrades) * 100).toFixed(1) : "0.0"}%</p><p>P&amp;L: {((tradeAggregate._sum.income ?? 0) - (tradeAggregate._sum.amount ?? 0)).toFixed(2)} · Avg stake: {(tradeAggregate._avg.amount ?? 0).toFixed(2)} · Avg duration: {(tradeAggregate._avg.duration ?? 0).toFixed(0)}s</p><h3>Recent trades</h3><ul>{recentTrades.map((trade) => <li key={trade.id}>{trade.openTime.toLocaleString()} · {trade.assetPair} · {trade.result} · {(trade.income - trade.amount).toFixed(2)}</li>)}</ul></section>
      <section><h2>Read-only payment oversight</h2><p>{paymentAggregate._count._all} payments · Total recorded: {(paymentAggregate._sum.amount ?? 0).toFixed(2)}</p><ul>{recentPayments.map((payment) => <li key={payment.id}>{payment.date.toLocaleDateString()} · {payment.type} · {payment.amount.toFixed(2)} · {payment.status}</li>)}</ul></section>
      <section><h2>Access history</h2><ul>{member.accessRequests.map((request, index) => <li key={`${request.createdAt.toISOString()}-${index}`}>{request.createdAt.toLocaleDateString()} · {request.status} · Trader ID: {request.traderId}{request.rejectionReason ? ` · ${request.rejectionReason}` : ""}</li>)}</ul></section>
    </main>
  );
}
