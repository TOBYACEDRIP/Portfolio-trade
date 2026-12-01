"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { propPresets, riskSweep } from "@/config/tools";
import { fundingEconomics, propStats, simulateChallenge, type ChallengeInput } from "@/lib/trading-math";
import { Empty, fmtMoney, fmtNum, num, NumberField, ResultsPanel, Segmented, SelectField, Stat } from "./fields";
import { PassRateChart } from "./PassRateChart";

const accountSizes = [5_000, 10_000, 25_000, 50_000, 100_000, 200_000];
const rrRows = [1, 1.5, 2, 2.5, 3];

const pct = (v: number, d = 1) => `${fmtNum(v * 100, d)}%`;
const th = "px-4 py-3 font-mono text-[0.6875rem] font-normal uppercase tracking-[0.12em] text-muted";

function YoursBadge() {
  return <span className="ml-2 rounded-full bg-navy px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-[0.1em] text-white">Yours</span>;
}

export function PropFirmCalculator() {
  const [preset, setPreset] = useState<string>("two-step");
  const [phases, setPhases] = useState<"1" | "2">("2");
  const [accountSize, setAccountSize] = useState("100000");
  const [fee, setFee] = useState("500");
  const [split, setSplit] = useState("80");
  const [target, setTarget] = useState("8");
  const [target2, setTarget2] = useState("5");
  const [maxDD, setMaxDD] = useState("10");
  const [maxDD2, setMaxDD2] = useState("10");
  const [dailyDD, setDailyDD] = useState("5");
  const [trailing, setTrailing] = useState<"static" | "trailing">("static");
  const [risk, setRisk] = useState("1");
  const [risk2, setRisk2] = useState("1");
  const [compounding, setCompounding] = useState<"start" | "current">("start");
  const [rr, setRr] = useState("2");
  const [winRate, setWinRate] = useState("45");
  const [tradesPerDay, setTradesPerDay] = useState("2");
  const [days, setDays] = useState("0");

  const applyPreset = (id: string) => {
    setPreset(id);
    const p = propPresets.find((x) => x.id === id);
    if (!p || id === "custom") return;
    setPhases(String(p.phases) as "1" | "2");
    setTarget(String(p.target));
    setTarget2(String(p.target2));
    setMaxDD(String(p.maxDD));
    setMaxDD2(String(p.maxDD2));
    setDailyDD(String(p.dailyDD));
    setTrailing(p.trailing ? "trailing" : "static");
  };
  const edit = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setPreset("custom");
  };

  const twoPhase = phases === "2";

  const input: ChallengeInput | null = useMemo(() => {
    const i: ChallengeInput = {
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
      phases: twoPhase ? 2 : 1,
      phase2: twoPhase ? { targetPct: num(target2), maxDDPct: num(maxDD2), riskPct: num(risk2) } : undefined,
      compounding: compounding === "current",
    };
    const p2ok = !twoPhase || (i.phase2!.targetPct > 0 && i.phase2!.maxDDPct > 0 && i.phase2!.riskPct > 0);
    const valid = i.accountSize > 0 && i.targetPct > 0 && i.maxDDPct > 0 && i.riskPct > 0 && i.rr > 0 && i.winRatePct >= 0 && i.winRatePct <= 100 && p2ok;
    return valid ? i : null;
  }, [accountSize, target, maxDD, dailyDD, trailing, risk, rr, winRate, tradesPerDay, days, twoPhase, target2, maxDD2, risk2, compounding]);

  const feeN = num(fee) || 0;
  const splitN = num(split) || 0;

  // Heavy simulations run on the deferred value so typing stays smooth.
  const deferred = useDeferredValue(input);
  const stats = useMemo(() => (input ? propStats(input) : null), [input]);
  const sim = useMemo(() => (deferred ? simulateChallenge(deferred, 10_000) : null), [deferred]);
  const econ = useMemo(() => (sim && deferred ? fundingEconomics(sim, feeN, deferred.accountSize, splitN) : null), [sim, deferred, feeN, splitN]);

  const sweep = useMemo(() => {
    if (!deferred) return [];
    const levels = [...new Set([...riskSweep, deferred.riskPct])].sort((a, b) => a - b);
    return levels.map((r) => {
      const s = simulateChallenge({ ...deferred, riskPct: r }, 3_000);
      return { risk: r, sim: s, econ: fundingEconomics(s, feeN, deferred.accountSize, splitN) };
    });
  }, [deferred, feeN, splitN]);

  const rrTable = useMemo(
    () =>
      deferred
        ? rrRows.map((r) => {
            const i = { ...deferred, rr: r };
            return { rr: r, breakeven: propStats(i).breakevenWinRate, minWR: propStats(i).minWinRateForBudget, pass: simulateChallenge(i, 3_000).passRate };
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
            .map((w) => ({ wr: w, pass: simulateChallenge({ ...deferred, winRatePct: w }, 3_000).passRate }))
        : [],
    [deferred],
  );

  const budget = input?.maxTrades ?? 0;
  const acct = num(accountSize);
  const bestRisk = sweep.length ? sweep.reduce((best, r) => ((r.econ.expectedCost ?? Infinity) < (best.econ.expectedCost ?? Infinity) ? r : best), sweep[0]) : null;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
        <form className="surface space-y-7 p-6 sm:p-8" onSubmit={(e) => e.preventDefault()} aria-label="Prop firm challenge inputs">
          {/* Challenge rules */}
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

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-navy">Challenge type</p>
              <Segmented
                label="Challenge type"
                value={phases}
                onChange={(v) => {
                  setPhases(v);
                  setPreset("custom");
                }}
                options={[
                  { value: "1", label: "1 phase" },
                  { value: "2", label: "2 phases" },
                ]}
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField label="Account size" value={accountSize} onChange={setAccountSize}>
                {accountSizes.map((a) => (
                  <option key={a} value={a}>
                    {fmtMoney(a, "USD", 0)}
                  </option>
                ))}
              </SelectField>
              <NumberField label="Challenge fee" value={fee} onChange={setFee} prefix="$" hint="What you pay per attempt." />
              <NumberField label={twoPhase ? "Profit target · phase 1" : "Profit target"} value={target} onChange={edit(setTarget)} suffix="%" />
              <NumberField label={twoPhase ? "Max drawdown · phase 1" : "Max drawdown"} value={maxDD} onChange={edit(setMaxDD)} suffix="%" />
              {twoPhase && (
                <>
                  <NumberField label="Profit target · phase 2" value={target2} onChange={edit(setTarget2)} suffix="%" />
                  <NumberField label="Max drawdown · phase 2" value={maxDD2} onChange={edit(setMaxDD2)} suffix="%" />
                </>
              )}
              <NumberField label="Daily loss limit" value={dailyDD} onChange={edit(setDailyDD)} suffix="%" hint="Set 0 if there's no daily limit." />
              <NumberField label="Profit split (funded)" value={split} onChange={setSplit} suffix="%" hint="Your share of funded profits." />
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

          {/* Trading */}
          <fieldset className="space-y-5 border-t border-line pt-6">
            <legend className="eyebrow pt-6 text-sky-deep!">Your trading</legend>
            <div className="grid gap-5 sm:grid-cols-2">
              <NumberField label="Win rate" value={winRate} onChange={setWinRate} suffix="%" hint="Use backtested results over many trades, not a hopeful guess." />
              <NumberField label="Reward : risk" value={rr} onChange={setRr} prefix="1:" />
              <NumberField label={twoPhase ? "Risk per trade · phase 1" : "Risk per trade"} value={risk} onChange={setRisk} suffix="%" />
              {twoPhase && <NumberField label="Risk per trade · phase 2" value={risk2} onChange={setRisk2} suffix="%" />}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-navy">Risk based on</p>
              <Segmented
                label="Risk based on"
                value={compounding}
                onChange={setCompounding}
                options={[
                  { value: "start", label: "Starting balance" },
                  { value: "current", label: "Current balance" },
                ]}
              />
            </div>
            <p className="-mt-2 text-xs text-muted">Current balance means your risk shrinks after losses and grows after wins.</p>
            <div className="grid gap-5 sm:grid-cols-2">
              <NumberField label="Trades per day" value={tradesPerDay} onChange={setTradesPerDay} />
              <NumberField label="Trading days per phase" value={days} onChange={setDays} hint="0 = no time limit." />
            </div>
          </fieldset>
        </form>

        <ResultsPanel title="Your challenge">
          {input && stats && sim && econ ? (
            <>
              <Stat
                big
                label={twoPhase ? "Chance of getting funded" : "Chance of passing"}
                value={pct(sim.passRate, 0)}
                sub={
                  twoPhase
                    ? `Per attempt · ${pct(sim.phase1Rate, 0)} pass phase 1, ${sim.phase1Rate > 0 ? pct(sim.passRate / sim.phase1Rate, 0) : "0%"} of those pass phase 2`
                    : `Per attempt · from ${fmtNum(sim.runs, 0)} simulated challenges`
                }
              />
              {sim.passRate > 0 && (
                <>
                  <Stat
                    label="Attempts to budget for"
                    value={`${econ.attempts90} attempt${econ.attempts90 === 1 ? "" : "s"}`}
                    sub={`For a 90% chance of getting funded · ${fmtNum(econ.expectedAttempts ?? 0, 1)} on average`}
                  />
                  {feeN > 0 && (
                    <Stat
                      label="Cost to get funded"
                      value={fmtMoney(econ.budget90 ?? 0, "USD", 0)}
                      sub={`Budget this much to be 90% safe · ${fmtMoney(econ.expectedCost ?? 0, "USD", 0)} on average`}
                    />
                  )}
                  <Stat
                    label="Trades to get funded"
                    value={`~${fmtNum(econ.expectedTradesToFund ?? 0, 0)} trades`}
                    sub={`Across all attempts · a passing attempt takes ~${fmtNum(sim.avgTradesPass ?? 0, 0)}`}
                  />
                </>
              )}
              <Stat
                label={budget > 0 ? `Win rate needed in ${budget} trades` : "Break-even win rate"}
                value={
                  budget > 0 && stats.minWinRateForBudget !== null
                    ? stats.minWinRateForBudget > 100
                      ? "Not reachable"
                      : `${fmtNum(stats.minWinRateForBudget, 1)}%`
                    : `${fmtNum(stats.breakevenWinRate, 1)}%`
                }
                sub={`At 1:${fmtNum(input.rr, 2)} R:R · ${fmtNum(stats.rNeeded, 1)}R needed for the ${twoPhase ? "phase 1 " : ""}target`}
              />
              <Stat
                label="Room for losing streaks"
                value={`${stats.lossesToMaxDD} losses in a row`}
                sub={`reaches the max drawdown${stats.lossesToDailyDD !== null ? ` · ${stats.lossesToDailyDD} in one day hits the daily limit` : ""}`}
              />
              {econ.breakEvenReturnPct !== null && (
                <p className="mt-2 rounded-2xl bg-white/[0.06] p-4 text-sm text-white/80">
                  <span className="font-semibold text-white">Break-even:</span> you&apos;d need about{" "}
                  <span className="font-semibold text-sky">{fmtNum(econ.breakEvenReturnPct, 2)}%</span> on the funded {fmtMoney(acct, "USD", 0)} account, at a {fmtNum(splitN, 0)}% split, to
                  earn back the {fmtMoney(econ.budget90 ?? 0, "USD", 0)} challenge budget.
                </p>
              )}
              <div className="mt-2 border-t border-white/10 pt-4">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-white/55">How attempts ended</p>
                <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  <dt className="text-white/65">Funded</dt>
                  <dd className="text-right font-semibold tabular-nums text-sky">{pct(sim.passRate)}</dd>
                  <dt className="text-white/65">Hit max drawdown</dt>
                  <dd className="text-right font-semibold tabular-nums text-white">{pct(sim.failMaxDD)}</dd>
                  <dt className="text-white/65">Hit daily limit</dt>
                  <dd className="text-right font-semibold tabular-nums text-white">{pct(sim.failDaily)}</dd>
                  <dt className="text-white/65">Ran out of time</dt>
                  <dd className="text-right font-semibold tabular-nums text-white">{pct(sim.outOfTrades)}</dd>
                  <dt className="text-white/65">5+ failed attempts in a row</dt>
                  <dd className="text-right font-semibold tabular-nums text-white">{pct(econ.riskOf5Fails)}</dd>
                </dl>
              </div>
              {stats.expectancyR <= 0 && (
                <p className="mt-4 rounded-2xl bg-peach/15 p-4 text-sm text-peach">
                  At this win rate and R:R your expected result per trade is negative ({fmtNum(stats.expectancyR, 2)}R). Over time this strategy loses, so risk management alone can&apos;t make it pass reliably.
                </p>
              )}
            </>
          ) : (
            <Empty>Enter your challenge rules and trading numbers to see your odds.</Empty>
          )}
        </ResultsPanel>
      </div>

      {/* Risk comparison */}
      {deferred && sweep.length > 0 && (
        <section aria-labelledby="risk-sweep-title" className="surface overflow-hidden">
          <div className="flex flex-col justify-between gap-3 px-6 pt-6 sm:flex-row sm:items-end">
            <div>
              <h2 id="risk-sweep-title" className="text-lg font-extrabold text-navy">
                Find your best risk per trade
              </h2>
              <p className="pt-1 text-sm text-muted">
                Every risk level from 0.5% to 5%{twoPhase ? ` in phase 1 (phase 2 stays at ${fmtNum(deferred.phase2?.riskPct ?? 0, 2)}%)` : ""}, using all your other settings.
              </p>
            </div>
            {bestRisk && feeN > 0 && bestRisk.econ.expectedCost !== null && (
              <p className="rounded-full bg-ice px-3.5 py-1.5 text-xs font-semibold text-sky-deep">
                Lowest expected cost: {bestRisk.risk}% risk ({fmtMoney(bestRisk.econ.expectedCost, "USD", 0)})
              </p>
            )}
          </div>
          <div className="px-4 pt-4 sm:px-6">
            <PassRateChart data={sweep.map((r) => ({ risk: r.risk, pass: r.sim.passRate }))} selected={deferred.riskPct} />
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <caption className="sr-only">Results at each risk level</caption>
              <thead>
                <tr className="border-y border-line bg-canvas">
                  <th scope="col" className={`${th} pl-6`}>Risk</th>
                  <th scope="col" className={th}>Pass rate</th>
                  <th scope="col" className={th}>Trades per pass</th>
                  <th scope="col" className={th}>Trades to fund</th>
                  {feeN > 0 && <th scope="col" className={th}>Expected cost</th>}
                  {feeN > 0 && <th scope="col" className={th}>Budget (90%)</th>}
                  <th scope="col" className={`${th} pr-6 text-right`}>5+ fails in a row</th>
                </tr>
              </thead>
              <tbody>
                {sweep.map((r) => {
                  const current = Math.abs(r.risk - deferred.riskPct) < 1e-9;
                  return (
                    <tr key={r.risk} className={`border-b border-line last:border-0 ${current ? "bg-ice/70" : ""}`}>
                      <th scope="row" className="py-3 pl-6 pr-4 font-semibold text-navy">
                        {fmtNum(r.risk, r.risk % 1 ? 1 : 0)}%{current && <YoursBadge />}
                      </th>
                      <td className="px-4 py-3 font-semibold tabular-nums text-navy">{pct(r.sim.passRate)}</td>
                      <td className="px-4 py-3 tabular-nums text-navy-soft">{r.sim.avgTradesPass ? fmtNum(r.sim.avgTradesPass, 0) : "—"}</td>
                      <td className="px-4 py-3 tabular-nums text-navy-soft">{r.econ.expectedTradesToFund !== null ? fmtNum(r.econ.expectedTradesToFund, 0) : "—"}</td>
                      {feeN > 0 && <td className="px-4 py-3 tabular-nums text-navy-soft">{r.econ.expectedCost !== null ? fmtMoney(r.econ.expectedCost, "USD", 0) : "—"}</td>}
                      {feeN > 0 && <td className="px-4 py-3 tabular-nums text-navy">{r.econ.budget90 !== null ? fmtMoney(r.econ.budget90, "USD", 0) : "—"}</td>}
                      <td className="py-3 pl-4 pr-6 text-right tabular-nums text-navy-soft">{pct(r.econ.riskOf5Fails, 0)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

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
                    <th scope="col" className={`${th} pl-6`}>R:R</th>
                    <th scope="col" className={th}>Break-even</th>
                    <th scope="col" className={th}>{budget > 0 ? "To pass in time" : "Edge"}</th>
                    <th scope="col" className={`${th} pr-6 text-right`}>Chance at {fmtNum(deferred.winRatePct, 0)}%</th>
                  </tr>
                </thead>
                <tbody>
                  {rrTable.map((row) => {
                    const current = Math.abs(row.rr - deferred.rr) < 1e-9;
                    const edge = deferred.winRatePct - row.breakeven;
                    return (
                      <tr key={row.rr} className={`border-b border-line last:border-0 ${current ? "bg-ice/70" : ""}`}>
                        <th scope="row" className="py-3 pl-6 pr-4 font-semibold text-navy">
                          1:{row.rr}
                          {current && <YoursBadge />}
                        </th>
                        <td className="px-4 py-3 tabular-nums text-navy-soft">{fmtNum(row.breakeven, 1)}%</td>
                        <td className="px-4 py-3 tabular-nums text-navy">
                          {budget > 0
                            ? row.minWR === null
                              ? "—"
                              : row.minWR > 100
                                ? "Not reachable"
                                : `${fmtNum(row.minWR, 1)}%`
                            : `${edge >= 0 ? "+" : ""}${fmtNum(edge, 1)} pts`}
                        </td>
                        <td className="py-3 pl-4 pr-6 text-right font-semibold tabular-nums text-navy">{pct(row.pass, 0)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="wr-table-title" className="surface overflow-hidden">
            <h2 id="wr-table-title" className="px-6 pt-6 text-lg font-extrabold text-navy">
              Chance at other win rates
            </h2>
            <p className="px-6 pt-1 text-sm text-muted">At 1:{fmtNum(deferred.rr, 2)} R:R and your rules.</p>
            <ul className="mt-4 divide-y divide-line border-t border-line">
              {wrTable.map((row) => {
                const current = row.wr === deferred.winRatePct;
                return (
                  <li key={row.wr} className={`flex items-center justify-between px-6 py-3 text-sm ${current ? "bg-ice/70" : ""}`}>
                    <span className="font-semibold text-navy">
                      {fmtNum(row.wr, 0)}% win rate
                      {current && <YoursBadge />}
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
