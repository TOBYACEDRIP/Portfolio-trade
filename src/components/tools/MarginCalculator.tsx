"use client";

import { useState } from "react";
import { accountCurrencies, instruments, leverageOptions } from "@/config/tools";
import { calcMargin, convert, fxPairPrice, quoteToAccountRate } from "@/lib/trading-math";
import { Empty, fmtMoney, fmtNum, InstrumentOptions, num, NumberField, ResultsPanel, SelectField, Stat } from "./fields";
import { RatesNote } from "./RatesNote";
import { useRates } from "./useRates";

const priceDigits = (quote: string) => (quote === "JPY" ? 3 : 5);

function levelStatus(level: number) {
  if (level >= 300) return { label: "Comfortable", cls: "bg-sky/20 text-sky" };
  if (level >= 150) return { label: "Watch it", cls: "bg-peach/20 text-peach" };
  return { label: "Near margin call", cls: "bg-[#ff8a7a]/20 text-[#ffb3a8]" };
}

export function MarginCalculator() {
  const rates = useRates();
  const [account, setAccount] = useState<string>("USD");
  const [symbol, setSymbol] = useState("EURUSD");
  const [lots, setLots] = useState("1");
  const [leverage, setLeverage] = useState("100");
  const [equity, setEquity] = useState("10000");
  const [priceOverride, setPriceOverride] = useState<string | null>(null);
  const [crossOverride, setCrossOverride] = useState<string | null>(null);
  const [contractOverride, setContractOverride] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const inst = instruments.find((i) => i.symbol === symbol)!;
  const contractSize = contractOverride !== null ? num(contractOverride) : inst.contractSize;
  const defaultPrice = inst.kind === "forex" ? fxPairPrice(inst.base, inst.quote, rates.rates) : null;
  const defaultCross = convert(inst.quote, account, rates.rates);
  const priceStr = priceOverride ?? (defaultPrice ? defaultPrice.toFixed(priceDigits(inst.quote)) : "");
  const crossStr = crossOverride ?? (defaultCross ? defaultCross.toPrecision(6) : "");
  const needsCross = inst.quote !== account && inst.base !== account;

  const q2a = quoteToAccountRate({ base: inst.base, quote: inst.quote, account, price: num(priceStr), crossRate: num(crossStr) });

  const result = q2a
        ? calcMargin({ lots: num(lots), contractSize, price: num(priceStr), leverage: num(leverage), quoteToAccount: q2a, equity: num(equity) })
        : null;

  const onSymbol = (s: string) => {
    setSymbol(s);
    setPriceOverride(null);
    setCrossOverride(null);
    setContractOverride(null);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
      <form className="surface space-y-6 p-6 sm:p-8" onSubmit={(e) => e.preventDefault()} aria-label="Margin inputs">
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label="Account currency" value={account} onChange={(v) => { setAccount(v); setCrossOverride(null); }}>
            {accountCurrencies.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </SelectField>
          <SelectField label="Leverage" value={leverage} onChange={setLeverage}>
            {leverageOptions.map((l) => (
              <option key={l} value={l}>
                1:{l}
              </option>
            ))}
          </SelectField>
        </div>

        <SelectField label="Instrument" value={symbol} onChange={onSymbol}>
          <InstrumentOptions />
        </SelectField>

        <div className="grid gap-5 sm:grid-cols-2">
          <NumberField label="Position size" value={lots} onChange={setLots} suffix="lots" step="0.01" />
          <NumberField
            label={`${inst.symbol} price`}
            value={priceStr}
            onChange={setPriceOverride}
            placeholder={inst.kind === "forex" ? undefined : "Enter current price"}
            invalid={!priceStr}
            hint={inst.kind === "forex" ? "Pre-filled. Type your broker's price for an exact figure." : "Enter the current price from your broker."}
          />
        </div>

        {needsCross && (
          <NumberField
            label={`Conversion rate: 1 ${inst.quote} = ? ${account}`}
            value={crossStr}
            onChange={setCrossOverride}
            hint={<>{inst.symbol} is priced in {inst.quote}, so the margin is converted into {account}.</>}
          />
        )}

        <NumberField
          label="Account equity (optional)"
          value={equity}
          onChange={setEquity}
          suffix={account}
          hint="Adds free margin, margin level and the largest position you could open."
        />

        <div className="border-t border-line pt-5">
          <button type="button" onClick={() => setShowAdvanced((v) => !v)} aria-expanded={showAdvanced} className="text-sm font-semibold text-sky-deep hover:text-navy">
            {showAdvanced ? "Hide" : "Show"} contract settings
          </button>
          {showAdvanced && (
            <div className="mt-4 max-w-xs">
              <NumberField
                label="Contract size (1 lot)"
                value={contractOverride ?? String(inst.contractSize)}
                onChange={setContractOverride}
                hint={inst.kind === "index" || inst.kind === "crypto" ? "Varies by broker. Check your broker's contract specification." : "Units per standard lot."}
              />
            </div>
          )}
        </div>
        <RatesNote state={rates} />
      </form>

      <ResultsPanel title="Margin required">
        {result ? (
          <>
            <Stat big label="Required margin" value={fmtMoney(result.margin, account)} sub={`At 1:${leverage} leverage`} />
            <Stat label="Position value" value={fmtMoney(result.notional, account)} sub={`${fmtNum(num(lots) * contractSize, num(lots) * contractSize < 100 ? 2 : 0)} units of ${inst.base}`} />
            {result.freeMargin !== null && (
              <Stat
                label="Free margin after opening"
                value={fmtMoney(result.freeMargin, account)}
                sub={result.freeMargin < 0 ? "Not enough equity to open this position." : undefined}
              />
            )}
            {result.marginLevel !== null && (
              <div className="border-t border-white/10 py-4">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-white/55">Margin level</p>
                <div className="mt-1 flex flex-wrap items-center gap-3">
                  <p className="text-2xl font-extrabold tabular-nums text-white">{fmtNum(result.marginLevel, 0)}%</p>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${levelStatus(result.marginLevel).cls}`}>{levelStatus(result.marginLevel).label}</span>
                </div>
                <p className="mt-1 text-sm text-white/60">Equity ÷ used margin. Many brokers issue a margin call around 100% and close positions around 50%. Check your broker&apos;s levels.</p>
              </div>
            )}
            {result.maxLots !== null && <Stat label="Largest position your equity allows" value={`${fmtNum(result.maxLots, 2)} lots`} sub="If all of your equity were used as margin. Not a recommended size." />}
          </>
        ) : (
          <Empty>Enter a position size and price to see the margin required.</Empty>
        )}
      </ResultsPanel>
    </div>
  );
}
