"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { accountCurrencies, instruments } from "@/config/tools";
import { calcLotSize, convert, fxPairPrice, pipValuePerLot, quoteToAccountRate } from "@/lib/trading-math";
import { Empty, fmtMoney, fmtNum, InstrumentOptions, num, NumberField, ResultsPanel, Segmented, SelectField, Stat } from "./fields";
import { RatesNote } from "./RatesNote";
import { useRates } from "./useRates";

const priceDigits = (quote: string) => (quote === "JPY" ? 3 : 5);

export function LotSizeCalculator() {
  const rates = useRates();
  const [account, setAccount] = useState<string>("USD");
  const [balance, setBalance] = useState("10000");
  const [riskMode, setRiskMode] = useState<"percent" | "amount">("percent");
  const [riskPercent, setRiskPercent] = useState("1");
  const [riskAmount, setRiskAmount] = useState("100");
  const [symbol, setSymbol] = useState("EURUSD");
  const [stopLoss, setStopLoss] = useState("20");
  const [takeProfit, setTakeProfit] = useState("");
  const [stopMode, setStopMode] = useState<"distance" | "price">("distance");
  const [entryPrice, setEntryPrice] = useState("");
  const [stopPrice, setStopPrice] = useState("");
  const [tpPrice, setTpPrice] = useState("");
  const [priceOverride, setPriceOverride] = useState<string | null>(null);
  const [crossOverride, setCrossOverride] = useState<string | null>(null);
  const [pipSizeOverride, setPipSizeOverride] = useState<string | null>(null);
  const [contractOverride, setContractOverride] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const inst = instruments.find((i) => i.symbol === symbol)!;
  const pipSize = pipSizeOverride !== null ? num(pipSizeOverride) : inst.pipSize;
  const contractSize = contractOverride !== null ? num(contractOverride) : inst.contractSize;

  // What conversion (if any) does this instrument need for this account?
  const needsPrice = inst.quote !== account && inst.base === account;
  const needsCross = inst.quote !== account && inst.base !== account;

  const defaultPrice = inst.kind === "forex" ? fxPairPrice(inst.base, inst.quote, rates.rates) : null;
  const defaultCross = convert(inst.quote, account, rates.rates);
  const priceStr = priceOverride ?? (defaultPrice ? defaultPrice.toFixed(priceDigits(inst.quote)) : "");
  const crossStr = crossOverride ?? (defaultCross ? defaultCross.toPrecision(6) : "");

  const q2a = quoteToAccountRate({ base: inst.base, quote: inst.quote, account, price: num(priceStr), crossRate: num(crossStr) });
  const pvLot = q2a ? pipValuePerLot(pipSize, contractSize, q2a) : NaN;

  // Stop and target can be typed as a distance, or worked out from price levels.
  const priceDistance = (a: string, b: string) => {
    const d = Math.abs(num(a) - num(b));
    return isFinite(d) && d > 0 && pipSize > 0 ? d / pipSize : NaN;
  };
  const slPips = stopMode === "distance" ? num(stopLoss) : priceDistance(entryPrice, stopPrice);
  const tpPips = stopMode === "distance" ? num(takeProfit) : priceDistance(entryPrice, tpPrice);

  const result = calcLotSize({
        balance: num(balance),
        riskMode,
        riskPercent: num(riskPercent),
        riskAmount: num(riskAmount),
        stopLoss: slPips,
        takeProfit: tpPips,
        pipValuePerLot: pvLot,
        contractSize,
        lotStep: 0.01,
      });

  const onSymbol = (s: string) => {
    setSymbol(s);
    setPriceOverride(null);
    setCrossOverride(null);
    setPipSizeOverride(null);
    setContractOverride(null);
  };

  const unit = inst.unit;
  const riskTooHigh = riskMode === "percent" && num(riskPercent) > 5;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
      <form className="surface space-y-6 p-6 sm:p-8" onSubmit={(e) => e.preventDefault()} aria-label="Lot size inputs">
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label="Account currency" value={account} onChange={(v) => { setAccount(v); setCrossOverride(null); }}>
            {accountCurrencies.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </SelectField>
          <NumberField label="Account balance" value={balance} onChange={setBalance} suffix={account} />
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-navy">Risk per trade</p>
            <Segmented
              label="Risk type"
              value={riskMode}
              onChange={setRiskMode}
              options={[
                { value: "percent", label: "% of balance" },
                { value: "amount", label: `Fixed ${account}` },
              ]}
            />
          </div>
          <div className="mt-3">
            {riskMode === "percent" ? (
              <NumberField
                label="Risk"
                value={riskPercent}
                onChange={setRiskPercent}
                suffix="%"
                invalid={riskTooHigh}
                hint={riskTooHigh ? "That's a lot of risk on one trade. Most traders risk 0.5–2%." : "Most traders risk 0.5–2% of their balance per trade."}
              />
            ) : (
              <NumberField label="Risk amount" value={riskAmount} onChange={setRiskAmount} suffix={account} />
            )}
          </div>
        </div>

        <SelectField label="Instrument" value={symbol} onChange={onSymbol}>
          <InstrumentOptions />
        </SelectField>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
            <p className="text-sm font-semibold text-navy">Stop loss entered as</p>
            <Segmented
              label="Stop loss entered as"
              value={stopMode}
              onChange={setStopMode}
              options={[
                { value: "distance", label: unit === "pip" ? "Pips" : "Points" },
                { value: "price", label: "Entry & stop price" },
              ]}
            />
          </div>
          {stopMode === "distance" ? (
            <>
              <NumberField label={`Stop loss (${unit}s)`} value={stopLoss} onChange={setStopLoss} suffix={unit === "pip" ? "pips" : "pts"} />
              <NumberField label={`Take profit (${unit}s, optional)`} value={takeProfit} onChange={setTakeProfit} suffix={unit === "pip" ? "pips" : "pts"} />
            </>
          ) : (
            <>
              <NumberField label="Entry price" value={entryPrice} onChange={setEntryPrice} placeholder="e.g. your planned entry" />
              <NumberField
                label="Stop loss price"
                value={stopPrice}
                onChange={setStopPrice}
                hint={isFinite(slPips) ? `${fmtNum(slPips, 1)} ${unit}s from entry` : undefined}
              />
              <NumberField
                label="Take profit price (optional)"
                value={tpPrice}
                onChange={setTpPrice}
                hint={isFinite(tpPips) && tpPrice ? `${fmtNum(tpPips, 1)} ${unit}s from entry` : undefined}
              />
            </>
          )}
        </div>

        {inst.pipOptions && (
          <SelectField label="Pip definition" value={String(pipSize)} onChange={(v) => setPipSizeOverride(v)} hint="Brokers and educators count gold pips differently. Pick the one you use.">
            {inst.pipOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </SelectField>
        )}

        {needsPrice && (
          <NumberField
            label={`${inst.symbol} price`}
            value={priceStr}
            onChange={setPriceOverride}
            hint={<>Needed to convert {inst.quote} into {account}. Use your broker&apos;s current price for an exact result.</>}
          />
        )}
        {needsCross && (
          <NumberField
            label={`Conversion rate: 1 ${inst.quote} = ? ${account}`}
            value={crossStr}
            onChange={setCrossOverride}
            hint={<>Your profit and loss on {inst.symbol} is in {inst.quote}, so it&apos;s converted into {account}.</>}
          />
        )}

        <div className="border-t border-line pt-5">
          <button type="button" onClick={() => setShowAdvanced((v) => !v)} aria-expanded={showAdvanced} className="text-sm font-semibold text-sky-deep hover:text-navy">
            {showAdvanced ? "Hide" : "Show"} contract settings
          </button>
          {showAdvanced && (
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <NumberField
                label="Contract size (1 lot)"
                value={contractOverride ?? String(inst.contractSize)}
                onChange={setContractOverride}
                hint={inst.kind === "index" || inst.kind === "crypto" ? "Varies by broker. Check your broker's contract specification." : "Units per standard lot."}
              />
              <NumberField label={`${unit === "pip" ? "Pip" : "Point"} size`} value={pipSizeOverride ?? String(inst.pipSize)} onChange={setPipSizeOverride} hint="Price move that counts as one pip/point." />
              {(priceOverride !== null || crossOverride !== null || pipSizeOverride !== null || contractOverride !== null) && (
                <button
                  type="button"
                  onClick={() => {
                    setPriceOverride(null);
                    setCrossOverride(null);
                    setPipSizeOverride(null);
                    setContractOverride(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-navy sm:col-span-2"
                >
                  <RotateCcw size={14} aria-hidden="true" /> Reset to defaults
                </button>
              )}
            </div>
          )}
        </div>
        {(needsPrice || needsCross) && <RatesNote state={rates} />}
      </form>

      <ResultsPanel title="Your position size">
        {result ? (
          <>
            <Stat
              big
              label="Lot size"
              value={`${fmtNum(result.lots, 2)} lots`}
              sub={`${fmtNum(result.units, 0)} units · ${fmtNum(result.lots * 10, 1)} mini · ${fmtNum(result.lots * 100, 0)} micro lots`}
            />
            <Stat
              label="Amount at risk"
              value={fmtMoney(result.actualRisk, account)}
              sub={`${fmtNum(result.actualRiskPercent, 2)}% of balance${Math.abs(result.actualRisk - result.riskAmount) > 0.005 ? ` (planned ${fmtMoney(result.riskAmount, account)}, rounded down to 0.01 lots)` : ""}`}
            />
            <Stat
              label={`Value per ${unit}`}
              value={fmtMoney(result.pipValueAtSize, account)}
              sub={`${fmtMoney(pvLot, account)} per ${unit} on 1 standard lot`}
            />
            {result.reward !== null && (
              <Stat label="Potential reward" value={fmtMoney(result.reward, account)} sub={`Risk-to-reward 1:${fmtNum(result.rr ?? 0, 2)}`} />
            )}
            {result.lots === 0 && (
              <p className="mt-2 rounded-2xl bg-peach/15 p-4 text-sm text-peach">
                Your risk is too small for this stop. The minimum position is 0.01 lots, which would risk {fmtMoney(0.01 * pvLot * slPips, account)}.
              </p>
            )}
            <p className="mt-4 text-xs leading-relaxed text-white/50">Exact size before rounding: {result.exactLots.toFixed(4)} lots.</p>
          </>
        ) : (
          <Empty>Enter your balance, risk and {stopMode === "price" ? "entry and stop prices" : "stop loss"}{needsPrice || needsCross ? ", plus the price or conversion rate," : ""} to see your lot size.</Empty>
        )}
      </ResultsPanel>
    </div>
  );
}
