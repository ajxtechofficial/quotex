import Papa from "papaparse";

export interface QuotexRow {
  Info: string;
  Profit: string;
  ID: string;
  "Open time": string;
  "Open Price": string;
  "Close Time": string;
  "Close Price": string;
  Type: string;
  Amount: string;
  Income: string;
}

export interface ParsedTrade {
  assetPair: string;
  direction: string;
  entryPrice: number;
  exitPrice: number;
  amount: number;
  income: number; // gross payout from Quotex (e.g. 9.60 or 0)
  profitRate: number;
  openTime: Date;
  closeTime: Date;
  duration: number;
  result: string;
  quotexId: string;
}

export interface ParsedPayment {
  id?: string;
  transactionId: string;
  type: "Deposit" | "Withdrawal";
  amount: number;
  paymentSystem: string;
  status: string;
  date: Date;
}

export const MAX_CSV_FILE_SIZE = 500 * 1024;
export const MAX_CSV_ROWS = 5_000;

export class CsvValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CsvValidationError";
  }
}

export interface CsvParseResult {
  trades: ParsedTrade[];
  rejectedRows: number;
}

const REQUIRED_HEADERS = [
  "Info",
  "Profit",
  "ID",
  "Open time",
  "Open Price",
  "Close Time",
  "Close Price",
  "Type",
  "Amount",
  "Income",
] as const;

function parseFiniteNumber(value: string, field: string): number {
  const normalized = value.trim().replace("%", "");
  if (!normalized) {
    throw new CsvValidationError(`Missing ${field}`);
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    throw new CsvValidationError(`Invalid ${field}`);
  }

  return parsed;
}

export function parseCSV(csvData: string): Promise<CsvParseResult> {
  return new Promise<CsvParseResult>((resolve, reject) => {
    if (!csvData.trim()) {
      reject(new CsvValidationError("CSV file is empty"));
      return;
    }

    Papa.parse<QuotexRow>(csvData.replace(/^\uFEFF/, ""), {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          if (results.errors.length > 0) {
            throw new CsvValidationError("CSV contains malformed rows");
          }

          const headers = results.meta.fields?.map((field) => field.replace(/^\uFEFF/, "")) ?? [];
          if (!REQUIRED_HEADERS.every((header) => headers.includes(header))) {
            throw new CsvValidationError("CSV headers do not match the Quotex export format");
          }

          if (results.data.length > MAX_CSV_ROWS) {
            throw new CsvValidationError(`CSV exceeds the ${MAX_CSV_ROWS.toLocaleString()} row limit`);
          }

          const trades: ParsedTrade[] = [];
          let rejectedRows = 0;

          for (const row of results.data) {
            try {
              const quotexId = row.ID?.trim();
              const assetPair = row.Info?.trim();
              const direction = row.Type?.trim();
              if (!quotexId || !assetPair || !direction) {
                throw new CsvValidationError("Missing required trade fields");
              }

              const openTime = new Date(row["Open time"]);
              const closeTime = new Date(row["Close Time"]);
              if (!Number.isFinite(openTime.getTime()) || !Number.isFinite(closeTime.getTime()) || closeTime < openTime) {
                throw new CsvValidationError("Invalid trade dates");
              }

              const amount = parseFiniteNumber(row.Amount, "amount");
              const income = parseFiniteNumber(row.Income, "income");
              const entryPrice = parseFiniteNumber(row["Open Price"], "entry price");
              const exitPrice = parseFiniteNumber(row["Close Price"], "exit price");
              const profitRate = parseFiniteNumber(row.Profit, "profit rate");
              const duration = Math.round((closeTime.getTime() - openTime.getTime()) / 1000);
              if (duration < 0) {
                throw new CsvValidationError("Invalid trade duration");
              }

              const netProfit = income - amount;
              trades.push({
                assetPair,
                direction,
                entryPrice,
                exitPrice,
                amount,
                income,
                profitRate,
                openTime,
                closeTime,
                duration,
                result: netProfit > 0 ? "WIN" : netProfit === 0 ? "TIE" : "LOSS",
                quotexId,
              });
            } catch (error) {
              if (!(error instanceof CsvValidationError)) {
                throw error;
              }
              rejectedRows++;
            }
          }

          if (!trades.length) {
            throw new CsvValidationError("CSV contains no valid trade records");
          }

          resolve({ trades, rejectedRows });
        } catch (error) {
          reject(error);
        }
      },
      error: (error: Error) => {
        reject(error);
      },
    });
  });
}

