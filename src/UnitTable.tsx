"use client";

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";

export type Unit = {
  id: string;
  /** e.g. "9B". */
  unit: string;
  floor: number;
  beds: number;
  /** Size in sq ft (or m²; set areaUnit). */
  area: number;
  /** Price as a number, for sorting and the filter. */
  price: number;
  status: "available" | "reserved" | "sold";
  /** e.g. "Lake", "South". */
  facing?: string;
  href?: string;
};

type Col = "unit" | "floor" | "beds" | "area" | "price";

type UnitTableProps = {
  units: Unit[];
  format?: (n: number) => string;
  areaUnit?: string;
  /** Start with only available units shown. */
  availableOnly?: boolean;
  accent?: string;
  labels?: {
    unit?: string;
    floor?: string;
    beds?: string;
    area?: string;
    price?: string;
    facing?: string;
    status?: string;
    all?: string;
    availableOnly?: string;
    count?: (n: number, total: number) => string;
    statuses?: Record<Unit["status"], string>;
    view?: string;
    none?: string;
  };
  className?: string;
  style?: CSSProperties;
};

const bdtShort = (n: number) => (n >= 1e7 ? `৳${(n / 1e7).toFixed(2)}Cr` : `৳${(n / 1e5).toFixed(0)}L`);

/**
 * An availability table for a project: filter by bedrooms and status, sort by any column, and the rows glide
 * to their new places instead of jumping.
 */
