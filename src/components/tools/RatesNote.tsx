import { Info } from "lucide-react";
import type { RatesState } from "./useRates";

export function RatesNote({ state }: { state: RatesState }) {
  return (
    <p className="flex items-start gap-2 rounded-xl bg-ice/70 p-3 text-xs leading-relaxed text-navy-soft">
      <Info size={14} className="mt-0.5 shrink-0 text-sky-deep" aria-hidden="true" />
      <span>
        {state.source === "ecb"
          ? `Rates are pre-filled with European Central Bank reference rates${state.date ? ` (${state.date})` : ""}. `
          : state.source === "loading"
            ? "Loading reference rates… "
            : "Live reference rates are unavailable, so approximate rates are pre-filled. "}
        For an exact figure, type in your broker&apos;s current price.
      </span>
    </p>
  );
}