export function calculateTradeProfit(trade: Pick<ParsedTrade, "amount" | "income">) {
  return trade.income - trade.amount;
}

export function calculateStats(trades: ParsedTrade[]) {
  const winningTrades = trades.filter((trade) => calculateTradeProfit(trade) > 0);
  const losingTrades = trades.filter((trade) => calculateTradeProfit(trade) < 0);
  const tieTrades = trades.filter((trade) => calculateTradeProfit(trade) === 0);

  const totalInvestment = trades.reduce((sum, trade) => sum + trade.amount, 0);
  const totalPayout = trades.reduce((sum, trade) => sum + trade.income, 0);
  const netProfit = totalPayout - totalInvestment;

  const totalWinningProfit = winningTrades.reduce((sum, trade) => sum + calculateTradeProfit(trade), 0);
  const totalLosingLoss = losingTrades.reduce((sum, trade) => sum + calculateTradeProfit(trade), 0);
  const streaks = calculateStreaks(trades);

  const profitFactor =
    totalLosingLoss !== 0
      ? (totalWinningProfit / Math.abs(totalLosingLoss)).toFixed(2)
      : totalWinningProfit > 0
      ? "100.00"
      : "0.00";

  const winRate = trades.length ? ((winningTrades.length / trades.length) * 100).toFixed(1) : "0.0";
  const lossRate = trades.length ? ((losingTrades.length / trades.length) * 100).toFixed(1) : "0.0";
  const avgTradeProfit = trades.length ? (netProfit / trades.length).toFixed(2) : "0.00";
  const avgWin = winningTrades.length ? (totalWinningProfit / winningTrades.length).toFixed(2) : "0.00";
  const avgLoss = losingTrades.length ? (Math.abs(totalLosingLoss) / losingTrades.length).toFixed(2) : "0.00";

  const ev = trades.length
    ? (
        (winningTrades.length / trades.length) * parseFloat(avgWin) -
        (losingTrades.length / trades.length) * parseFloat(avgLoss)
      ).toFixed(2)
    : "0.00";

  return {
    totalTrades: trades.length,
    winningTrades: winningTrades.length,
    losingTrades: losingTrades.length,
    tieTrades: tieTrades.length,
    winTrades: winningTrades.length,
    lossTrades: losingTrades.length,
    winRate,
    lossRate,
    totalInvestment: totalInvestment.toFixed(2),
    totalPayout: totalPayout.toFixed(2),
    netProfit: netProfit.toFixed(2),
    totalProfit: netProfit.toFixed(2),
    roi: totalInvestment ? ((netProfit / totalInvestment) * 100).toFixed(2) : "0.00",
    averageProfit: avgTradeProfit,
    avgProfit: avgTradeProfit,
    averageWin: avgWin,
    averageLoss: avgLoss,
    expectedValue: ev,
    profitFactor,
    bestTrade: trades.length ? Math.max(...trades.map(calculateTradeProfit)).toFixed(2) : "0.00",
    worstTrade: trades.length ? Math.min(...trades.map(calculateTradeProfit)).toFixed(2) : "0.00",
    averageDuration: trades.length
      ? Math.round(trades.reduce((sum, trade) => sum + trade.duration, 0) / trades.length)
      : 0,
    ...streaks,
  };
}

export function calculateStreaks(trades: ParsedTrade[]) {
  const sorted = [...trades].sort((a, b) => new Date(a.openTime).getTime() - new Date(b.openTime).getTime());

  let current = 0;
  let currentType = "NONE";
  let maxWinStreak = 0;
  let maxLossStreak = 0;
  let run = 0;
  let runType = "NONE";

  for (const trade of sorted) {
    const profit = calculateTradeProfit(trade);
    const type = profit > 0 ? "WIN" : profit < 0 ? "LOSS" : "TIE";
    if (type === "TIE") continue;

    if (type === runType) {
      run++;
    } else {
      run = 1;
      runType = type;
    }

    if (type === "WIN") maxWinStreak = Math.max(maxWinStreak, run);
    if (type === "LOSS") maxLossStreak = Math.max(maxLossStreak, run);
  }

  if (sorted.length && runType !== "NONE") {
    current = run;
    currentType = runType;
  }

  return { currentStreak: current, currentStreakType: currentType, maxWinStreak, maxLossStreak };
}

