/**
 * Pure calculation functions for the trading calculators. No UI here — these
 * are unit-testable and shared by every calculator.
 */

export type UsdRates = Record<string, number>; // units of currency per 1 USD

/** How many units of `to` one unit of `from` is worth, using a USD-based table. */
export function convert(from: string, to: string, rates: UsdRates): number | null {
  if (from === to) return 1;
  const f = rates[from];
  const t = rates[to];
  if (!f || !t) return null;
  return t / f;
}

/** Mid price of a forex pair BASE/QUOTE from a USD-based table. */
export function fxPairPrice(base: string, quote: string, rates: UsdRates): number | null {
  return convert(base, quote, rates);
}

/**
 * Value of a 1-pip move on ONE standard lot, in the account currency.
 * pipValue(quote) = pipSize × contractSize; then quote → account.
 */
export function pipValuePerLot(pipSize: number, contractSize: number, quoteToAccount: number): number {
  return pipSize * contractSize * quoteToAccount;
}

/**
 * Quote → account conversion for an instrument. When the account currency is
 * the quote currency the rate is 1; when it is the base currency we can derive
 * it from the instrument's own price; otherwise a separate cross rate is used.
 */
export function quoteToAccountRate(opts: {
  base: string;
  quote: string;
  account: string;
  price: number | null;
  crossRate: number | null;
}): number | null {
  const { base, quote, account, price, crossRate } = opts;
  if (quote === account) return 1;
  if (base === account) return price && price > 0 ? 1 / price : null;
  return crossRate && crossRate > 0 ? crossRate : null;
}

export function floorToStep(value: number, step: number): number {
  if (!isFinite(value) || value <= 0) return 0;
  // Guard against floating point (e.g. 0.29999999 → 0.29).
  return Math.floor(value / step + 1e-9) * step;
}

export type LotSizeInput = {
  balance: number;
  riskMode: "percent" | "amount";
  riskPercent: number;
  riskAmount: number;
  stopLoss: number; // in pips/points
  takeProfit?: number; // optional, pips/points
  pipValuePerLot: number; // account currency
  contractSize: number;
  lotStep: number;
};

export type LotSizeResult = {
  riskAmount: number;
  exactLots: number;
  lots: number;
  units: number;
  actualRisk: number;
  actualRiskPercent: number;
  pipValueAtSize: number;
  reward: number | null;
  rr: number | null;
};

export function calcLotSize(i: LotSizeInput): LotSizeResult | null {
  const riskAmount = i.riskMode === "percent" ? (i.balance * i.riskPercent) / 100 : i.riskAmount;
  if (!(riskAmount > 0) || !(i.stopLoss > 0) || !(i.pipValuePerLot > 0)) return null;
  const exactLots = riskAmount / (i.stopLoss * i.pipValuePerLot);
  const lots = floorToStep(exactLots, i.lotStep);
  const pipValueAtSize = lots * i.pipValuePerLot;
  const actualRisk = pipValueAtSize * i.stopLoss;
  const reward = i.takeProfit && i.takeProfit > 0 ? pipValueAtSize * i.takeProfit : null;
  return {
    riskAmount,
    exactLots,
    lots,
    units: lots * i.contractSize,
    actualRisk,
    actualRiskPercent: i.balance > 0 ? (actualRisk / i.balance) * 100 : 0,
    pipValueAtSize,
    reward,
    rr: i.takeProfit && i.takeProfit > 0 ? i.takeProfit / i.stopLoss : null,
  };
}

export type MarginInput = {
  lots: number;
  contractSize: number;
  price: number;
  leverage: number;
  quoteToAccount: number;
  equity?: number;
};

export type MarginResult = {
  notional: number; // account currency
  margin: number; // account currency
  freeMargin: number | null;
  marginLevel: number | null; // %
  maxLots: number | null; // lots the full equity could open at this leverage
};

export function calcMargin(i: MarginInput): MarginResult | null {
  if (!(i.lots > 0) || !(i.price > 0) || !(i.leverage > 0) || !(i.quoteToAccount > 0)) return null;
  const notional = i.lots * i.contractSize * i.price * i.quoteToAccount;
  const margin = notional / i.leverage;
  const eq = i.equity && i.equity > 0 ? i.equity : null;
  const perLotMargin = margin / i.lots;
  return {
    notional,
    margin,
    freeMargin: eq !== null ? eq - margin : null,
    marginLevel: eq !== null && margin > 0 ? (eq / margin) * 100 : null,
    maxLots: eq !== null ? floorToStep(eq / perLotMargin, 0.01) : null,
  };
}

