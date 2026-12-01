/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  TRADING CALCULATORS — instruments, currencies and presets
 * ─────────────────────────────────────────────────────────────────────────────
 *  Contract sizes and pip/point sizes follow common retail-broker conventions.
 *  Brokers differ (especially for gold, indices and crypto), so every value can
 *  be overridden by the user under "Contract settings" in each calculator.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const accountCurrencies = ["USD", "EUR", "GBP", "AUD", "CAD", "CHF", "JPY", "NZD", "ZAR"] as const;
export type Currency = (typeof accountCurrencies)[number];

export type InstrumentKind = "forex" | "metal" | "index" | "crypto";

export type Instrument = {
  symbol: string;
  name: string;
  kind: InstrumentKind;
  /** Base asset. For forex this is a currency; otherwise an asset code. */
  base: string;
  /** Quote currency — the currency profit and loss are calculated in. */
  quote: Currency;
  /** Size of one pip/point in price terms. */
  pipSize: number;
  /** Units per 1.00 standard lot. */
  contractSize: number;
  /** "pip" for forex and metals, "point" for indices and crypto. */
  unit: "pip" | "point";
  /** Alternative pip definitions a user can pick (e.g. gold). */
  pipOptions?: { value: number; label: string }[];
};

const fx = (base: string, quote: Currency, name: string): Instrument => ({
  symbol: `${base}${quote}`,
  name,
  kind: "forex",
  base,
  quote,
  pipSize: quote === "JPY" ? 0.01 : 0.0001,
  contractSize: 100_000,
  unit: "pip",
});

export const instruments: Instrument[] = [
  // Majors
  fx("EUR", "USD", "Euro / US Dollar"),
  fx("GBP", "USD", "British Pound / US Dollar"),
  fx("AUD", "USD", "Australian Dollar / US Dollar"),
  fx("NZD", "USD", "New Zealand Dollar / US Dollar"),
  fx("USD", "JPY", "US Dollar / Japanese Yen"),
  fx("USD", "CHF", "US Dollar / Swiss Franc"),
  fx("USD", "CAD", "US Dollar / Canadian Dollar"),
  // Crosses
  fx("EUR", "GBP", "Euro / British Pound"),
  fx("EUR", "JPY", "Euro / Japanese Yen"),
  fx("GBP", "JPY", "British Pound / Japanese Yen"),
  fx("AUD", "JPY", "Australian Dollar / Japanese Yen"),
  fx("CAD", "JPY", "Canadian Dollar / Japanese Yen"),
  fx("CHF", "JPY", "Swiss Franc / Japanese Yen"),
  fx("NZD", "JPY", "New Zealand Dollar / Japanese Yen"),
  fx("EUR", "AUD", "Euro / Australian Dollar"),
  fx("EUR", "CAD", "Euro / Canadian Dollar"),
  fx("EUR", "CHF", "Euro / Swiss Franc"),
  fx("EUR", "NZD", "Euro / New Zealand Dollar"),
  fx("GBP", "AUD", "British Pound / Australian Dollar"),
  fx("GBP", "CAD", "British Pound / Canadian Dollar"),
  fx("GBP", "CHF", "British Pound / Swiss Franc"),
  fx("GBP", "NZD", "British Pound / New Zealand Dollar"),
  fx("AUD", "CAD", "Australian Dollar / Canadian Dollar"),
  fx("AUD", "NZD", "Australian Dollar / New Zealand Dollar"),
  fx("USD", "ZAR", "US Dollar / South African Rand"),
  // Metals
  {
    symbol: "XAUUSD",
    name: "Gold / US Dollar",
    kind: "metal",
    base: "XAU",
    quote: "USD",
    pipSize: 0.1,
    contractSize: 100,
    unit: "pip",
    pipOptions: [
      { value: 0.1, label: "1 pip = 0.10 ($10 per lot)" },
      { value: 0.01, label: "1 pip = 0.01 ($1 per lot)" },
      { value: 1, label: "1 pip = 1.00 ($100 per lot)" },
    ],
  },
  {
    symbol: "XAGUSD",
    name: "Silver / US Dollar",
    kind: "metal",
    base: "XAG",
    quote: "USD",
    pipSize: 0.01,
    contractSize: 5_000,
    unit: "pip",
  },
  // Indices (contract sizes vary a lot between brokers — check yours)
  { symbol: "US30", name: "Dow Jones 30", kind: "index", base: "US30", quote: "USD", pipSize: 1, contractSize: 1, unit: "point" },
  { symbol: "NAS100", name: "Nasdaq 100", kind: "index", base: "NAS100", quote: "USD", pipSize: 1, contractSize: 1, unit: "point" },
  { symbol: "US500", name: "S&P 500", kind: "index", base: "US500", quote: "USD", pipSize: 1, contractSize: 1, unit: "point" },
  { symbol: "GER40", name: "DAX 40", kind: "index", base: "GER40", quote: "EUR", pipSize: 1, contractSize: 1, unit: "point" },
  { symbol: "UK100", name: "FTSE 100", kind: "index", base: "UK100", quote: "GBP", pipSize: 1, contractSize: 1, unit: "point" },
  // Crypto
  { symbol: "BTCUSD", name: "Bitcoin / US Dollar", kind: "crypto", base: "BTC", quote: "USD", pipSize: 1, contractSize: 1, unit: "point" },
  { symbol: "ETHUSD", name: "Ethereum / US Dollar", kind: "crypto", base: "ETH", quote: "USD", pipSize: 1, contractSize: 1, unit: "point" },
];

