import { NextResponse } from "next/server";
import { accountCurrencies, fallbackUsdRates } from "@/config/tools";

/**
 * Daily reference FX rates (European Central Bank, via the free Frankfurter
 * service), cached for an hour. Used by the calculators for currency
 * conversion. Falls back to built-in reference rates if the feed is down.
 */
export const revalidate = 3600;

const SOURCES = ["https://api.frankfurter.dev/v1/latest?base=USD", "https://api.frankfurter.app/latest?base=USD"];

export async function GET() {
  const symbols = accountCurrencies.filter((c) => c !== "USD").join(",");
  for (const url of SOURCES) {
    try {
      const res = await fetch(`${url}&symbols=${symbols}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(5000) });
      if (!res.ok) continue;
      const data = (await res.json()) as { date?: string; rates?: Record<string, number> };
      if (!data.rates) continue;
      return NextResponse.json({ source: "ecb", date: data.date ?? null, rates: { USD: 1, ...data.rates } });
    } catch {
      // try the next source
    }
  }
  return NextResponse.json({ source: "fallback", date: null, rates: fallbackUsdRates });
}
