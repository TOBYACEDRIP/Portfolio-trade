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

export type PhaseRules = {
  targetPct: number;
  maxDDPct: number;
  riskPct: number;
};

export type ChallengeInput = PropInput & {
  /** 1 = single-phase, 2 = two-phase (both must be passed in a row). */
  phases: 1 | 2;
  phase2?: PhaseRules;
  /** Risk as % of the current balance (compounding) instead of the starting balance. */
  compounding?: boolean;
};

export type SimResult = {
  runs: number;
  passRate: number; // 0–1, all phases passed
  phase1Rate: number; // 0–1, phase 1 passed
  failMaxDD: number;
  failDaily: number;
  outOfTrades: number;
  medianTradesToPass: number | null;
  avgTradesPass: number | null;
  avgTradesFail: number | null;
};

const UNLIMITED_CAP = 1000;

type PhaseOutcome = { result: "pass" | "max" | "daily" | "time"; trades: number };

function runPhase(
  rand: () => number,
  start: number,
  rules: PhaseRules,
  shared: { rr: number; winRate: number; dailyDDPct: number; trailing: boolean; perDay: number; budget: number; compounding: boolean },
): PhaseOutcome {
  const target = start * (1 + rules.targetPct / 100);
  const maxLoss = (start * rules.maxDDPct) / 100;
  const dailyLoss = shared.dailyDDPct > 0 ? (start * shared.dailyDDPct) / 100 : Infinity;
  const fixedRisk = (start * rules.riskPct) / 100;
  let bal = start;
  let peak = start;
  let dayStart = start;
  for (let n = 0; n < shared.budget; n++) {
    if (n % shared.perDay === 0) dayStart = bal;
    const risk = shared.compounding ? (bal * rules.riskPct) / 100 : fixedRisk;
    bal += rand() < shared.winRate ? risk * shared.rr : -risk;
    if (bal > peak) peak = bal;
    const floor = shared.trailing ? peak - maxLoss : start - maxLoss;
    if (bal <= floor + 1e-9) return { result: "max", trades: n + 1 };
    if (dayStart - bal >= dailyLoss - 1e-9) return { result: "daily", trades: n + 1 };
    if (bal >= target - 1e-9) return { result: "pass", trades: n + 1 };
  }
  return { result: "time", trades: shared.budget };
}

/**
 * Monte Carlo simulation of a challenge (one or two phases). Each trade wins
 * (+rr × risk) or loses (−risk). Risk is a % of the starting balance, or of the
 * current balance when `compounding` is on. After each trade the rules are
 * checked: profit target, max drawdown (static from the start or trailing from
 * the highest balance) and daily loss (from the day's starting balance, as a %
 * of the starting balance). Each phase starts from a fresh balance. Break-even
 * trades, spreads and commissions are ignored.
 */
export function simulateChallenge(i: PropInput | ChallengeInput, runs = 10_000, seed = 7): SimResult {
  const rand = mulberry32(seed);
  const c = i as ChallengeInput;
  const phases = c.phases ?? 1;
  const shared = {
    rr: i.rr,
    winRate: i.winRatePct / 100,
    dailyDDPct: i.dailyDDPct,
    trailing: i.trailing,
    perDay: Math.max(1, Math.round(i.tradesPerDay)),
    budget: i.maxTrades > 0 ? i.maxTrades : UNLIMITED_CAP,
    compounding: Boolean(c.compounding),
  };
  const p1: PhaseRules = { targetPct: i.targetPct, maxDDPct: i.maxDDPct, riskPct: i.riskPct };
  const p2: PhaseRules | null = phases === 2 ? (c.phase2 ?? p1) : null;

  let pass = 0;
  let phase1 = 0;
  let failMax = 0;
  let failDay = 0;
  let out = 0;
  const passTrades: number[] = [];
  let failTradesSum = 0;
  let failCount = 0;

  for (let r = 0; r < runs; r++) {
    let o = runPhase(rand, i.accountSize, p1, shared);
    let trades = o.trades;
    if (o.result === "pass") {
      phase1++;
      if (p2) {
        o = runPhase(rand, i.accountSize, p2, shared);
        trades += o.trades;
      }
    }
    if (o.result === "pass") {
      pass++;
      passTrades.push(trades);
    } else {
      failTradesSum += trades;
      failCount++;
      if (o.result === "max") failMax++;
      else if (o.result === "daily") failDay++;
      else out++;
    }
  }

  passTrades.sort((a, b) => a - b);
  const passSum = passTrades.reduce((a, b) => a + b, 0);
  return {
    runs,
    passRate: pass / runs,
    phase1Rate: phase1 / runs,
    failMaxDD: failMax / runs,
    failDaily: failDay / runs,
    outOfTrades: out / runs,
    medianTradesToPass: passTrades.length ? passTrades[Math.floor(passTrades.length / 2)] : null,
    avgTradesPass: passTrades.length ? passSum / passTrades.length : null,
    avgTradesFail: failCount ? failTradesSum / failCount : null,
  };
}

export type FundingEconomics = {
  expectedAttempts: number | null;
  attempts90: number | null;
  expectedCost: number | null;
  budget90: number | null;
  expectedTradesToFund: number | null;
  riskOf5Fails: number;
  breakEvenReturnPct: number | null;
};

/**
 * Turns a pass probability into the economics of getting funded. Attempts
 * follow a geometric distribution: the expected number is 1/p, and the number
 * that gives a 90% chance of at least one pass is ceil(ln 0.1 / ln(1 − p)).
 */
export function fundingEconomics(sim: SimResult, fee: number, accountSize: number, profitSplitPct: number): FundingEconomics {
  const p = sim.passRate;
  if (p <= 0) {
    return { expectedAttempts: null, attempts90: null, expectedCost: null, budget90: null, expectedTradesToFund: null, riskOf5Fails: 1, breakEvenReturnPct: null };
  }
  const attempts90 = p >= 1 ? 1 : Math.max(1, Math.ceil(Math.log(0.1) / Math.log(1 - p) - 1e-9));
  const budget90 = fee > 0 ? fee * attempts90 : 0;
  const expectedTrades = (1 / p - 1) * (sim.avgTradesFail ?? 0) + (sim.avgTradesPass ?? 0);
  const split = profitSplitPct / 100;
  return {
    expectedAttempts: 1 / p,
    attempts90,
    expectedCost: fee > 0 ? fee / p : 0,
    budget90,
    expectedTradesToFund: expectedTrades,
    riskOf5Fails: Math.pow(1 - p, 5),
    breakEvenReturnPct: fee > 0 && accountSize > 0 && split > 0 ? (budget90 / (accountSize * split)) * 100 : null,
  };
}