export function getAssetStats(trades: ParsedTrade[]) {
  const groups: Record<string, ParsedTrade[]> = {};
  trades.forEach((trade) => {
    (groups[trade.assetPair] ??= []).push(trade);
  });

  return Object.entries(groups)
    .map(([asset, group]) => {
      const wins = group.filter((t) => calculateTradeProfit(t) > 0).length;
      const losses = group.filter((t) => calculateTradeProfit(t) < 0).length;
      const profit = group.reduce((sum, t) => sum + calculateTradeProfit(t), 0);
      const volume = group.reduce((sum, t) => sum + t.amount, 0);

      return {
        asset,
        trades: group.length,
        wins,
        losses,
        winRate: group.length ? ((wins / group.length) * 100).toFixed(1) : "0.0",
        profit: profit.toFixed(2),
        volume: volume.toFixed(2),
      };
    })
    .sort((a, b) => parseFloat(b.profit) - parseFloat(a.profit));
}

export function getConfidenceStats(trades: ParsedTrade[]) {
  const ranges = [
    [50, 69],
    [70, 79],
    [80, 89],
    [90, 94],
    [95, 100],
  ];

  return ranges
    .map(([min, max]) => {
      const group = trades.filter((trade) => trade.profitRate >= min && trade.profitRate <= max);
      const wins = group.filter((trade) => calculateTradeProfit(trade) > 0).length;
      return {
        range: `${min}-${max}%`,
        trades: group.length,
        wins,
        losses: group.length - wins,
        winRate: group.length ? ((wins / group.length) * 100).toFixed(1) : "0.0",
        profit: group.reduce((sum, trade) => sum + calculateTradeProfit(trade), 0).toFixed(2),
      };
    })
    .filter((range) => range.trades > 0);
}

export function getHourlyStats(trades: ParsedTrade[]) {
  const groups: Record<string, ParsedTrade[]> = {};
  trades.forEach((trade) => {
    const hour = String(new Date(trade.openTime).getHours()).padStart(2, "0");
    (groups[hour] ??= []).push(trade);
  });

  return Object.entries(groups)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([hour, group]) => {
      const wins = group.filter((trade) => calculateTradeProfit(trade) > 0).length;
      const profit = group.reduce((sum, trade) => sum + calculateTradeProfit(trade), 0);
      return {
        hour: `${hour}:00`,
        trades: group.length,
        wins,
        losses: group.length - wins,
        winRate: group.length ? ((wins / group.length) * 100).toFixed(1) : "0.0",
        profit: profit.toFixed(2),
      };
    });
}

export function getDurationStats(trades: ParsedTrade[]) {
  const categories = [
    { label: "< 30s", min: 0, max: 29 },
    { label: "30s - 1m", min: 30, max: 60 },
    { label: "1m - 3m", min: 61, max: 180 },
    { label: "3m - 5m", min: 181, max: 300 },
    { label: "> 5m", min: 301, max: Infinity },
  ];

  return categories
    .map((cat) => {
      const group = trades.filter((t) => t.duration >= cat.min && t.duration <= cat.max);
      const wins = group.filter((t) => calculateTradeProfit(t) > 0).length;
      const profit = group.reduce((sum, t) => sum + calculateTradeProfit(t), 0);
      return {
        duration: cat.label,
        trades: group.length,
        wins,
        losses: group.length - wins,
        winRate: group.length ? ((wins / group.length) * 100).toFixed(1) : "0.0",
        profit: profit.toFixed(2),
      };
    })
    .filter((c) => c.trades > 0);
}

