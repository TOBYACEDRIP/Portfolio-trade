"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { propPresets } from "@/config/tools";
import { propStats, simulateChallenge, type PropInput } from "@/lib/trading-math";
import { Empty, fmtMoney, fmtNum, num, NumberField, ResultsPanel, Segmented, SelectField, Stat } from "./fields";

const accountSizes = [5_000, 10_000, 25_000, 50_000, 100_000, 200_000];
const rrRows = [1, 1.5, 2, 2.5, 3];

const pct = (v: number, d = 1) => `${fmtNum(v * 100, d)}%`;

export function PropFirmCalculator() {
  const [preset, setPreset] = useState<string>("phase1");
  const [accountSize, setAccountSize] = useState("100000");
  const [target, setTarget] = useState("8");
  const [maxDD, setMaxDD] = useState("10");
  const [dailyDD, setDailyDD] = useState("5");
  const [trailing, setTrailing] = useState<"static" | "trailing">("static");
  const [risk, setRisk] = useState("1");
  const [rr, setRr] = useState("2");
  const [winRate, setWinRate] = useState("45");
  const [tradesPerDay, setTradesPerDay] = useState("2");
  const [days, setDays] = useState("30");

  const applyPreset = (id: string) => {
    setPreset(id);
    const p = propPresets.find((x) => x.id === id);
    if (!p || id === "custom") return;
    setTarget(String(p.target));
    setMaxDD(String(p.maxDD));
    setDailyDD(String(p.dailyDD));
    setTrailing(p.trailing ? "trailing" : "static");
  };
  const edit = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setPreset("custom");
  };

  const input: PropInput | null = useMemo(() => {
    const i: PropInput = {
      accountSize: num(accountSize),
      targetPct: num(target),
      maxDDPct: num(maxDD),
      dailyDDPct: num(dailyDD) || 0,
      trailing: trailing === "trailing",
      riskPct: num(risk),
      rr: num(rr),
      winRatePct: num(winRate),
      tradesPerDay: num(tradesPerDay) || 1,
      maxTrades: (num(days) || 0) * (num(tradesPerDay) || 1),
    };
    const valid =
      i.accountSize > 0 && i.targetPct > 0 && i.maxDDPct > 0 && i.riskPct > 0 && i.rr > 0 && i.winRatePct >= 0 && i.winRatePct <= 100;
    return valid ? i : null;
  }, [accountSize, target, maxDD, dailyDD, trailing, risk, rr, winRate, tradesPerDay, days]);

  // Keep typing smooth: heavy simulation runs on the deferred value.
  const deferred = useDeferredValue(input);
  const stats = useMemo(() => (input ? propStats(input) : null), [input]);
  const sim = useMemo(() => (deferred ? simulateChallenge(deferred, 10_000) : null), [deferred]);
  const rrTable = useMemo(
    () =>
      deferred
        ? rrRows.map((r) => {
            const i = { ...deferred, rr: r };
            const s = propStats(i);
            return { rr: r, breakeven: s.breakevenWinRate, minWR: s.minWinRateForBudget, pass: simulateChallenge(i, 4_000).passRate };
          })
        : [],
    [deferred],
  );
  const wrTable = useMemo(
    () =>
      deferred
        ? [-10, -5, 0, 5, 10]
            .map((d) => deferred.winRatePct + d)
            .filter((w) => w >= 0 && w <= 100)
            .map((w) => ({ wr: w, pass: simulateChallenge({ ...deferred, winRatePct: w }, 4_000).passRate }))
        : [],
    [deferred],
  );

  const budget = input?.maxTrades ?? 0;
  const acct = num(accountSize);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
        <form className="surface space-y-7 p-6 sm:p-8" onSubmit={(e) => e.preventDefault()} aria-label="Prop firm challenge inputs">
          <fieldset className="space-y-5">
            <legend className="eyebrow text-sky-deep!">Challenge rules</legend>
            <div role="group" aria-label="Rule preset" className="flex flex-wrap gap-2">
              {propPresets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={preset === p.id}
                  onClick={() => applyPreset(p.id)}
                  className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    preset === p.id ? "border-navy bg-navy text-white" : "border-line-strong bg-white text-navy-soft hover:text-navy"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted">Presets are typical examples, not a specific firm. Always use your own firm&apos;s rules.</p>
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField label="Account size" value={accountSize} onChange={setAccountSize}>
                {accountSizes.map((a) => (
                  <option key={a} value={a}>
                    {fmtMoney(a, "USD", 0)}
                  </option>
                ))}
              </SelectField>
              <NumberField label="Profit target" value={target} onChange={edit(setTarget)} suffix="%" />
              <NumberField label="Max drawdown" value={maxDD} onChange={edit(setMaxDD)} suffix="%" />
              <NumberField label="Daily loss limit" value={dailyDD} onChange={edit(setDailyDD)} suffix="%" hint="Set 0 if there's no daily limit." />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-navy">Drawdown type</p>
              <Segmented
                label="Drawdown type"
                value={trailing}
                onChange={(v) => {
                  setTrailing(v);
                  setPreset("custom");
                }}
                options={[
                  { value: "static", label: "Static" },
                  { value: "trailing", label: "Trailing" },
                ]}
              />
            </div>
            <p className="-mt-2 text-xs text-muted">Static: measured from your starting balance. Trailing: follows your highest balance.</p>
          </fieldset>

          <fieldset className="space-y-5 border-t border-line pt-6">
            <legend className="eyebrow pt-6 text-sky-deep!">Your trading</legend>
            <div className="grid gap-5 sm:grid-cols-3">
              <NumberField label="Risk per trade" value={risk} onChange={setRisk} suffix="%" />
              <NumberField label="Reward : risk" value={rr} onChange={setRr} prefix="1:" />
              <NumberField label="Win rate" value={winRate} onChange={setWinRate} suffix="%" />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <NumberField label="Trades per day" value={tradesPerDay} onChange={setTradesPerDay} />
              <NumberField label="Trading days available" value={days} onChange={setDays} hint="Set 0 for no time limit." />
            </div>
          </fieldset>
        </form>

        <ResultsPanel title="Your challenge">
          {input && stats && sim ? (
            <>
              <Stat
                big
                label="Chance of passing"
                value={pct(sim.passRate, 0)}
                sub={`Based on ${fmtNum(sim.runs, 0)} simulated attempts${sim.medianTradesToPass ? ` · typically passes in ~${sim.medianTradesToPass} trades` : ""}`}
              />
              <Stat
                label={budget > 0 ? `Win rate needed in ${budget} trades` : "Win rate needed to break even"}
                value={
                  budget > 0 && stats.minWinRateForBudget !== null
                    ? stats.minWinRateForBudget > 100
                      ? "Not reachable"
                      : `${fmtNum(stats.minWinRateForBudget, 1)}%`
                    : `${fmtNum(stats.breakevenWinRate, 1)}%`
                }
                sub={
                  budget > 0
                    ? `On average, to reach the target in time at 1:${fmtNum(input.rr, 2)} R:R. Break-even is ${fmtNum(stats.breakevenWinRate, 1)}%.`
                    : `At 1:${fmtNum(input.rr, 2)} R:R.`
                }
              />
              <Stat
                label="Profit target"
                value={fmtMoney((acct * input.targetPct) / 100, "USD", 0)}
                sub={`${fmtNum(stats.rNeeded, 1)}R at ${fmtNum(input.riskPct, 2)}% risk (${fmtMoney((acct * input.riskPct) / 100, "USD", 0)} per trade)`}
              />
              <Stat
                label="Room for losing streaks"
                value={`${stats.lossesToMaxDD} losses in a row`}
                sub={`reaches the max drawdown${stats.lossesToDailyDD !== null ? ` · ${stats.lossesToDailyDD} in one day hits the daily limit` : ""}`}
              />
              <div className="border-t border-white/10 pt-4">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-white/55">How attempts ended</p>
                <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  <dt className="text-white/65">Passed</dt>
                  <dd className="text-right font-semibold tabular-nums text-sky">{pct(sim.passRate)}</dd>
                  <dt className="text-white/65">Hit max drawdown</dt>
                  <dd className="text-right font-semibold tabular-nums text-white">{pct(sim.failMaxDD)}</dd>
                  <dt className="text-white/65">Hit daily limit</dt>
                  <dd className="text-right font-semibold tabular-nums text-white">{pct(sim.failDaily)}</dd>
                  <dt className="text-white/65">Ran out of time</dt>
                  <dd className="text-right font-semibold tabular-nums text-white">{pct(sim.outOfTrades)}</dd>
                </dl>
              </div>
              {stats.expectancyR <= 0 && (
                <p className="mt-4 rounded-2xl bg-peach/15 p-4 text-sm text-peach">
                  At this win rate and R:R your expected result per trade is negative ({fmtNum(stats.expectancyR, 2)}R), so the target isn&apos;t reachable on average.
                </p>
              )}
            </>
          ) : (
            <Empty>Enter your challenge rules and trading numbers to see your odds.</Empty>
          )}
        </ResultsPanel>
      </div>

      {deferred && rrTable.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <section aria-labelledby="rr-table-title" className="surface overflow-hidden">
            <h2 id="rr-table-title" className="px-6 pt-6 text-lg font-extrabold text-navy">
              Win rate needed by reward-to-risk
            </h2>
            <p className="px-6 pt-1 text-sm text-muted">
              At {fmtNum(deferred.riskPct, 2)}% risk per trade{budget > 0 ? `, within ${budget} trades` : ""}.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[30rem] text-left text-sm">
                <thead>
                  <tr className="border-y border-line bg-canvas">
                    <th scope="col" className="px-6 py-3 font-mono text-[0.6875rem] font-normal uppercase tracking-[0.12em] text-muted">R:R</th>
                    <th scope="col" className="px-4 py-3 font-mono text-[0.6875rem] font-normal uppercase tracking-[0.12em] text-muted">Break-even</th>
                    <th scope="col" className="px-4 py-3 font-mono text-[0.6875rem] font-normal uppercase tracking-[0.12em] text-muted">To pass in time</th>
                    <th scope="col" className="px-6 py-3 text-right font-mono text-[0.6875rem] font-normal uppercase tracking-[0.12em] text-muted">
                      Pass chance at {fmtNum(deferred.winRatePct, 0)}%
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rrTable.map((row) => {
                    const current = Math.abs(row.rr - deferred.rr) < 1e-9;
                    return (
                      <tr key={row.rr} className={`border-b border-line last:border-0 ${current ? "bg-ice/70" : ""}`}>
                        <th scope="row" className="px-6 py-3 font-semibold text-navy">
                          1:{row.rr}
                          {current && <span className="ml-2 rounded-full bg-navy px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-[0.1em] text-white">Yours</span>}
                        </th>
                        <td className="px-4 py-3 tabular-nums text-navy-soft">{fmtNum(row.breakeven, 1)}%</td>
                        <td className="px-4 py-3 tabular-nums text-navy">
                          {row.minWR === null ? "—" : row.minWR > 100 ? "Not reachable" : `${fmtNum(row.minWR, 1)}%`}
                        </td>
                        <td className="px-6 py-3 text-right font-semibold tabular-nums text-navy">{pct(row.pass, 0)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="wr-table-title" className="surface overflow-hidden">
            <h2 id="wr-table-title" className="px-6 pt-6 text-lg font-extrabold text-navy">
              Pass chance at other win rates
            </h2>
            <p className="px-6 pt-1 text-sm text-muted">At 1:{fmtNum(deferred.rr, 2)} R:R and your rules.</p>
            <ul className="mt-4 divide-y divide-line border-t border-line">
              {wrTable.map((row) => {
                const current = row.wr === deferred.winRatePct;
                return (
                  <li key={row.wr} className={`flex items-center justify-between px-6 py-3 text-sm ${current ? "bg-ice/70" : ""}`}>
                    <span className="font-semibold text-navy">
                      {fmtNum(row.wr, 0)}% win rate
                      {current && <span className="ml-2 rounded-full bg-navy px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-[0.1em] text-white">Yours</span>}
                    </span>
                    <span className="font-semibold tabular-nums text-navy">{pct(row.pass, 0)}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
