import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const payments = await prisma.payment.findMany({
      orderBy: { date: "desc" },
    });

    const totalDeposits = payments
      .filter((p) => p.type === "Deposit" && p.status === "Successed")
      .reduce((sum, p) => sum + p.amount, 0);

    const totalWithdrawals = payments
      .filter((p) => p.type === "Withdrawal" && p.status === "Successed")
      .reduce((sum, p) => sum + p.amount, 0);

    const netCapital = totalDeposits - totalWithdrawals;

    return NextResponse.json(
      {
        payments,
        summary: {
          totalDeposits,
          totalWithdrawals,
          netCapital,
          count: payments.length,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Fetch payments error:", error);
    return NextResponse.json(
      { error: "Failed to fetch payments" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { transactionId, type, amount, paymentSystem, status, date } = body;

    if (!amount || !type) {
      return NextResponse.json(
        { error: "Amount and type are required" },
        { status: 400 }
      );
    }

    const created = await prisma.payment.create({
      data: {
        transactionId: transactionId?.trim() || `tx_${Date.now()}`,
        type: type === "Withdrawal" ? "Withdrawal" : "Deposit",
        amount: Math.abs(parseFloat(amount) || 0),
        paymentSystem: paymentSystem?.trim() || "Binance Pay",
        status: status?.trim() || "Successed",
        date: date ? new Date(date) : new Date(),
      },
    });

    return NextResponse.json(
      { message: "Payment transaction added successfully", payment: created },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Create payment error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to add payment" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const all = searchParams.get("all");

    if (all === "true") {
      const deleted = await prisma.payment.deleteMany({});
      return NextResponse.json(
        { message: `All ${deleted.count} payment transactions cleared successfully` },
        { status: 200 }
      );
    }

    if (!id) {
      return NextResponse.json({ error: "Payment ID is required" }, { status: 400 });
    }

    await prisma.payment.delete({ where: { id } });
    return NextResponse.json({ message: "Payment transaction deleted" }, { status: 200 });
  } catch (error) {
    console.error("Delete payment error:", error);
    return NextResponse.json({ error: "Failed to delete payment" }, { status: 500 });
  }
}