export function getMarketTypeStats(trades: ParsedTrade[]) {
  const otcTrades = trades.filter((t) => t.assetPair.toUpperCase().includes("OTC"));
  const standardTrades = trades.filter((t) => !t.assetPair.toUpperCase().includes("OTC"));

  const calc = (type: string, list: ParsedTrade[]) => {
    const wins = list.filter((t) => calculateTradeProfit(t) > 0).length;
    const profit = list.reduce((sum, t) => sum + calculateTradeProfit(t), 0);
    return {
      type,
      trades: list.length,
      wins,
      losses: list.length - wins,
      winRate: list.length ? ((wins / list.length) * 100).toFixed(1) : "0.0",
      profit: profit.toFixed(2),
    };
  };

  return [calc("OTC Market", otcTrades), calc("Standard Market", standardTrades)];
}

export function getDailyStats(trades: ParsedTrade[]) {
  const groups: Record<string, ParsedTrade[]> = {};
  trades.forEach((trade) => {
    const date = new Date(trade.openTime).toISOString().split("T")[0];
    (groups[date] ??= []).push(trade);
  });

  return Object.entries(groups)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, group]) => {
      const wins = group.filter((trade) => calculateTradeProfit(trade) > 0).length;
      const profit = group.reduce((sum, trade) => sum + calculateTradeProfit(trade), 0);
      return {
        date,
        trades: group.length,
        wins,
        losses: group.length - wins,
        profit: profit.toFixed(2),
        status: profit > 0 ? "PROFITABLE" : profit === 0 ? "BREAKEVEN" : "LOSS",
        winRate: group.length ? ((wins / group.length) * 100).toFixed(1) : "0.0",
      };
    });
}

/**
 * Calculates daily account balance progression curve for analytics.
 * Accurately integrates actual payment transactions (Deposits & Withdrawals) + Trades Net P/L.
 */
