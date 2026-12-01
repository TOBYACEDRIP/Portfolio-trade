"use client";

import { useEffect, useState } from "react";
import { fallbackUsdRates } from "@/config/tools";

export type RatesState = { rates: Record<string, number>; source: "ecb" | "fallback" | "loading"; date: string | null };

/** Loads hourly-cached ECB reference rates from /api/rates, with a safe fallback. */
export function useRates(): RatesState {
  const [state, setState] = useState<RatesState>({ rates: fallbackUsdRates, source: "loading", date: null });
  useEffect(() => {
    let alive = true;
    fetch("/api/rates")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => alive && setState({ rates: d.rates, source: d.source === "ecb" ? "ecb" : "fallback", date: d.date ?? null }))
      .catch(() => alive && setState((s) => ({ ...s, source: "fallback" })));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
