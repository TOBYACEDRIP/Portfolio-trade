import { pageMetadata } from "@/lib/seo";
import { Explainer, ToolsShell } from "@/components/tools/ToolsShell";
import { MarginCalculator } from "@/components/tools/MarginCalculator";

export const metadata = pageMetadata({
  title: "Margin Calculator",
  description:
    "Free forex margin calculator: see the margin required for a position at your leverage, plus free margin, margin level and the largest position your equity allows.",
  path: "/tools/margin",
});

export default function MarginPage() {
  return (
    <ToolsShell
      active="margin"
      title="Margin Calculator"
      lede="See how much margin a position ties up at your leverage, and how much room your account has left, before you place the trade."
      explainer={
        <Explainer
          title="How margin is calculated"
          intro="Margin is the deposit your broker holds while a position is open. It depends on the position's value and your leverage. It is not the amount you can lose."
          steps={[
            { label: "Find the position value", formula: "Value = Lots × Contract size × Price", note: "1 lot of EURUSD at 1.1000 = 100,000 × 1.1 = $110,000." },
            { label: "Divide by leverage", formula: "Margin = Value ÷ Leverage", note: "$110,000 ÷ 100 = $1,100 at 1:100." },
            { label: "Check your margin level", formula: "Margin level = Equity ÷ Used margin × 100%", note: "$10,000 equity ÷ $1,100 margin = 909%." },
          ]}
          tips={[
            "Margin is a deposit, not your risk. Your risk is set by your stop loss and position size. Use the lot size calculator for that.",
            "Higher leverage lowers the margin needed, but it doesn't change how much each pip is worth.",
            "Many brokers issue a margin call around 100% margin level and start closing positions around 50%. Check your broker's levels.",
            "Leverage limits differ by regulator and instrument. Gold, indices and crypto often have lower leverage than forex.",
          ]}
        />
      }
    >
      <MarginCalculator />
    </ToolsShell>
  );
}
