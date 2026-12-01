import { pageMetadata } from "@/lib/seo";
import { ToolsShell } from "@/components/tools/ToolsShell";
import { PropFirmCalculator } from "@/components/tools/PropFirmCalculator";
import { Guide } from "@/components/tools/Guide";

export const metadata = pageMetadata({
  title: "Prop Firm Challenge Calculator",
  description:
    "Simulate a one- or two-phase prop firm challenge 10,000 times. See your chance of getting funded, the win rate you need, how many attempts to budget for, the real cost to get funded and your best risk per trade.",
  path: "/tools/prop-firm",
});

export default function PropFirmPage() {
  return (
    <ToolsShell
      active="prop-firm"
      title="Prop Firm Challenge Calculator"
      lede="See your real chance of getting funded, how many attempts and how much money to budget, and which risk per trade gives you the best odds."
      explainer={
        <Guide
          title="How to read your challenge"
          intro="The calculator plays out your challenge 10,000 times with your exact rules and trading numbers. It shows what your numbers make likely, not what will happen."
          sections={[
            {
              title: "How to use it",
              open: true,
              body: (
                <ol className="list-decimal space-y-3 pl-5">
                  <li><span className="font-semibold text-navy">Pick the challenge.</span> Choose one or two phases, then enter the fee, profit targets, drawdown and daily loss rules from your prop firm.</li>
                  <li><span className="font-semibold text-navy">Enter your real numbers.</span> Use the win rate and reward-to-risk from your backtest or journal over at least 100 trades.</li>
                  <li><span className="font-semibold text-navy">Set your risk.</span> Risk per trade for each phase, and whether it&apos;s based on your starting or current balance.</li>
                  <li><span className="font-semibold text-navy">Read the result, then compare.</span> The table under the results shows every risk level from 0.5% to 5%, so you can see the trade-off between speed, pass rate and cost.</li>
                </ol>
              ),
            },
            {
              title: "What each result means",
              body: (
                <>
                  <h3>Chance of getting funded</h3>
                  <p>The share of simulated attempts that hit every profit target without breaking a rule. In a two-phase challenge, both phases have to be passed in a row.</p>
                  <h3>Attempts to budget for</h3>
                  <p>How many attempts give you a 90% chance of passing at least once. A failed challenge costs the full fee, so plan for this number, not just one try.</p>
                  <h3>Cost to get funded</h3>
                  <p>The 90% budget is attempts × fee. The average is the fee divided by your pass rate. Budget for the first figure.</p>
                  <h3>Trades to get funded</h3>
                  <p>The total number of trades you&apos;ll likely take across failed and successful attempts before you&apos;re funded.</p>
                  <h3>Break-even</h3>
                  <p>The return you need on the funded account, after the profit split, to earn back what you budgeted for challenges.</p>
                  <h3>5+ failed attempts in a row</h3>
                  <p>How likely a long run of failed challenges is. A high number means your strategy or risk needs work before you pay for attempts.</p>
                </>
              ),
            },
            {
              title: "Key insights",
              body: (
                <ul>
                  <li>A strategy needs a positive edge first: win rate × reward has to beat loss rate × risk. If it doesn&apos;t, no risk setting will make it pass reliably.</li>
                  <li>Lower risk usually means a higher pass rate but more trades. Higher risk is faster but fails more often. The cheapest risk level is often in the middle.</li>
                  <li>Two-phase challenges are meaningfully harder than one-phase, because one mistake in either phase means starting again.</li>
                  <li>Trailing drawdown is stricter than static drawdown at the same percentage, because the floor moves up with every new high.</li>
                  <li>Daily loss limits punish clustered losses. Fewer trades per day gives a losing streak more room.</li>
                  <li>Pass rates don&apos;t always fall smoothly as risk rises. Targets and drawdown limits are reached in whole trades, so at some risk levels one or two wins happen to land exactly on the target. That&apos;s maths, not a recommendation to risk more.</li>
                </ul>
              ),
            },
            {
              title: "Common mistakes",
              body: (
                <ul>
                  <li><span className="font-semibold text-navy">Using a hopeful win rate.</span> Base it on a large sample of backtested or journaled trades, not your best week.</li>
                  <li><span className="font-semibold text-navy">Overstating reward-to-risk.</span> Use the R:R you actually achieve on average, including partials and early exits.</li>
                  <li><span className="font-semibold text-navy">Budgeting for one attempt.</span> Use the 90% budget so a failed challenge doesn&apos;t become a reason to break your rules on the next one.</li>
                  <li><span className="font-semibold text-navy">Risking too much to pass quickly.</span> Speed means nothing if the attempt fails. Compare the expected cost across risk levels instead.</li>
                  <li><span className="font-semibold text-navy">Skipping the testing.</span> If you haven&apos;t backtested and forward-tested your model, you don&apos;t know your numbers yet.</li>
                </ul>
              ),
            },
            {
              title: "Assumptions",
              body: (
                <p>
                  Each trade is independent and either wins the full reward or loses the full risk. Break-even trades, partial closes, spreads, commissions, slippage, weekend gaps and minimum trading day rules are not modelled. The daily loss limit is measured from each day&apos;s starting balance as a percentage of the starting account. Real results depend on executing your model consistently, which no calculator can predict.
                </p>
              ),
            },
          ]}
        />
      }
    >
      <PropFirmCalculator />
    </ToolsShell>
  );
}
