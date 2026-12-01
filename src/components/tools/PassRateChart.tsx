"use client";

import { useId, useState } from "react";

type Point = { risk: number; pass: number };

/**
 * Single-series bar chart: pass rate at each risk level. One validated hue
 * (sky-deep, 4.9:1 on white); the selected risk level is marked with a direct
 * label rather than a second colour. Every bar has a hover/focus tooltip, and
 * the comparison table below acts as the data view.
 */
export function PassRateChart({ data, selected }: { data: Point[]; selected: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const titleId = useId();
  const W = 640;
  const H = 260;
  const pad = { t: 28, r: 12, b: 34, l: 40 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const slot = iw / data.length;
  const bw = Math.max(8, slot - 2 - 14);
  const y = (v: number) => pad.t + ih - v * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-labelledby={titleId}>
        <title id={titleId}>{`Pass rate by risk per trade: ${data.map((d) => `${d.risk}% risk, ${Math.round(d.pass * 100)}%`).join("; ")}`}</title>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#101D36" strokeOpacity={t === 0 ? 0.25 : 0.07} />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#55657f" fontFamily="var(--font-mono)">
              {Math.round(t * 100)}%
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = pad.l + i * slot + (slot - bw) / 2;
          const top = y(d.pass);
          const h = Math.max(0, pad.t + ih - top);
          const isSel = Math.abs(d.risk - selected) < 1e-9;
          const r = Math.min(4, h);
          return (
            <g
              key={d.risk}
              tabIndex={0}
              role="img"
              aria-label={`${d.risk}% risk: ${Math.round(d.pass * 100)}% pass rate`}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              className="cursor-default outline-none"
            >
              {/* Larger invisible hit target */}
              <rect x={pad.l + i * slot} y={pad.t} width={slot} height={ih} fill="transparent" />
              {h > 0 && (
                <path
                  d={`M${x},${pad.t + ih} V${top + r} Q${x},${top} ${x + r},${top} H${x + bw - r} Q${x + bw},${top} ${x + bw},${top + r} V${pad.t + ih} Z`}
                  fill="#1c76b3"
                  opacity={hover === null || hover === i ? 1 : 0.55}
                />
              )}
              <text x={x + bw / 2} y={H - 12} textAnchor="middle" fontSize="11" fill={isSel ? "#101D36" : "#55657f"} fontWeight={isSel ? 700 : 400} fontFamily="var(--font-mono)">
                {d.risk}%
              </text>
              {isSel && (
                <text x={x + bw / 2} y={top - 8} textAnchor="middle" fontSize="11" fontWeight={700} fill="#101D36">
                  Yours · {Math.round(d.pass * 100)}%
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-lg bg-navy px-3 py-2 text-xs text-white shadow-lg"
          style={{ left: `${((pad.l + hover * slot + slot / 2) / W) * 100}%`, top: 0 }}
          aria-hidden="true"
        >
          <span className="font-semibold">{data[hover].risk}% risk</span> · {Math.round(data[hover].pass * 100)}% pass rate
        </div>
      )}
      <figcaption className="mt-1 text-xs text-muted">Risk per trade in phase 1 (x-axis) against the chance of getting funded (y-axis).</figcaption>
    </figure>
  );
}
