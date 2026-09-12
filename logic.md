# Quotex Journal & Analytics Engine — Comprehensive Logic & Formula Documentation

This document outlines every mathematical formula, statistical model, data parsing rule, business logic calculation, and analytical workflow implemented across the **Quotex Journal (MyTabs)** application.

---

## Table of Contents

1. [System Architecture & Data Models](#1-system-architecture--data-models)
2. [Data Ingestion & CSV Parsing Logic](#2-data-ingestion--csv-parsing-logic)
3. [Individual Trade Calculations](#3-individual-trade-calculations)
4. [Core Performance & Statistical Metrics](#4-core-performance--statistical-metrics)
5. [Streak & Behavioral Run Calculations](#5-streak--behavioral-run-calculations)
6. [Account Balance, Capital & Equity Curve Engine](#6-account-balance-capital--equity-curve-engine)
7. [Drawdown & Risk Management Formulas](#7-drawdown--risk-management-formulas)
8. [Sub-Categorization & Grouping Analytics](#8-sub-categorization--grouping-analytics)
   - [8.1 Asset Pair Breakdown](#81-asset-pair-breakdown)
   - [8.2 Hourly / Session Performance](#82-hourly--session-performance)
   - [8.3 Trade Duration (Expiry) Buckets](#83-trade-duration-expiry-buckets)
   - [8.4 Market Type Segmentation (OTC vs Standard)](#84-market-type-segmentation-otc-vs-standard)
   - [8.5 Confidence / Profit Rate Ranges](#85-confidence--profit-rate-ranges)
   - [8.6 Daily Ledger Breakdown](#86-daily-ledger-breakdown)
9. [AI Trading Insights & Behavioral Diagnostics Engine](#9-ai-trading-insights--behavioral-diagnostics-engine)
10. [Monthly Calendar & Heatmap Engine](#10-monthly-calendar--heatmap-engine)
11. [Journal Ledger Search, Filter, Sort & Pagination](#11-journal-ledger-search-filter-sort--pagination)
12. [Payments & Cash Flow Ledger Logic](#12-payments--cash-flow-ledger-logic)
13. [Settings & Local Storage State Management](#13-settings--local-storage-state-management)

---

## 1. System Architecture & Data Models

The system is powered by **Next.js (App Router)**, **SQLite** database managed via **Prisma ORM**, and client-side reactive components.

### 1.1 `Trade` Data Model (`schema.prisma`)

| Field | Type | Description | Source / Rule |
| :--- | :--- | :--- | :--- |
| `id` | `String` | Unique internal CUID identifier | Primary Key (`@id @default(cuid())`) |
| `assetPair` | `String` | Asset traded (e.g., `"EUR/USD (OTC)"`, `"GBP/JPY"`) | `row.Info` or manual input |
| `direction` | `String` | Direction of trade: `"Up"` (Call) or `"Down"` (Put) | `row.Type` or manual input |
| `entryPrice` | `Float` | Strike price upon opening trade | `parseFloat(row["Open Price"])` |
| `exitPrice` | `Float` | Settlement price upon closing trade | `parseFloat(row["Close Price"])` |
| `amount` | `Float` | Initial stake risked on the position (\$) | `parseFloat(row.Amount)` |
| `income` | `Float` | **Gross payout** returned from Quotex (\$) | `parseFloat(row.Income)` |
| `profitRate` | `Float` | Payout percentage offered by broker (e.g. `85` for 85%) | `parseFloat(row.Profit.replace("%", ""))` |
| `openTime` | `DateTime` | Timestamp of position entry | `new Date(row["Open time"])` |
| `closeTime` | `DateTime` | Timestamp of position expiry | `new Date(row["Close Time"])` |
| `duration` | `Int` | Trade duration in seconds | `Math.round((closeTime - openTime) / 1000)` |
| `result` | `String` | Outcome status: `"WIN"`, `"LOSS"`, or `"TIE"` | Derived from `income - amount` |
| `quotexId` | `String` | Quotex unique ticket ID | `@unique` constraint (prevents duplicate imports) |

### 1.2 `Payment` Data Model (`schema.prisma`)

| Field | Type | Description | Source / Rule |
| :--- | :--- | :--- | :--- |
| `id` | `String` | Unique internal CUID identifier | Primary Key |
| `transactionId`| `String` | Quotex transaction ID (e.g. `"128356035"`) | `@unique` constraint |
| `type` | `String` | Transaction type: `"Deposit"` or `"Withdrawal"` | Form input / API payload |
| `amount` | `Float` | Absolute value of transaction in USD | Form input / API payload |
| `paymentSystem`| `String` | Payment method (e.g. `"Binance Pay"`, `"Crypto"`) | Form input / API payload |
| `status` | `String` | Transaction status (`"Successed"`) | Default: `"Successed"` |
| `date` | `DateTime` | Timestamp when payment occurred | Form input / API payload |

---

## 2. Data Ingestion & CSV Parsing Logic

The CSV parser (`lib/csvParser.ts`) processes files exported directly from the Quotex Trade History panel.

### 2.1 Quotex Raw CSV Header Mapping

```text
Info,Profit,ID,Open time,Open Price,Close Time,Close Price,Type,Amount,Income
```

### 2.2 Extraction & Sanitization Pipeline

1. **Filtering Empty Rows**:
   $$\text{isValidRow} = \text{Boolean}(\text{row.ID} \land \text{row.Info})$$
2. **Duration Calculation**:
   $$\text{duration (seconds)} = \operatorname{round}\left(\frac{\text{closeTime.getTime}() - \text{openTime.getTime}()}{1000}\right)$$
   $$\text{duration} = \max(0, \text{duration})$$
3. **Stake & Income Extraction**:
   $$\text{amount} = \operatorname{parseFloat}(\text{row.Amount}) \parallel 0$$
   $$\text{payout} = \operatorname{parseFloat}(\text{row.Income}) \parallel 0$$
4. **Profit Rate Formatting**:
   $$\text{profitRate} = \operatorname{parseFloat}\left(\text{row.Profit}.\operatorname{replace}("\%", "") \parallel "0"\right)$$
5. **Deduplication on Insert**:
   - On CSV upload, each trade is inserted within a `try/catch` block.
   - Prisma error code `P2002` (Unique constraint failed on `quotexId`) is caught and skipped silently, guaranteeing zero duplicate entries.

---

## 3. Individual Trade Calculations

### 3.1 Gross Payout vs. Net Profit

Quotex reports the **Gross Payout** under the `Income` column.
- If a trader stakes $\$10.00$ at an $85\%$ payout rate and wins, Quotex records `Income = 18.50`.
- If the trader loses, Quotex records `Income = 0.00`.
- If the trade ties (refunded), Quotex records `Income = 10.00`.

$$\text{Net Profit} = \text{Gross Payout (Income)} - \text{Stake (Amount)}$$

### 3.2 Outcome Determination Formula

$$\text{Result} = \begin{cases} 
\text{"WIN"}, & \text{if } \text{Net Profit} > 0 \\
\text{"TIE"}, & \text{if } \text{Net Profit} = 0 \\
\text{"LOSS"}, & \text{if } \text{Net Profit} < 0 
\end{cases}$$

### 3.3 Manual Trade Payout Derivation (`ManualTradeModal.tsx`)

When entering a trade manually by selecting outcome, stake, and broker profit rate:

$$\text{Calculated Payout} = \begin{cases} 
\text{amount} + \left(\text{amount} \times \frac{\text{profitRate}}{100}\right), & \text{if Result} = \text{"WIN"} \\
\text{amount}, & \text{if Result} = \text{"TIE"} \\
0, & \text{if Result} = \text{"LOSS"}
\end{cases}$$

$$\text{Net P/L} = \text{Calculated Payout} - \text{amount}$$

---

## 4. Core Performance & Statistical Metrics

Implemented in `calculateStats(trades: ParsedTrade[])`:

### 4.1 Trade Counts

- **Total Trades**:
  $$N_{\text{total}} = |\text{Trades}|$$
- **Winning Trades**:
  $$N_{\text{win}} = |\{ t \in \text{Trades} \mid \text{NetProfit}(t) > 0 \}|$$
- **Losing Trades**:
  $$N_{\text{loss}} = |\{ t \in \text{Trades} \mid \text{NetProfit}(t) < 0 \}|$$
- **Tie Trades**:
  $$N_{\text{tie}} = |\{ t \in \text{Trades} \mid \text{NetProfit}(t) = 0 \}|$$

### 4.2 Win Rate & Loss Rate

$$\text{Win Rate (\%)} = \left( \frac{N_{\text{win}}}{N_{\text{total}}} \right) \times 100$$

$$\text{Loss Rate (\%)} = \left( \frac{N_{\text{loss}}}{N_{\text{total}}} \right) \times 100$$

*(Formatted to 1 decimal place; defaults to `"0.0"` if $N_{\text{total}} = 0$)*

### 4.3 Capital Turnover & Total Net P/L

- **Total Investment (Turnover / Volume)**:
  $$V = \sum_{i=1}^{N_{\text{total}}} \text{amount}_i$$
- **Total Gross Payout**:
  $$P_{\text{gross}} = \sum_{i=1}^{N_{\text{total}}} \text{income}_i$$
- **Net Trading Profit**:
  $$\text{Net Profit} = P_{\text{gross}} - V = \sum_{i=1}^{N_{\text{total}}} \text{NetProfit}(t_i)$$
- **Return on Investment (ROI %)**:
  $$\text{ROI (\%)} = \left( \frac{\text{Net Profit}}{V} \right) \times 100$$

### 4.4 Averages & Statistical Records

- **Average Trade Profit**:
  $$\overline{P} = \frac{\text{Net Profit}}{N_{\text{total}}}$$
- **Average Win**:
  $$\overline{W} = \frac{\sum_{t \in \text{Wins}} \text{NetProfit}(t)}{N_{\text{win}}}$$
- **Average Loss**:
  $$\overline{L} = \frac{\sum_{t \in \text{Losses}} |\text{NetProfit}(t)|}{N_{\text{loss}}}$$
- **Largest Single Win (Best Trade)**:
  $$P_{\text{best}} = \max_{t \in \text{Trades}} (\text{NetProfit}(t))$$
- **Largest Single Loss (Worst Trade)**:
  $$P_{\text{worst}} = \min_{t \in \text{Trades}} (\text{NetProfit}(t))$$
- **Average Trade Duration**:
  $$\overline{D} = \operatorname{round}\left(\frac{\sum_{i=1}^{N_{\text{total}}} \text{duration}_i}{N_{\text{total}}}\right) \text{ seconds}$$

### 4.5 Profit Factor

The ratio of gross profit generated from winning positions to gross losses from losing positions:

$$\text{Profit Factor} = \begin{cases}
\frac{\sum_{t \in \text{Wins}} \text{NetProfit}(t)}{\left| \sum_{t \in \text{Losses}} \text{NetProfit}(t) \right|}, & \text{if Total Losses} \ne 0 \\
100.00, & \text{if Total Losses} = 0 \text{ and Total Wins} > 0 \\
0.00, & \text{otherwise}
\end{cases}$$

### 4.6 Mathematical Expectancy (EV per Trade)

The statistical dollar expectation of return per trade entry:

$$\text{EV} = \left(\frac{N_{\text{win}}}{N_{\text{total}}} \times \overline{W}\right) - \left(\frac{N_{\text{loss}}}{N_{\text{total}}} \times \overline{L}\right)$$

---

## 5. Streak & Behavioral Run Calculations

Implemented in `calculateStreaks(trades: ParsedTrade[])`:

### 5.1 Algorithm Steps

1. Chronologically sort all trades ascending by `openTime`:
   $$t_1, t_2, \dots, t_n \quad \text{where } \text{openTime}(t_i) \le \text{openTime}(t_{i+1})$$
2. Iterate through trades, skipping any where $\text{Result}(t_i) = \text{"TIE"}$.
3. Maintain current consecutive counter `run` and `runType` (`"WIN"` or `"LOSS"`):
   - If current trade outcome matches `runType`, increment `run = run + 1`.
   - If outcome differs, reset `run = 1` and update `runType = outcome`.
4. Continuously record historical maximums:
   $$\text{MaxWinStreak} = \max(\text{MaxWinStreak}, \text{run}_{\text{WIN}})$$
   $$\text{MaxLossStreak} = \max(\text{MaxLossStreak}, \text{run}_{\text{LOSS}})$$
5. The final state at $t_n$ defines `currentStreak` and `currentStreakType`.

---

## 6. Account Balance, Capital & Equity Curve Engine

Implemented in `getBalanceTimeline(trades, payments, fallbackStartingBalance, timeframe)`:

### 6.1 Multi-Ledger Date Unification

The timeline merges two independent sources of financial events into a unified chronological sequence:
$$\mathcal{D} = \operatorname{sort}\left( \{ \text{date}(t) \mid t \in \text{Trades} \} \cup \{ \text{date}(p) \mid p \in \text{Payments} \} \right)$$

### 6.2 Daily Aggregation Functions

For each date $d \in \mathcal{D}$:
- **Daily Trading Profit**:
  $$\Delta P_d = \sum_{t \in \text{Trades}_d} \text{NetProfit}(t)$$
- **Daily Deposits**:
  $$\Delta D_d = \sum_{p \in \text{Deposits}_d, \text{status}=\text{"Successed"}} \text{amount}(p)$$
- **Daily Withdrawals**:
  $$\Delta W_d = \sum_{p \in \text{Withdrawals}_d, \text{status}=\text{"Successed"}} \text{amount}(p)$$

### 6.3 Cumulative Balance Formula

$$\text{Balance}_0 = \begin{cases} 
0.00, & \text{if recorded payments exist} \\
\text{fallbackStartingBalance}, & \text{if no payments recorded}
\end{cases}$$

$$\text{Balance}_d = \text{Balance}_{d-1} + \Delta D_d - \Delta W_d + \Delta P_d$$

### 6.4 Equity High-Water Mark (Peak) Tracking

$$\text{Peak}_d = \max(\text{Peak}_{d-1}, \text{Balance}_d)$$

### 6.5 Net Capital Funded & Net Growth %

- **Net Capital Funded**:
  $$\text{Net Capital Funded} = \begin{cases}
  \sum \text{Deposits} - \sum \text{Withdrawals}, & \text{if payments exist} \\
  \text{fallbackStartingBalance}, & \text{otherwise}
  \end{cases}$$

- **Net Growth Percentage**:
  $$\text{Net Growth (\%)} = \left( \frac{\sum \text{DailyTradingProfits}}{\text{Net Capital Funded}} \right) \times 100$$

### 6.6 Timeframe Slicing

For chart displays, the timeline array is sliced dynamically:
- `7d`: $\text{Timeline}[-7:]$
- `30d`: $\text{Timeline}[-30:]$
- `90d`: $\text{Timeline}[-90:]$
- `all`: $\text{Timeline}[:]$

---

## 7. Drawdown & Risk Management Formulas

Implemented in `calculateDrawdown(trades, startingBalance)` and `getBalanceTimeline`:

### 7.1 Dollar Drawdown

$$\text{Current Drawdown}_d = \text{Peak}_d - \text{Balance}_d$$

$$\text{Max Drawdown} = \max_{d \in \mathcal{D}} (\text{Current Drawdown}_d)$$

### 7.2 Percentage Drawdown from Peak

$$\text{Drawdown (\%)} = \left( \frac{\text{Max Drawdown}}{\text{Peak Balance}} \right) \times 100$$

---

## 8. Sub-Categorization & Grouping Analytics

### 8.1 Asset Pair Breakdown (`getAssetStats`)
- Trades are partitioned by `trade.assetPair`.
- For each group $G_a$:
  - $\text{Win Rate} = \left(\frac{N_{\text{win}}}{N_a}\right) \times 100$
  - $\text{Net Profit} = \sum_{t \in G_a} \text{NetProfit}(t)$
  - $\text{Volume} = \sum_{t \in G_a} \text{amount}(t)$
- Sorted descending by Net Profit: $\text{group}_i.\text{profit} \ge \text{group}_{i+1}.\text{profit}$.

### 8.2 Hourly / Session Performance (`getHourlyStats`)
- Trades are partitioned by hour in UTC:
  $$\text{hour} = \operatorname{padStart}\left(\text{openTime.getUTCHours}(), 2, "0"\right)$$
- Computes trades count, wins, win rate %, and net profit per hour slot (`00:00` through `23:00`).

### 8.3 Trade Duration (Expiry) Buckets (`getDurationStats`)
Categorized into 5 standardized intervals based on `trade.duration` in seconds:

| Bucket Label | Lower Bound (s) | Upper Bound (s) |
| :--- | :--- | :--- |
| `< 30s` | $0$ | $29$ |
| `30s - 1m` | $30$ | $60$ |
| `1m - 3m` | $61$ | $180$ |
| `3m - 5m` | $181$ | $300$ |
| `> 5m` | $301$ | $\infty$ |

For each bucket: calculates trades, wins, win rate %, and cumulative net profit.

### 8.4 Market Type Segmentation (`getMarketTypeStats`)
- **OTC Market**:
  $$t \in \text{OTC} \iff \text{"OTC"} \in \text{toUpperCase}(t.\text{assetPair})$$
- **Standard Live Market**:
  $$t \in \text{Standard} \iff \text{"OTC"} \notin \text{toUpperCase}(t.\text{assetPair})$$
- Compares win rates and net profitability between broker-synthesized OTC weekend assets and live market FX pairs.

### 8.5 Confidence / Profit Rate Ranges (`getConfidenceStats`)
Trades grouped by Quotex payout percentage:
- `50-69%`, `70-79%`, `80-89%`, `90-94%`, `95-100%`

### 8.6 Daily Ledger Breakdown (`getDailyStats`)
- Grouped by ISO date string (`YYYY-MM-DD`).
- **Status Classification**:
  $$\text{Status} = \begin{cases} 
  \text{"PROFITABLE"}, & \text{if Daily Net Profit} > 0 \\
  \text{"BREAKEVEN"}, & \text{if Daily Net Profit} = 0 \\
  \text{"LOSS"}, & \text{if Daily Net Profit} < 0 
  \end{cases}$$

---

## 9. AI Trading Insights & Behavioral Diagnostics Engine

Implemented in `getTradingInsights(trades: ParsedTrade[])`. Evaluates heuristic rules to generate actionable feedback:

```mermaid
flowchart TD
    A[Trade Dataset] --> B[Calculate Metrics & Streaks]
    B --> C{Win Rate >= 60%?}
    C -- Yes --> D[Positive: Strong Edge +$EV]
    C -- No --> E{Win Rate < 50%?}
    E -- Yes --> F[Warning: Sub-50% Breakeven Alert]
    E -- No --> G[Normal Edge Range]
    
    B --> H[Analyze Asset Performance]
    H --> I[Star Asset: Highest Profit > 0]
    H --> J[Capital Leak: Worst Asset < 0]
    
    B --> K[Scan Hourly P/L]
    K --> L[Identify Peak Profitable Session UTC]
    
    B --> M[Compare OTC vs Standard]
    M --> N{WR Delta >= 8% and N > 5?}
    N -- Yes --> O[Tip: Market Preference Edge]
    
    B --> P{Max Loss Streak >= 4?}
    P -- Yes --> Q[Danger/Warning: Tilt Guard Rule]
```

### 9.1 Evaluation Logic & Thresholds

1. **Win Rate Edge Diagnostics**:
   - **Condition**: $\text{Win Rate} \ge 60.0\%$
     - **Type**: `positive`
     - **Trigger**: Confirms positive statistical expectancy with current payout structure.
   - **Condition**: $\text{Win Rate} < 50.0\%$
     - **Type**: `warning`
     - **Trigger**: Warns that binary options with $75\text{--}95\%$ payouts mathematically require $\ge 55\%$ win rate to break even.

2. **Asset Capital Leak Detection**:
   - **Star Asset**: Top-ranked asset with profit $> 0$.
   - **Capital Leak**: Lowest-ranked asset with profit $< 0$. Recommends eliminating or backtesting this specific pair.

3. **Optimal Trading Window**:
   - Locates the hour slot with $\max(\text{Net Profit}) > 0$. Identifies high-confluence time windows.

4. **Market Regime Bias (OTC vs Standard)**:
   - **Condition**: $|\text{WinRate}_{\text{OTC}} - \text{WinRate}_{\text{Standard}}| \ge 8.0\%$ with $N_{\text{OTC}} > 5$ and $N_{\text{Standard}} > 5$.
   - Highlights if trader performs markedly better on OTC synthetics or live market feeds.

5. **Revenge Trading & Tilt Protection**:
   - **Condition**: $\text{MaxLossStreak} \ge 4$.
   - Triggers an urgent rule recommendation: enforce a hard daily stop after 3 consecutive losses.

---

## 10. Monthly Calendar & Heatmap Engine

Implemented in `components/TradingCalendar.tsx`:

### 10.1 Calendar Grid Generation Algorithm

1. Determine first day of the target month:
   $$\text{firstDayIndex} = \text{new Date}(\text{year}, \text{month}, 1).\text{getDay}() \quad (0 = \text{Sunday})$$
2. Shift offset for Monday-first formatting:
   $$\text{startOffset} = (\text{firstDayIndex} + 6) \bmod 7$$
3. Calculate total days in target month:
   $$\text{daysInMonth} = \text{new Date}(\text{year}, \text{month} + 1, 0).\text{getDate}()$$
4. Populate `calendarCells`:
   - Append `startOffset` null placeholder cells.
   - For days $1 \dots \text{daysInMonth}$, aggregate matching trades by matching `dateKey = YYYY-MM-DD`.

### 10.2 Monthly Aggregate Metrics

- **Monthly Net P/L**:
  $$\text{MonthProfit} = \sum_{t \in \text{MonthTrades}} \text{NetProfit}(t)$$
- **Monthly Win Rate**:
  $$\text{MonthWinRate} = \left(\frac{N_{\text{win, month}}}{N_{\text{total, month}}}\right) \times 100$$
- **Active Trading Days**:
  $$\text{ActiveDays} = |\{ d \in \text{Month} \mid |\text{Trades}_d| > 0 \}|$$
- **Green vs. Red Days**:
  $$\text{GreenDays} = |\{ d \in \text{Month} \mid \text{NetProfit}_d > 0 \}|$$
  $$\text{RedDays} = |\{ d \in \text{Month} \mid \text{NetProfit}_d < 0 \}|$$
- **Average Daily Volume**:
  $$\overline{T}_{\text{day}} = \frac{N_{\text{total, month}}}{\text{ActiveDays}}$$

---

## 11. Journal Ledger Search, Filter, Sort & Pagination

Implemented in `components/TradingJournal.tsx`:

### 11.1 Filtering & Search

$$\text{Match}(t) = \left( \text{Filter} = \text{"ALL"} \lor t.\text{result} = \text{Filter} \right) \land \left( \text{Query} = \text{""} \lor t.\text{assetPair} \supset \text{Query} \lor t.\text{direction} \supset \text{Query} \right)$$

### 11.2 Sorting Logic

$$\text{Compare}(a, b) = \begin{cases}
\text{openTime}(b) - \text{openTime}(a), & \text{if sortBy} = \text{"newest"} \\
\text{openTime}(a) - \text{openTime}(b), & \text{if sortBy} = \text{"oldest"} \\
\text{income}(b) - \text{income}(a), & \text{if sortBy} = \text{"profit\_high"} \\
\text{amount}(b) - \text{amount}(a), & \text{if sortBy} = \text{"stake\_high"}
\end{cases}$$

### 11.3 Pagination Formulas

$$\text{pageSize} = 25$$

$$\text{totalPages} = \max\left(1, \left\lceil \frac{N_{\text{filtered}}}{\text{pageSize}} \right\rceil\right)$$

$$\text{Page Slice} = \left[ (\text{currentPage} - 1) \times \text{pageSize}, \quad \min(\text{currentPage} \times \text{pageSize}, N_{\text{filtered}}) \right)$$

---

## 12. Payments & Cash Flow Ledger Logic

Implemented in `app/api/payments/route.ts` and `components/PaymentsManager.tsx`:

### 12.1 Automatic Default Seeding

If the `Payment` table is empty upon server invocation, it seeds default transactions:
- **Tx `127822720`**: Deposit of $\$128.50$ via Binance Pay on `2026-08-18T17:26:20.000Z`
- **Tx `128356035`**: Deposit of $\$60.00$ via Binance Pay on `2026-08-24T15:28:39.000Z`

### 12.2 Payment Calculations

- **Total Deposits**:
  $$\text{TotalDeposits} = \sum_{p \in \text{Deposits, status}=\text{"Successed"}} \text{amount}(p)$$
- **Total Withdrawals**:
  $$\text{TotalWithdrawals} = \sum_{p \in \text{Withdrawals, status}=\text{"Successed"}} \text{amount}(p)$$
- **Net Funded Capital**:
  $$\text{NetFundedCapital} = \text{TotalDeposits} - \text{TotalWithdrawals}$$

---

## 13. Settings & Local Storage State Management

Implemented in `components/SettingsModal.tsx`:

| Key | Default Value | Description | Impact on Logic |
| :--- | :--- | :--- | :--- |
| `tq_starting_balance` | `1000` | Fallback starting capital | Baseline for cumulative equity curve when no deposit payments are logged |
| `tq_daily_loss_limit` | `100` | Daily risk stop amount (\$) | Risk guardrail threshold for daily alerts |
| `tq_daily_profit_target`| `200` | Daily milestone profit (\$) | Target milestone benchmark for daily performance |
| `tq_default_stake` | `5` | Default trade stake (\$) | Default amount in manual entry form |
| `tq_currency` | `$` | Currency symbol (`$`, `€`, `£`, etc.) | Formatting prefix for all tables and chart tooltips |

---

*Document compiled for Quotex Journal (MyTabs). All formulas mirror the active TypeScript implementations.*