export function getBalanceTimeline(
  trades: ParsedTrade[],
  payments: ParsedPayment[] = [],
  fallbackStartingBalance = 1000,
  timeframe = "30d"
) {
  const hasRecordedPayments = payments.length > 0;
  const effectiveStartingBalance = hasRecordedPayments ? fallbackStartingBalance : 0;

  // Collect all unique dates across trades and payments
  const allDatesSet = new Set<string>();

  trades.forEach((t) => {
    allDatesSet.add(new Date(t.openTime).toISOString().split("T")[0]);
  });

  payments.forEach((p) => {
    allDatesSet.add(new Date(p.date).toISOString().split("T")[0]);
  });

  const allDates = Array.from(allDatesSet).sort();

  if (!allDates.length) {
    const startBal = payments.length
      ? payments.reduce((sum, p) => sum + (p.type === "Deposit" ? p.amount : -p.amount), 0)
      : effectiveStartingBalance;

    return {
      timeline: [],
      summary: {
        totalDeposited: startBal,
        totalWithdrawn: 0,
        currentBalance: startBal,
        netProfit: 0,
        netGrowthPercent: 0,
        peakBalance: startBal,
        maxDrawdown: 0,
        drawdownPercent: 0,
      },
    };
  }

  // Pre-group trades and payments by date
  const tradeMap = new Map<string, ParsedTrade[]>();
  trades.forEach((t) => {
    const d = new Date(t.openTime).toISOString().split("T")[0];
    const list = tradeMap.get(d) || [];
    list.push(t);
    tradeMap.set(d, list);
  });

  const paymentMap = new Map<string, ParsedPayment[]>();
  payments.forEach((p) => {
    const d = new Date(p.date).toISOString().split("T")[0];
    const list = paymentMap.get(d) || [];
    list.push(p);
    paymentMap.set(d, list);
  });

  // Calculate chronological cumulative balance starting from 0 (if payments exist) or fallbackStartingBalance
  let runningBalance = hasRecordedPayments ? 0 : effectiveStartingBalance;
  let peakBalance = runningBalance;
  let maxDrawdown = 0;
  let totalDeposited = 0;
  let totalWithdrawn = 0;
  let totalTradesProfit = 0;

  const fullTimeline: Array<{
    date: string;
    formattedDate: string;
    dayStartBalance: number;
    dailyProfit: number;
    dailyDeposits: number;
    dailyWithdrawals: number;
    balance: number;
    trades: number;
    wins: number;
    losses: number;
    winRate: number;
    peak: number;
    drawdown: number;
  }> = [];

  allDates.forEach((dateStr) => {
    const dayTrades = tradeMap.get(dateStr) || [];
    const dayPayments = paymentMap.get(dateStr) || [];

    const dayTradingProfit = dayTrades.reduce((sum, t) => sum + calculateTradeProfit(t), 0);
    const dayDeposits = dayPayments
      .filter((p) => p.type === "Deposit" && p.status === "Successed")
      .reduce((sum, p) => sum + p.amount, 0);
    const dayWithdrawals = dayPayments
      .filter((p) => p.type === "Withdrawal" && p.status === "Successed")
      .reduce((sum, p) => sum + p.amount, 0);

    totalDeposited += dayDeposits;
    totalWithdrawn += dayWithdrawals;
    totalTradesProfit += dayTradingProfit;

    const dayStart = runningBalance;
    runningBalance += dayDeposits - dayWithdrawals + dayTradingProfit;
    peakBalance = Math.max(peakBalance, runningBalance);
    const currentDrawdown = peakBalance - runningBalance;
    maxDrawdown = Math.max(maxDrawdown, currentDrawdown);

    const wins = dayTrades.filter((t) => calculateTradeProfit(t) > 0).length;
    const losses = dayTrades.filter((t) => calculateTradeProfit(t) < 0).length;
    const winRate = dayTrades.length ? (wins / dayTrades.length) * 100 : 0;

    const dateObj = new Date(dateStr + "T00:00:00Z");
    const formattedDate = dateObj.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });

    fullTimeline.push({
      date: dateStr,
      formattedDate,
      dayStartBalance: parseFloat(dayStart.toFixed(2)),
      dailyProfit: parseFloat(dayTradingProfit.toFixed(2)),
      dailyDeposits: parseFloat(dayDeposits.toFixed(2)),
      dailyWithdrawals: parseFloat(dayWithdrawals.toFixed(2)),
      balance: parseFloat(runningBalance.toFixed(2)),
      trades: dayTrades.length,
      wins,
      losses,
      winRate: parseFloat(winRate.toFixed(1)),
      peak: parseFloat(peakBalance.toFixed(2)),
      drawdown: parseFloat(currentDrawdown.toFixed(2)),
    });
  });

  // Filter timeframe for the chart display (7d, 30d, 90d, all)
  let displayTimeline = fullTimeline;
  if (timeframe === "7d") {
    displayTimeline = fullTimeline.slice(-7);
  } else if (timeframe === "30d") {
    displayTimeline = fullTimeline.slice(-30);
  } else if (timeframe === "90d") {
    displayTimeline = fullTimeline.slice(-90);
  }

  const initialCapital = hasRecordedPayments ? totalDeposited - totalWithdrawn : effectiveStartingBalance;
  const netGrowthPercent = initialCapital > 0 ? (totalTradesProfit / initialCapital) * 100 : 0;
  const drawdownPercent = peakBalance > 0 ? (maxDrawdown / peakBalance) * 100 : 0;

  return {
    timeline: displayTimeline,
    summary: {
      totalDeposited: parseFloat(totalDeposited.toFixed(2)),
      totalWithdrawn: parseFloat(totalWithdrawn.toFixed(2)),
      netCapitalFunded: parseFloat(initialCapital.toFixed(2)),
      currentBalance: parseFloat(runningBalance.toFixed(2)),
      netProfit: parseFloat(totalTradesProfit.toFixed(2)),
      netGrowthPercent: parseFloat(netGrowthPercent.toFixed(2)),
      peakBalance: parseFloat(peakBalance.toFixed(2)),
      maxDrawdown: parseFloat(maxDrawdown.toFixed(2)),
      drawdownPercent: parseFloat(drawdownPercent.toFixed(2)),
    },
  };
}

export function calculateDrawdown(trades: ParsedTrade[], startingBalance = 1000) {
  let equity = startingBalance;
  let peak = startingBalance;
  let maxDrawdown = 0;

  const sorted = [...trades].sort((a, b) => new Date(a.openTime).getTime() - new Date(b.openTime).getTime());

  sorted.forEach((trade) => {
    equity += calculateTradeProfit(trade);
    peak = Math.max(peak, equity);
    maxDrawdown = Math.max(maxDrawdown, peak - equity);
  });

  return {
    endingBalance: equity.toFixed(2),
    maxDrawdown: maxDrawdown.toFixed(2),
    drawdownPercent: peak ? ((maxDrawdown / peak) * 100).toFixed(2) : "0.00",
  };
}