export const instrumentGroups: { label: string; kinds: InstrumentKind[]; filter?: (i: Instrument) => boolean }[] = [
  { label: "Forex — majors", kinds: ["forex"], filter: (i) => i.base === "USD" || i.quote === "USD" },
  { label: "Forex — crosses", kinds: ["forex"], filter: (i) => i.base !== "USD" && i.quote !== "USD" },
  { label: "Metals", kinds: ["metal"] },
  { label: "Indices", kinds: ["index"] },
  { label: "Crypto", kinds: ["crypto"] },
];

export const leverageOptions = [1, 10, 20, 30, 50, 100, 200, 300, 400, 500, 1000] as const;

/**
 * Fallback reference rates: units of each currency per 1 USD. Used only when
 * the live ECB feed (/api/rates) is unavailable. Users can always override the
 * price or conversion rate with their broker's live quote.
 */
export const fallbackUsdRates: Record<Currency, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  AUD: 1.52,
  CAD: 1.38,
  CHF: 0.88,
  JPY: 150,
  NZD: 1.68,
  ZAR: 18.2,
};

/** Example prop-firm challenge rules — generic, not any specific firm. */
export const propPresets = [
  { id: "two-step", label: "2-step challenge", phases: 2, target: 8, target2: 5, maxDD: 10, maxDD2: 10, dailyDD: 5, trailing: false },
  { id: "one-step", label: "1-step challenge", phases: 1, target: 10, target2: 5, maxDD: 6, maxDD2: 6, dailyDD: 3, trailing: true },
  { id: "custom", label: "Custom", phases: 2, target: 8, target2: 5, maxDD: 10, maxDD2: 10, dailyDD: 5, trailing: false },
] as const;

/** Risk levels compared in the prop firm risk sweep. */
export const riskSweep = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5] as const;

export const toolPages = [
  {
    slug: "lot-size",
    title: "Lot Size Calculator",
    short: "Lot size",
    blurb: "Size every position from your account, risk percentage and stop loss — so a loss costs exactly what you planned.",
  },
  {
    slug: "margin",
    title: "Margin Calculator",
    short: "Margin",
    blurb: "See the margin a position requires at your leverage, your free margin and margin level before you place the trade.",
  },
  {
    slug: "prop-firm",
    title: "Prop Firm Challenge Calculator",
    short: "Prop firm challenge",
    blurb: "Your chance of getting funded, the attempts and budget to plan for, and the risk per trade that gives you the best odds.",
  },
] as const;