export default function UnitTable({ units, format = bdtShort, areaUnit = "sq ft", availableOnly = false, accent = "#3b82f6", labels = {}, className = "", style }: UnitTableProps) {
  const L = {
    unit: "Unit",
    floor: "Floor",
    beds: "Beds",
    area: "Size",
    price: "Price",
    facing: "Facing",
    status: "Status",
    all: "All",
    availableOnly: "Available only",
    count: (n: number, t: number) => `${n} of ${t} units`,
    statuses: { available: "Available", reserved: "Reserved", sold: "Sold" },
    view: "View",
    none: "No units match. Try another bedroom count.",
    ...labels,
  };
  const bedOptions = useMemo(() => Array.from(new Set(units.map((u) => u.beds))).sort((a, b) => a - b), [units]);
  const [beds, setBeds] = useState<number | null>(null);
  const [only, setOnly] = useState(availableOnly);
  const [sort, setSort] = useState<{ col: Col; dir: 1 | -1 }>({ col: "floor", dir: -1 });
  const body = useRef<HTMLTableSectionElement>(null);
  const before = useRef<Map<string, number> | null>(null);

  const rows = useMemo(() => {
    const r = units.filter((u) => (beds == null || u.beds === beds) && (!only || u.status === "available"));
    const key = (u: Unit) => (sort.col === "unit" ? u.unit : u[sort.col]);
    return r.sort((a, b) => {
      const x = key(a), y = key(b);
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
    });
  }, [units, beds, only, sort]);

  const snap = () => {
    const m = new Map<string, number>();
    body.current?.querySelectorAll<HTMLElement>("tr[data-id]").forEach((tr) => m.set(tr.dataset.id!, tr.getBoundingClientRect().top));
    before.current = m;
  };

  useLayoutEffect(() => {
    const prev = before.current;
    before.current = null;
    if (!prev || !body.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    body.current.querySelectorAll<HTMLElement>("tr[data-id]").forEach((tr, i) => {
      const was = prev.get(tr.dataset.id!), now = tr.getBoundingClientRect().top;
      if (was == null) tr.animate([{ opacity: 0, transform: "translateX(-16px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: Math.min(i, 12) * 25, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
      else if (was !== now) tr.animate([{ transform: `translateY(${was - now}px)` }, { transform: "none" }], { duration: 480, easing: "cubic-bezier(.22,1,.36,1)" });
    });
  }, [rows]);

  const head = (col: Col, label: string) => {
    const on = sort.col === col;
    return (
      <th scope="col" aria-sort={on ? (sort.dir > 0 ? "ascending" : "descending") : "none"}>
        <button
          type="button"
          onClick={() => {
            snap();
            setSort((s) => ({ col, dir: s.col === col ? ((-s.dir) as 1 | -1) : col === "price" || col === "area" ? 1 : -1 }));
          }}
        >
          {label}
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" style={{ opacity: on ? 1 : 0.3, transform: on && sort.dir > 0 ? "rotate(180deg)" : undefined }}>
            <path d="M2 3.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
      </th>
    );
  };

  return (
    <div className={className} data-ab-ut="" style={{ ["--ab-ut" as string]: accent, ...style }}>
      <style href="animbits-unit-table" precedence="animbits">
        {`[data-ab-ut] .ab-ut-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin-bottom:14px}
[data-ab-ut] .ab-ut-chip{all:unset;font-size:14px;font-weight:600;padding:8px 14px;border-radius:99px;border:1px solid rgba(127,127,127,.3);cursor:pointer;transition:background .2s,border-color .2s,color .2s}
[data-ab-ut] .ab-ut-chip[aria-pressed=true]{background:var(--ab-ut);border-color:var(--ab-ut);color:#fff}
[data-ab-ut] .ab-ut-chip:focus-visible,[data-ab-ut] th button:focus-visible,[data-ab-ut] a:focus-visible{outline:2px solid var(--ab-ut);outline-offset:2px}
[data-ab-ut] .ab-ut-toggle{display:inline-flex;align-items:center;gap:8px;font-size:14px;cursor:pointer;margin-left:auto}
[data-ab-ut] .ab-ut-toggle input{appearance:none;width:38px;height:22px;border-radius:22px;background:rgba(127,127,127,.35);position:relative;cursor:pointer;transition:background .25s;margin:0}
[data-ab-ut] .ab-ut-toggle input::after{content:"";position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .3s cubic-bezier(.34,1.56,.64,1)}
[data-ab-ut] .ab-ut-toggle input:checked{background:var(--ab-ut)}
[data-ab-ut] .ab-ut-toggle input:checked::after{transform:translateX(16px)}
[data-ab-ut] .ab-ut-count{font-size:13px;opacity:.7;font-variant-numeric:tabular-nums}
[data-ab-ut] .ab-ut-wrap{overflow-x:auto;border-radius:14px;border:1px solid rgba(127,127,127,.2)}
[data-ab-ut] table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
[data-ab-ut] th{text-align:left;font-weight:600;padding:0;background:rgba(127,127,127,.08);white-space:nowrap}
[data-ab-ut] th button{all:unset;display:inline-flex;gap:6px;align-items:center;padding:12px 14px;cursor:pointer}
[data-ab-ut] th:not(:has(button)){padding:12px 14px}
[data-ab-ut] td{padding:12px 14px;border-top:1px solid rgba(127,127,127,.14);white-space:nowrap}
[data-ab-ut] tbody tr{transition:background .2s;position:relative}
[data-ab-ut] tbody tr:hover{background:rgba(127,127,127,.07)}
[data-ab-ut] tr[data-status=sold] td{opacity:.45}
[data-ab-ut] .ab-ut-pill{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;padding:4px 10px;border-radius:99px}
[data-ab-ut] .ab-ut-pill::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
[data-ab-ut] .ab-ut-pill[data-s=available]{color:#16a34a;background:rgba(22,163,74,.12)}
[data-ab-ut] .ab-ut-pill[data-s=reserved]{color:#d97706;background:rgba(217,119,6,.12)}
[data-ab-ut] .ab-ut-pill[data-s=sold]{color:#9ca3af;background:rgba(156,163,175,.14)}
[data-ab-ut] td a{color:inherit;font-weight:600;text-decoration:none;border-bottom:1.5px solid var(--ab-ut)}
[data-ab-ut] .ab-ut-none td{text-align:center;opacity:.7;padding:28px}
@media (prefers-reduced-motion:reduce){[data-ab-ut] .ab-ut-toggle input::after{transition:none}}`}
      </style>
      <div className="ab-ut-bar">
        <button type="button" className="ab-ut-chip" aria-pressed={beds == null} onClick={() => (snap(), setBeds(null))}>
          {L.all}
        </button>
        {bedOptions.map((b) => (
          <button key={b} type="button" className="ab-ut-chip" aria-pressed={beds === b} onClick={() => (snap(), setBeds(beds === b ? null : b))}>
            {b} {L.beds.toLowerCase()}
          </button>
        ))}
        <label className="ab-ut-toggle">
          <input type="checkbox" checked={only} onChange={(e) => (snap(), setOnly(e.target.checked))} />
          {L.availableOnly}
        </label>
        <span className="ab-ut-count" aria-live="polite">
          {L.count(rows.length, units.length)}
        </span>
      </div>
      <div className="ab-ut-wrap">
        <table>
          <thead>
            <tr>
              {head("unit", L.unit)}
              {head("floor", L.floor)}
              {head("beds", L.beds)}
              {head("area", L.area)}
              <th scope="col">{L.facing}</th>
              {head("price", L.price)}
              <th scope="col">{L.status}</th>
              <th scope="col"><span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)" }}>{L.view}</span></th>
            </tr>
          </thead>
          <tbody ref={body}>
            {rows.map((u) => (
              <tr key={u.id} data-id={u.id} data-status={u.status}>
                <td><b>{u.unit}</b></td>
                <td>{u.floor}</td>
                <td>{u.beds}</td>
                <td>{u.area.toLocaleString("en-IN")} {areaUnit}</td>
                <td>{u.facing ?? "—"}</td>
                <td><b>{u.status === "sold" ? "—" : format(u.price)}</b></td>
                <td><span className="ab-ut-pill" data-s={u.status}>{L.statuses[u.status]}</span></td>
                <td>{u.href && u.status !== "sold" ? <a href={u.href}>{L.view}</a> : null}</td>
              </tr>
            ))}
            {!rows.length ? (
              <tr className="ab-ut-none">
                <td colSpan={8}>{L.none}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
