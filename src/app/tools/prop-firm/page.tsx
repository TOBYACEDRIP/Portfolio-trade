import { pageMetadata } from "@/lib/seo";
import { Explainer, ToolsShell } from "@/components/tools/ToolsShell";
import { PropFirmCalculator } from "@/components/tools/PropFirmCalculator";

export const metadata = pageMetadata({
  title: "Prop Firm Pass Calculator",
  description:
    "Find the win rate you need to pass a prop firm challenge, and simulate your chance of passing with your risk per trade, reward-to-risk, drawdown and daily loss rules.",
  path: "/tools/prop-firm",
});

export default function PropFirmPage() {
  return (
    <ToolsShell
      active="prop-firm"
      title="Prop Firm Pass Calculator"
      lede="Find the win rate you need to pass a challenge, and see how your risk, reward-to-risk and the firm's rules change your odds."
      explainer={
        <Explainer
          title="How the pass calculator works"
          intro="It combines simple expectancy maths with a simulation of 10,000 challenge attempts using your exact rules. It shows what your numbers make likely, not what will happen."
          steps={[
            { label: "Break-even win rate", formula: "Break-even = 1 ÷ (1 + R:R)", note: "At 1:2 you break even winning 33.3% of trades." },
            { label: "R needed to pass", formula: "R needed = Profit target % ÷ Risk per trade %", note: "An 8% target at 1% risk needs +8R." },
            { label: "Win rate to pass in time", formula: "Win rate = (R needed ÷ Trades + 1) ÷ (1 + R:R)", note: "8R in 60 trades at 1:2 needs about 37.8% on average." },
            { label: "Simulate the challenge", formula: "10,000 attempts × your rules", note: "Each attempt ends when it hits the target, the max drawdown, the daily limit or runs out of time." },
          ]}
          tips={[
            "Lower risk per trade gives you more room for losing streaks, but needs more trades to reach the target.",
            "Win rate on its own means little. A 35% win rate at 1:3 can outperform 55% at 1:1.",
            "Trailing drawdown is harder to pass than static drawdown at the same percentage.",
            "The simulation assumes independent trades, a fixed R:R and risk as a % of the starting balance. Spreads, commissions, break-even trades and slippage are ignored.",
            "Real results depend on executing your model consistently. No calculator can predict that.",
          ]}
        />
      }
    >
      <PropFirmCalculator />
    </ToolsShell>
  );
}
