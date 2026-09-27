import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireApprovedUser } from "@/lib/auth";
import { authErrorResponse } from "@/lib/api-auth";
import { parseDate, parseFiniteNumber, requiredText } from "@/lib/content-validation";

export async function GET() {
  try {
    const user = await requireApprovedUser();
    const payments = await prisma.payment.findMany({
      where: { userId: user.id },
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
    const authResponse = authErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    console.error("Fetch payments error:", error);
    return NextResponse.json(
      { error: "Failed to fetch payments" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireApprovedUser();
    const body = await request.json();
    const { transactionId, type, amount, paymentSystem, status, date } = body;

    if (amount === undefined || type === undefined) {
      return NextResponse.json(
        { error: "Amount and type are required" },
        { status: 400 }
      );
    }

    const paymentType = type === "Withdrawal" || type === "Deposit" ? type : null;
    const paymentStatus = typeof status === "string" ? requiredText(status, "payment status", 64) : "Successed";
    if (!paymentType) {
      return NextResponse.json({ error: "Invalid payment type" }, { status: 400 });
    }

    const created = await prisma.payment.create({
      data: {
        transactionId: transactionId === undefined ? `tx_${Date.now()}` : requiredText(transactionId, "transaction ID", 200),
        type: paymentType,
        amount: parseFiniteNumber(amount, "amount", { min: 0.000001, max: 1_000_000_000 }),
        paymentSystem: paymentSystem === undefined ? "Binance Pay" : requiredText(paymentSystem, "payment system", 100),
        status: paymentStatus,
        date: parseDate(date, "payment date"),
        userId: user.id,
      },
    });

    return NextResponse.json(
      { message: "Payment transaction added successfully", payment: created },
      { status: 201 }
    );
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    if (error instanceof Error && error.message.startsWith("Invalid")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Create payment error:", error);
    return NextResponse.json({ error: "Failed to add payment" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await requireApprovedUser();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const all = searchParams.get("all");

    if (all === "true") {
      const deleted = await prisma.payment.deleteMany({ where: { userId: user.id } });
      return NextResponse.json(
        { message: `All ${deleted.count} payment transactions cleared successfully` },
        { status: 200 }
      );
    }

    if (!id) {
      return NextResponse.json({ error: "Payment ID is required" }, { status: 400 });
    }

    const deleted = await prisma.payment.deleteMany({
      where: { id, userId: user.id },
    });

    if (deleted.count === 0) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }
    return NextResponse.json({ message: "Payment transaction deleted" }, { status: 200 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    console.error("Delete payment error:", error);
    return NextResponse.json({ error: "Failed to delete payment" }, { status: 500 });
  }
}
