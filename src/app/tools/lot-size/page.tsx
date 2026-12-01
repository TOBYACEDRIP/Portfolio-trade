import { pageMetadata } from "@/lib/seo";
import { Explainer, ToolsShell } from "@/components/tools/ToolsShell";
import { LotSizeCalculator } from "@/components/tools/LotSizeCalculator";

export const metadata = pageMetadata({
  title: "Lot Size Calculator",
  description:
    "Free forex lot size calculator: work out the right position size from your account balance, risk percentage and stop loss for forex pairs, gold, indices and crypto.",
  path: "/tools/lot-size",
});

export default function LotSizePage() {
  return (
    <ToolsShell
      active="lot-size"
      title="Lot Size Calculator"
      lede="Size every position from your balance, your risk and your stop loss, so a losing trade costs exactly what you planned."
      explainer={
        <Explainer
          title="How lot size is calculated"
          intro="Position size comes from three things you decide before entering: how much you're willing to lose, where your stop loss goes, and what each pip is worth."
          steps={[
            { label: "Decide your risk", formula: "Risk = Balance × Risk %", note: "For example, 1% of $10,000 is $100." },
            { label: "Find the pip value of one lot", formula: "Pip value = Pip size × Contract size × (quote → account rate)", note: "EURUSD on a USD account: 0.0001 × 100,000 = $10 per pip." },
            { label: "Divide risk by stop loss × pip value", formula: "Lots = Risk ÷ (Stop loss in pips × Pip value)", note: "$100 ÷ (20 pips × $10) = 0.50 lots." },
          ]}
          tips={[
            "Results are rounded down to the nearest 0.01 lot, so you never risk more than you planned.",
            "1 standard lot = 100,000 units, 1 mini lot = 0.10, 1 micro lot = 0.01.",
            "JPY pairs use a pip of 0.01. Most other pairs use 0.0001.",
            "Gold is often counted with 1 pip = 0.10 ($10 per lot), but some brokers and educators use 0.01. Pick yours in the calculator.",
            "Index and crypto contract sizes vary by broker. Check your broker's specification and adjust under contract settings.",
          ]}
        />
      }
    >
      <LotSizeCalculator />
    </ToolsShell>
  );
}
