"use client";

/**
 * Lightweight SVG charts for the Admin dashboard (no chart library).
 * - Single-series charts use the brand blue only; identity comes from the card title.
 * - Every chart has a hover layer and a screen-reader data table.
 */
import React, { useId, useMemo, useRef, useState } from "react";
import { cx } from "./ui";

const BRAND = "#245FD4";
const GRID = "#EEF1F6";
const AXIS_TEXT = "#94A3B8";

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function niceMax(v: number) {
  if (v <= 4) return 4;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

function SrTable({ caption, rows }: { caption: string; rows: [string, number][] }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Label</th>
          <th scope="col">Value</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([l, v]) => (
          <tr key={l}>
            <td>{l}</td>
            <td>{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Daily series as an area + 2px line, with a crosshair tooltip. */
export function AreaChart({ data, label, height = 220 }: { data: { date: string; count: number }[]; label: string; height?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const gradId = useId();
  const W = 640;
  const H = height;
  const pad = { top: 12, right: 12, bottom: 26, left: 32 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const max = niceMax(Math.max(0, ...data.map((d) => d.count)));
  const x = (i: number) => pad.left + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => pad.top + innerH - (v / max) * innerH;

  const { line, area } = useMemo(() => {
    if (data.length === 0) return { line: "", area: "" };
    const pts = data.map((d, i) => `${x(i).toFixed(1)},${y(d.count).toFixed(1)}`);
    const l = `M${pts.join("L")}`;
    const a = `${l}L${x(data.length - 1).toFixed(1)},${pad.top + innerH}L${x(0).toFixed(1)},${pad.top + innerH}Z`;
    return { line: l, area: a };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, max]);

  const ticks = [0, max / 2, max];
  const labelEvery = Math.max(1, Math.ceil(data.length / 6));
  const total = data.reduce((s, d) => s + d.count, 0);

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect || data.length === 0) return;
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.round(((px - pad.left) / innerW) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, i)));
  }

  const h = hover !== null ? data[hover] : null;

  return (
    <div className="relative">
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full touch-none select-none"
        role="img"
        aria-label={`${label}: ${total} in the last ${data.length} days`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={BRAND} stopOpacity="0.18" />
            <stop offset="100%" stopColor={BRAND} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth="1" />
            <text x={pad.left - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill={AXIS_TEXT} className="font-body tabular-nums">
              {Math.round(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) =>
          i % labelEvery === 0 || i === data.length - 1 ? (
            <text key={d.date} x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fill={AXIS_TEXT} className="font-body">
              {shortDate.format(new Date(d.date))}
            </text>
          ) : null
        )}
        <path d={area} fill={`url(#${gradId})`} />
        <path d={line} fill="none" stroke={BRAND} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {h && hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + innerH} stroke="#94A3B8" strokeDasharray="3 3" strokeWidth="1" />
            <circle cx={x(hover)} cy={y(h.count)} r="5" fill={BRAND} stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </svg>
      {h && hover !== null && (
        <div
          className="pointer-events-none absolute top-2 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#101B30] px-2.5 py-1.5 font-body text-xs text-white shadow-lg"
          style={{ left: `${(x(hover) / W) * 100}%` }}
        >
          <span className="text-white/70">{shortDate.format(new Date(h.date))}</span>
          <span className="ml-2 font-semibold tabular-nums">{h.count}</span>
        </div>
      )}
      <SrTable caption={label} rows={data.map((d) => [d.date, d.count])} />
    </div>
  );
}

/** Horizontal bars, one hue, value labels in text ink. */
export function BarList({ data, label, formatLabel = (s) => s, emptyText = "No data yet" }: { data: { name: string; value: number }[]; label: string; formatLabel?: (s: string) => string; emptyText?: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  if (data.length === 0 || data.every((d) => d.value === 0)) {
    return <p className="py-6 text-center font-body text-xs text-[#94A3B8]">{emptyText}</p>;
  }
  return (
    <div role="img" aria-label={label}>
      <ul className="flex flex-col gap-3" aria-hidden="true">
        {data.map((d) => (
          <li key={d.name} onPointerEnter={() => setHover(d.name)} onPointerLeave={() => setHover(null)} className="group">
            <div className="mb-1 flex items-baseline justify-between gap-3 font-body text-xs">
              <span className={cx("truncate", hover === d.name ? "font-semibold text-[#101B30]" : "text-[#475569]")}>{formatLabel(d.name)}</span>
              <span className="font-semibold tabular-nums text-[#101B30]">{d.value.toLocaleString()}</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#F1F4F9]">
              <div
                className="h-2 rounded-full transition-[opacity,width] duration-300"
                style={{ width: `${Math.max(2, (d.value / max) * 100)}%`, background: BRAND, opacity: hover && hover !== d.name ? 0.45 : 1 }}
              />
            </div>
          </li>
        ))}
      </ul>
      <SrTable caption={label} rows={data.map((d) => [formatLabel(d.name), d.value])} />
    </div>
  );
}

/**
 * Two-part proportion bar (e.g. Free vs Pro). Colours validated for CVD separation;
 * the lighter segment is below 3:1 contrast, so every segment carries a visible text label.
 */
export function SplitBar({ data, label }: { data: { name: string; value: number }[]; label: string }) {
  const colors = ["#245FD4", "#449AFA"];
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div role="img" aria-label={`${label}: ${data.map((d) => `${d.name} ${d.value}`).join(", ")}`}>
      <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-full bg-[#F1F4F9]" aria-hidden="true">
        {total > 0 &&
          data.map((d, i) =>
            d.value > 0 ? (
              <div key={d.name} title={`${d.name}: ${d.value}`} style={{ width: `${(d.value / total) * 100}%`, background: colors[i % colors.length] }} className="h-full" />
            ) : null
          )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2" aria-hidden="true">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2 font-body text-xs text-[#475569]">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: colors[i % colors.length] }} />
            {d.name}
            <span className="font-semibold tabular-nums text-[#101B30]">{d.value.toLocaleString()}</span>
            <span className="tabular-nums text-[#94A3B8]">{total ? Math.round((d.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
      <SrTable caption={label} rows={data.map((d) => [d.name, d.value])} />
    </div>
  );
}