export function getTradingInsights(trades: ParsedTrade[]) {
  if (!trades.length) return [];

  const insights: Array<{
    type: "positive" | "warning" | "tip" | "danger";
    title: string;
    message: string;
  }> = [];

  const stats = calculateStats(trades);
  const assetStats = getAssetStats(trades);
  const hourlyStats = getHourlyStats(trades);
  const marketStats = getMarketTypeStats(trades);

  // 1. Win Rate Evaluation
  const winRateNum = parseFloat(stats.winRate);
  if (winRateNum >= 60) {
    insights.push({
      type: "positive",
      title: "Strong Win Rate Edge",
      message: `Your overall win rate is ${stats.winRate}%. With consistent stake sizing, your trading model possesses a statistically positive mathematical expectancy (+$${stats.expectedValue}/trade).`,
    });
  } else if (winRateNum < 50) {
    insights.push({
      type: "warning",
      title: "Sub-50% Win Rate Warning",
      message: `Your win rate is currently ${stats.winRate}%. In binary/digital trading with Quotex payouts (typically 75-95%), a minimum 55% win rate is needed to break even. Focus on high-confluence setups.`,
    });
  }

  // 2. Best Asset vs Worst Asset
  if (assetStats.length > 1) {
    const bestAsset = assetStats[0];
    const worstAsset = assetStats[assetStats.length - 1];

    if (parseFloat(bestAsset.profit) > 0) {
      insights.push({
        type: "positive",
        title: `Star Asset: ${bestAsset.asset}`,
        message: `${bestAsset.asset} is your most profitable asset generating +$${bestAsset.profit} across ${bestAsset.trades} trades (${bestAsset.winRate}% win rate).`,
      });
    }

    if (parseFloat(worstAsset.profit) < 0) {
      insights.push({
        type: "danger",
        title: `Capital Leak: ${worstAsset.asset}`,
        message: `${worstAsset.asset} is currently draining your capital with a net loss of -$${Math.abs(
          parseFloat(worstAsset.profit)
        ).toFixed(2)} across ${worstAsset.trades} trades (${worstAsset.winRate}% win rate). Consider eliminating or backtesting this pair.`,
      });
    }
  }

  // 3. Best Trading Time
  if (hourlyStats.length > 0) {
    const profitableHours = hourlyStats.filter((h) => parseFloat(h.profit) > 0);
    if (profitableHours.length > 0) {
      const bestHour = [...profitableHours].sort((a, b) => parseFloat(b.profit) - parseFloat(a.profit))[0];
      insights.push({
        type: "tip",
        title: `Optimal Session: ${bestHour.hour} UTC`,
        message: `Your highest performance window is around ${bestHour.hour} UTC with a ${bestHour.winRate}% win rate and +$${bestHour.profit} net P/L.`,
      });
    }
  }

  // 4. OTC vs Standard Markets
  const otc = marketStats.find((m) => m.type.includes("OTC"));
  const standard = marketStats.find((m) => m.type.includes("Standard"));
  if (otc && standard && otc.trades > 5 && standard.trades > 5) {
    const otcWR = parseFloat(otc.winRate);
    const stdWR = parseFloat(standard.winRate);
    if (Math.abs(otcWR - stdWR) >= 8) {
      const better = otcWR > stdWR ? "OTC Market" : "Standard Market";
      const betterWR = otcWR > stdWR ? otcWR : stdWR;
      insights.push({
        type: "tip",
        title: `Market Preference: ${better}`,
        message: `You perform significantly better on ${better} (${betterWR}% win rate) compared to ${
          otcWR > stdWR ? "Standard Market" : "OTC Market"
        } (${otcWR > stdWR ? stdWR : otcWR}% win rate).`,
      });
    }
  }

  // 5. Overtrading / Streak Detection
  if (stats.maxLossStreak >= 4) {
    insights.push({
      type: "warning",
      title: `Max Loss Streak: ${stats.maxLossStreak} Consecutive Losses`,
      message: `You experienced a string of ${stats.maxLossStreak} losses in a row. Implement a hard rule: stop trading for the day after 3 consecutive losses to avoid tilt and revenge trading.`,
    });
  }

  return insights;
}
