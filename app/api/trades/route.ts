import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { parseCSV } from "@/lib/csvParser";

export async function POST(request: NextRequest) {
  try {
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

      if (!assetPair || !direction || amount === undefined) {
        return NextResponse.json(
          { error: "Asset, direction, and amount are required" },
          { status: 400 }
        );
      }

      const numAmount = parseFloat(amount) || 0;
      const numPayout = income !== undefined ? parseFloat(income) : (parseFloat(payout) || 0);
      const openDate = openTime ? new Date(openTime) : new Date();
      const closeDate = closeTime ? new Date(closeTime) : new Date(openDate.getTime() + (duration || 60) * 1000);
      const tradeDuration = duration || Math.round((closeDate.getTime() - openDate.getTime()) / 1000);
      const tradeResult = result || (numPayout > numAmount ? "WIN" : numPayout === numAmount ? "TIE" : "LOSS");

      const created = await prisma.trade.create({
        data: {
          assetPair: assetPair.trim(),
          direction: direction.trim(),
          entryPrice: parseFloat(entryPrice) || 0,
          exitPrice: parseFloat(exitPrice) || 0,
          amount: numAmount,
          income: numPayout,
          profitRate: parseFloat(profitRate) || (numAmount > 0 && numPayout > numAmount ? Math.round(((numPayout - numAmount) / numAmount) * 100) : 80),
          openTime: openDate,
          closeTime: closeDate,
          duration: tradeDuration,
          result: tradeResult,
          quotexId: `manual_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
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

    const text = await file.text();
    const trades = await parseCSV(text);

    if (!trades.length) {
      return NextResponse.json(
        { error: "No valid trades found in the CSV file" },
        { status: 400 }
      );
    }

    // Save trades to database, skipping duplicates
    const createdTrades = [];
    for (const trade of trades) {
      try {
        const created = await prisma.trade.create({
          data: {
            assetPair: trade.assetPair,
            direction: trade.direction,
            entryPrice: trade.entryPrice,
            exitPrice: trade.exitPrice,
            amount: trade.amount,
            income: trade.income,
            profitRate: trade.profitRate,
            openTime: trade.openTime,
            closeTime: trade.closeTime,
            duration: trade.duration,
            result: trade.result,
            quotexId: trade.quotexId,
          },
        });
        createdTrades.push(created);
      } catch (error: any) {
        // Skip unique constraint duplicates (quotexId)
        if (error.code !== "P2002") {
          console.error("Database error while inserting trade:", error);
        }
      }
    }

    return NextResponse.json(
      {
        message: `Successfully uploaded ${createdTrades.length} trades (${trades.length - createdTrades.length} existing skipped)`,
        trades: createdTrades,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload trades" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const trades = await prisma.trade.findMany({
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
    console.error("Fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch trades" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const all = searchParams.get("all");

    // Clear all trades
    if (all === "true") {
      const deleted = await prisma.trade.deleteMany({});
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

    await prisma.trade.delete({
      where: { id },
    });

    return NextResponse.json(
      { message: "Trade deleted successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Delete error:", error);
    return NextResponse.json(
      { error: "Failed to delete trade" },
      { status: 500 }
    );
  }
}
