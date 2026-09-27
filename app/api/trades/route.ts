import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { parseCSV } from "@/lib/csvParser";
import { CsvValidationError, MAX_CSV_FILE_SIZE } from "@/lib/csvParser";
import { requireApprovedUser } from "@/lib/auth";
import { authErrorResponse } from "@/lib/api-auth";
import { parseDate, parseFiniteNumber, requiredText } from "@/lib/content-validation";

export async function POST(request: NextRequest) {
  try {
    const user = await requireApprovedUser();
    const contentType = request.headers.get("content-type") || "";

    // 1. Handle JSON manual trade insertion
    if (contentType.includes("application/json")) {
      const body = await request.json();
      const {
        assetPair,
        direction,
        entryPrice,
        exitPrice,
        amount,
        income,
        payout,
        profitRate,
        openTime,
        closeTime,
        duration,
        result,
      } = body;

      if (amount === undefined) {
        return NextResponse.json(
          { error: "Asset, direction, and amount are required" },
          { status: 400 }
        );
      }

      const asset = requiredText(assetPair, "asset", 100);
      const tradeDirection = requiredText(direction, "direction", 32);
      const numAmount = parseFiniteNumber(amount, "amount", { min: 0.000001, max: 1_000_000_000 });
      const numPayout = parseFiniteNumber(income !== undefined ? income : payout ?? 0, "payout", { min: 0, max: 1_000_000_000 });
      const openDate = parseDate(openTime, "open time");
      const closeDate = closeTime
        ? parseDate(closeTime, "close time")
        : new Date(openDate.getTime() + (duration ?? 60) * 1000);
      const tradeDuration = duration === undefined
        ? Math.round((closeDate.getTime() - openDate.getTime()) / 1000)
        : parseFiniteNumber(duration, "duration", { min: 0, max: 31_536_000 });
      if (closeDate < openDate || tradeDuration < 0) {
        return NextResponse.json({ error: "Close time must not precede open time" }, { status: 400 });
      }
      const tradeResult = result || (numPayout > numAmount ? "WIN" : numPayout === numAmount ? "TIE" : "LOSS");

      const created = await prisma.trade.create({
        data: {
          assetPair: asset,
          direction: tradeDirection,
          entryPrice: parseFiniteNumber(entryPrice ?? 0, "entry price", { min: 0, max: 1_000_000_000 }),
          exitPrice: parseFiniteNumber(exitPrice ?? 0, "exit price", { min: 0, max: 1_000_000_000 }),
          amount: numAmount,
          income: numPayout,
          profitRate: profitRate === undefined
            ? (numAmount > 0 && numPayout > numAmount ? Math.round(((numPayout - numAmount) / numAmount) * 100) : 80)
            : parseFiniteNumber(profitRate, "profit rate", { min: -100, max: 1000 }),
          openTime: openDate,
          closeTime: closeDate,
          duration: tradeDuration,
          result: requiredText(tradeResult, "result", 32),
          quotexId: `manual_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          userId: user.id,
        },
      });

      return NextResponse.json(
        {
          message: "Trade added successfully",
          trade: created,
        },
        { status: 201 }
      );
    }

    // 2. Handle CSV File upload via FormData
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Invalid file upload" }, { status: 400 });
    }

    if (file.size >= MAX_CSV_FILE_SIZE) {
      return NextResponse.json({ error: "File must be smaller than 500 KB" }, { status: 413 });
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
      return NextResponse.json({ error: "Only CSV files are supported" }, { status: 400 });
    }

    const text = await file.text();
    if (!text.trim() || text.includes("\u0000")) {
      return NextResponse.json({ error: "Invalid CSV file" }, { status: 400 });
    }

    const { trades, rejectedRows } = await parseCSV(text);

    if (!trades.length) {
      return NextResponse.json(
        { error: "No valid trades found in the CSV file" },
        { status: 400 }
      );
    }

    const created = await prisma.trade.createMany({
      data: trades.map((trade) => ({ ...trade, userId: user.id })),
      skipDuplicates: true,
    });

    return NextResponse.json(
      {
        message: `Imported ${created.count} trades, skipped ${trades.length - created.count} duplicates, rejected ${rejectedRows} invalid rows`,
        importedCount: created.count,
        duplicateCount: trades.length - created.count,
        rejectedRows,
      },
      { status: 200 }
    );
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    if (error instanceof CsvValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof Error && error.message.startsWith("Invalid")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload trades" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const user = await requireApprovedUser();
    const trades = await prisma.trade.findMany({
      where: { userId: user.id },
      orderBy: { openTime: "desc" },
    });

    return NextResponse.json(
      trades.map((trade) => {
        const payout = trade.income >= 0 ? trade.income : 0;
        const netProfit = payout - trade.amount;
        return {
          ...trade,
          payout,
          income: netProfit, // net P/L for display
          rawIncome: payout,
          result: netProfit > 0 ? "WIN" : netProfit === 0 ? "TIE" : "LOSS",
        };
      }),
      { status: 200 }
    );
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    console.error("Fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch trades" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await requireApprovedUser();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const all = searchParams.get("all");

    // Clear all trades
    if (all === "true") {
      const deleted = await prisma.trade.deleteMany({ where: { userId: user.id } });
      return NextResponse.json(
        { message: `All ${deleted.count} trades cleared successfully` },
        { status: 200 }
      );
    }

    // Delete single trade
    if (!id) {
      return NextResponse.json(
        { error: "Trade ID is required" },
        { status: 400 }
      );
    }

    const deleted = await prisma.trade.deleteMany({
      where: { id, userId: user.id },
    });

    if (deleted.count === 0) {
      return NextResponse.json({ error: "Trade not found" }, { status: 404 });
    }

    return NextResponse.json(
      { message: "Trade deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) {
      return authResponse;
    }
    console.error("Delete error:", error);
    return NextResponse.json(
      { error: "Failed to delete trade" },
      { status: 500 }
    );
  }
}