/* ── PROP FIRM ───────────────────────────────────────────────────────────── */

export type PropInput = {
  accountSize: number;
  targetPct: number;
  maxDDPct: number;
  dailyDDPct: number; // 0 = no daily limit
  trailing: boolean;
  riskPct: number; // % of initial balance per trade
  rr: number; // reward:risk
  winRatePct: number;
  tradesPerDay: number;
  maxTrades: number; // trade budget (e.g. trading days × trades/day); 0 = unlimited (capped)
};

export type PropStats = {
  rNeeded: number;
  breakevenWinRate: number; // %
  minWinRateForBudget: number | null; // % to reach target on average within maxTrades
  expectancyR: number;
  expectancyPct: number;
  avgTradesToTarget: number | null;
  lossesToMaxDD: number;
  lossesToDailyDD: number | null;
};

/** Deterministic, expectation-based numbers. */
export function propStats(i: PropInput): PropStats {
  const w = i.winRatePct / 100;
  const rNeeded = i.targetPct / i.riskPct;
  const expectancyR = w * (i.rr + 1) - 1;
  const budget = i.maxTrades > 0 ? i.maxTrades : null;
  const minWR = budget ? ((rNeeded / budget + 1) / (i.rr + 1)) * 100 : null;
  return {
    rNeeded,
    breakevenWinRate: (1 / (1 + i.rr)) * 100,
    minWinRateForBudget: minWR,
    expectancyR,
    expectancyPct: expectancyR * i.riskPct,
    avgTradesToTarget: expectancyR > 0 ? rNeeded / expectancyR : null,
    lossesToMaxDD: Math.ceil(i.maxDDPct / i.riskPct - 1e-9),
    lossesToDailyDD: i.dailyDDPct > 0 ? Math.ceil(i.dailyDDPct / i.riskPct - 1e-9) : null,
  };
}

/** Small, fast, seeded PRNG so simulations are stable between renders. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type SimResult = {
  runs: number;
  passRate: number; // 0–1
  failMaxDD: number;
  failDaily: number;
  outOfTrades: number;
  medianTradesToPass: number | null;
};

const UNLIMITED_CAP = 1000;

/**
 * Monte Carlo simulation of a challenge. Each trade wins (+rr × risk) or loses
 * (−risk), with risk a fixed % of the INITIAL balance. Rules checked after each
 * trade: profit target, max drawdown (static from initial, or trailing from the
 * highest balance) and daily loss (from the day's starting balance, as a % of
 * initial). Break-even trades, spreads and commissions are ignored.
 */
export function simulateChallenge(i: PropInput, runs = 10_000, seed = 7): SimResult {
  const rand = mulberry32(seed);
  const start = i.accountSize;
  const risk = (start * i.riskPct) / 100;
  const win = risk * i.rr;
  const target = start * (1 + i.targetPct / 100);
  const maxLoss = (start * i.maxDDPct) / 100;
  const dailyLoss = i.dailyDDPct > 0 ? (start * i.dailyDDPct) / 100 : Infinity;
  const perDay = Math.max(1, Math.round(i.tradesPerDay));
  const budget = i.maxTrades > 0 ? i.maxTrades : UNLIMITED_CAP;
  const w = i.winRatePct / 100;

  let pass = 0;
  let failMax = 0;
  let failDay = 0;
  let out = 0;
  const passTrades: number[] = [];

  for (let r = 0; r < runs; r++) {
    let bal = start;
    let peak = start;
    let dayStart = start;
    let result: "pass" | "max" | "daily" | null = null;
    let n = 0;
    for (; n < budget; n++) {
      if (n % perDay === 0) dayStart = bal;
      bal += rand() < w ? win : -risk;
      if (bal > peak) peak = bal;
      const floor = i.trailing ? peak - maxLoss : start - maxLoss;
      if (bal <= floor + 1e-9) {
        result = "max";
        break;
      }
      if (dayStart - bal >= dailyLoss - 1e-9) {
        result = "daily";
        break;
      }
      if (bal >= target - 1e-9) {
        result = "pass";
        break;
      }
    }
    if (result === "pass") {
      pass++;
      passTrades.push(n + 1);
    } else if (result === "max") failMax++;
    else if (result === "daily") failDay++;
    else out++;
  }

  passTrades.sort((a, b) => a - b);
  return {
    runs,
    passRate: pass / runs,
    failMaxDD: failMax / runs,
    failDaily: failDay / runs,
    outOfTrades: out / runs,
    medianTradesToPass: passTrades.length ? passTrades[Math.floor(passTrades.length / 2)] : null,
  };
}
