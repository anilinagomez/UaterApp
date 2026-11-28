import { Fragment, useEffect, useState, type ReactNode } from "react";
import "./techDetails.css";
import { Disclosure, useStore } from "./core";
import { SegmentedControl } from "../design-system/charts";
import { actualFor, detailRoute, options, seriesFor, sigDigits, sigMeta, sigUnit, type Signal } from "./Features";
import { ECO_REF_CFS, buildPoints, fmtDate, periodLabel, rangeText } from "./period";
import { bandOf, measurementFor, watershedOf } from "../data/conditions";
import { ChartCard, ChartGrid, ChartShell, DataActions, DateCursor, InteractionHint, ModeControl, SelectedMarker, SelectedSummary, SeriesLabel, PlotHeader, UNIT_FULL, UNIT_SHORT, COND_TEXT, TypicalMarker, TYPICAL_GUTTER, GUTTER_L, GUTTER_R, GUTTER_R_DUAL, linePts, Takeaway, XAxisLabels, YAxisLabels, ct, gapPath, niceMax, selectionHandlers, useChartWidth, xTickIndexes } from "../design-system/charts";

/** Comparison is a chart state, not a destination. The screen's own condition is the primary series; up to two more can be layered on. */
const MAX_SERIES = 3;

export function useCompare(primary: Signal) {
  const [list, setList] = useState<Signal[]>([]);
  const [layout, setLayout] = useState<Layout>("separate"); // separate charts are the default; the choice survives mode, period and date changes
  const [eco, setEco] = useState(false);
  const toggle = (sig: Signal) => setList((cur) => (cur.includes(sig) ? cur.filter((x) => x !== sig) : [...cur, sig].slice(-(MAX_SERIES - 1)))); // a third comparison replaces the oldest
  return { list: list.filter((x) => x !== primary), toggle, layout, setLayout, eco, setEco };
}

export const seriesTitle = (primary: Signal, list: Signal[]) => (list.length ? [primary, ...list].map((x) => sigMeta[x].label).join(" + ") : null);

/** Scale control, full width. Sits above the selected values. */
export function CompareModeControl(_: { list?: Signal[]; info?: string }) {
  const s = useStore();
  return <ModeControl value={s.prefs.mode} onChange={(v) => s.setPrefs({ mode: v })} />;
}

/** Compare with chips: series controls, not links. Sits directly under the chart as a secondary control. */
export function CompareWith({ primary, list, toggle }: { primary: Signal; list: Signal[]; toggle: (s: Signal) => void }) {
  return (
    <div className="cmp-with" role="group" aria-label="Compare with">
      <p className="x-eyebrow">Compare with</p>
      <div className="pj-filter-chips">
        {options[primary].map((o) => {
          const on = list.includes(o);
          return (
            <button key={o} className="x-chip pj-fchip" data-cond={o} aria-pressed={on} onClick={() => toggle(o)}>
              {o === "demand" ? "Water use" : sigMeta[o].label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Secondary link, shown only when a dedicated analysis adds something beyond the inline graph. */
export function DetailedLink({ primary, list }: { primary: Signal; list: Signal[] }) {
  const s = useStore();
  const route = list.map((o) => detailRoute[`${primary}-${o}`]).find(Boolean);
  if (!route) return null;
  return <button className="td-link" onClick={() => s.push({ name: route })}>Open detailed comparison <span aria-hidden="true">→</span></button>;
}

const shortName: Record<Signal, string> = { river: "River flow", rain: "Rainfall", ground: "Groundwater", demand: "Water use" };
const dir = (m: number) => (m < 97 ? "below" : m > 103 ? "above" : "near");
const methodText: Record<Signal, string> = {
  river: "River flow is the water passing the station, in cubic feet per second (cfs), compared with typical flow for the same time of year.",
  rain: "Rainfall is measured in inches and compared with typical rainfall for the same number of days.",
  ground: "Compared with typical, groundwater is shown as a condition relative to its seasonal typical level, where a shallower water table reads higher.",
  demand: "Water use is reported use, converted to cfs so it can sit beside river flow, and compared with its own seasonal typical level.",
};

type S = { sig: Signal; norm: (number | null)[]; act: (number | null)[]; color: string };

const COMBINABLE: [Signal, Signal][] = [["river", "rain"], ["river", "ground"], ["river", "demand"], ["rain", "ground"]];
export const canCombine = (sigs: Signal[]) => sigs.length === 2 && COMBINABLE.some(([a, b]) => (sigs[0] === a && sigs[1] === b) || (sigs[0] === b && sigs[1] === a));
export type Layout = "separate" | "combined";

function MultiPlot({ pts, series, mode, layout, eco, idx, setIdx, loading }: { pts: { axis: string }[]; series: S[]; mode: "norm" | "actual"; layout: Layout; eco: boolean; idx: number; setIdx: (i: number | null) => void; loading: boolean }) {
  const { ref, w } = useChartWidth();
  const N = pts.length, n = series.length;
  const sep = layout === "separate" || !canCombine(series.map((s) => s.sig));
  const sameUnit = !sep && n === 2 && UNIT_FULL[series[0].sig] === UNIT_FULL[series[1].sig];
  const dual = !sep && mode === "actual" && n === 2 && !sameUnit;
  const L = mode === "norm" ? TYPICAL_GUTTER : GUTTER_L, R = dual ? GUTTER_R_DUAL : GUTTER_R, T = 10, B = 38, bandH = 68, gap = 16, hdr = 20, hdrGap = 8;
  // Plot areas: one per series when separate, one shared area when combined.
  const areas: { top: number; h: number }[] = sep
    ? series.map((_, k) => ({ top: T + k * (hdr + hdrGap + bandH + gap) + hdr + hdrGap, h: bandH }))
    : [{ top: mode === "norm" ? T : T + hdr + hdrGap, h: mode === "norm" ? 170 : 160 }];
  const last = areas[areas.length - 1];
  const bottom = last.top + last.h;
  const H = bottom + B;
  const plotW = w - L - R;
  const bw = Math.max(2, Math.min(10, (plotW / N) * 0.5));
  const x = (i: number) => L + (i / Math.max(1, N - 1)) * plotW;
  const area = (k: number) => (sep ? areas[k] : areas[0]);
  const vals = (k: number) => (mode === "norm" ? series[k].norm : series[k].act);
  const maxOf = (v: (number | null)[]) => Math.max(0.01, ...v.map((q) => q ?? 0));
  const ecoOn = eco && mode === "actual";
  const riverK = series.findIndex((s) => s.sig === "river");
  // Scale per series. Compared with typical: a % scale (shared when combined). Actual values: each unit keeps its own scale.
  const scaleMax = series.map((s, k) => {
    if (mode === "norm") return sep ? niceMax(Math.max(150, maxOf(s.norm)) * 1.05) : niceMax(Math.max(150, ...series.flatMap((q) => q.norm.map((v) => v ?? 0))) * 1.05);
    if (sameUnit) return niceMax(Math.max(...series.map((q) => maxOf(q.act)), ecoOn ? ECO_REF_CFS : 0) * 1.1);
    return niceMax(Math.max(maxOf(s.act), ecoOn && k === riverK ? ECO_REF_CFS : 0) * 1.1);
  });
  // Groundwater depth is inverted in Actual values: smaller depth (closer to the surface) sits higher.
  const ys = (k: number) => (v: number) => {
    const a = area(k);
    const inv = mode === "actual" && series[k].sig === "ground";
    return inv ? a.top + (v / scaleMax[k]) * a.h : a.top + (1 - v / scaleMax[k]) * a.h;
  };
  const lastOf = (v: (number | null)[]) => { for (let i = v.length - 1; i >= 0; i--) if (v[i] !== null) return v[i] as number; return 0; };
  const rawY = series.map((_, k) => ys(k)(lastOf(vals(k))) - 9);
  const order = rawY.map((v, k) => [v, k] as const).sort((a, b) => a[0] - b[0]);
  const labelY: number[] = [];
  order.forEach(([v, k], j) => { labelY[k] = j > 0 ? Math.max(v, labelY[order[j - 1][1]] + 15) : v; });
  const fmt = (v: number) => String(Math.round(v * 100) / 100);
  const headerY = (k: number) => area(k).top - hdrGap - 4;
  const tick = (m: number) => [0, m / 2, m];
  return (
    <ChartCard innerRef={ref} loading={loading}>
      <svg width={w} height={H} role="img"
        aria-label={`${sep ? "Separate charts" : "Combined chart"} of ${series.map((s) => shortName[s.sig].toLowerCase()).join(", ")}, ${mode === "norm" ? "each as a percent of its own typical level" : "each in its own unit on its own scale"}. A data table is available below.`}
        {...selectionHandlers({ ref, L, plotW, N, idx, setIdx })}>
        {mode === "norm" && (sep ? series.map((s, k) => {
          const m = scaleMax[k], y = ys(k);
          const tk = [0, 50, m > 150 ? m : 150].filter((v) => v <= m && v !== 100);
          return (
            <g key={s.sig} id={`Band / ${shortName[s.sig]}`}>
              <PlotHeader x={0} y={headerY(k)} names={[{ name: shortName[s.sig], color: COND_TEXT[s.sig] }]} unit="% of typical" />
              <ChartGrid ticks={tk} y={y} x1={L} x2={w - R} />
              <YAxisLabels edge={0} ticks={tk} y={y} x={L} fmt={(v) => `${v}%`} />
              <path d={`M${L} ${y(100)}H${w - R}`} stroke={ct.reference} strokeWidth={ct.referenceLine} strokeDasharray="6 5" />
              <TypicalMarker y={y(100)} L={L} />
            </g>
          );
        }) : (() => {
          const y = ys(0), tk = [0, 50, 150].filter((v) => v <= scaleMax[0]);
          return (<>
            <ChartGrid ticks={tk} y={y} x1={L} x2={w - R} />
            <YAxisLabels edge={0} ticks={tk} y={y} x={L} fmt={(v) => `${v}%`} />
            <path d={`M${L} ${y(100)}H${w - R}`} stroke={ct.reference} strokeWidth={ct.referenceLine} strokeDasharray="6 5" />
            <TypicalMarker y={y(100)} L={L} />
          </>);
        })())}
        {mode === "actual" && (sep ? series.map((s, k) => (
          <g key={s.sig} id={`Band / ${shortName[s.sig]}`}>
            <ChartGrid ticks={tick(scaleMax[k])} y={ys(k)} x1={L} x2={w - R} />
            <YAxisLabels edge={0} ticks={tick(scaleMax[k])} y={ys(k)} x={L} fmt={fmt} color={COND_TEXT[s.sig]} />
            <PlotHeader x={0} y={headerY(k)} names={[{ name: shortName[s.sig], color: COND_TEXT[s.sig] }]} unit={UNIT_SHORT[s.sig]} />
          </g>
        )) : (
          <g id="Combined plot">
            <ChartGrid ticks={tick(scaleMax[0])} y={ys(0)} x1={L} x2={w - R} />
            <YAxisLabels edge={0} ticks={tick(scaleMax[0])} y={ys(0)} x={L} fmt={fmt} color={dual ? COND_TEXT[series[0].sig] : undefined} />
            {dual ? (<>
              <YAxisLabels id="Y axis / right" side="right" ticks={tick(scaleMax[1])} y={ys(1)} x={w - R} fmt={fmt} color={COND_TEXT[series[1].sig]} />
              <PlotHeader x={0} y={headerY(0)} names={[{ name: shortName[series[0].sig], color: COND_TEXT[series[0].sig] }]} unit={UNIT_SHORT[series[0].sig]} />
              <PlotHeader x={w - R} y={headerY(0)} anchor="end" names={[{ name: shortName[series[1].sig], color: COND_TEXT[series[1].sig] }]} unit={UNIT_SHORT[series[1].sig]} />
            </>) : (
              <PlotHeader x={0} y={headerY(0)} names={series.map((s) => ({ name: shortName[s.sig], color: COND_TEXT[s.sig] }))} unit={UNIT_SHORT[series[0].sig]} />
            )}
          </g>
        ))}
        {ecoOn && riverK >= 0 && (<g id="Ecological reference"><path d={`M${L} ${ys(riverK)(ECO_REF_CFS)}H${w - R}`} stroke={ct.eco} strokeWidth="1.5" strokeDasharray="6 5" /><SeriesLabel x={L + 4} y={ys(riverK)(ECO_REF_CFS) - 6} anchor="start" color="#B4543F">Ecological reference</SeriesLabel></g>)}
        <XAxisLabels center idxs={xTickIndexes(N)} x={x} labels={(i) => pts[i].axis} y={bottom + 18} last={N - 1} hide={(px0) => Math.abs(px0 - x(idx)) < 46} />
        {series.map((s, k) => s.sig === "rain" && mode === "actual"
          ? <g key={s.sig} id="Series / Rainfall" className="ch-series-in">{vals(k).map((v, i) => v !== null && v > 0 && <rect key={i} x={x(i) - bw / 2} width={bw} y={ys(k)(v)} height={ys(k)(0) - ys(k)(v)} rx="1" fill={i === idx ? "var(--rain)" : s.color} stroke={i === idx ? ct.selected : "none"} strokeWidth="1.5" />)}</g>
          : <path key={s.sig} className="ch-series-in" d={gapPath(vals(k), x, ys(k))} fill="none" stroke={s.color} strokeWidth={ct.linePrimary} strokeLinejoin="round" strokeLinecap="round" />)}
        {mode === "norm" && !sep && series.map((s, k) => <SeriesLabel key={s.sig} x={w - R - 2} y={labelY[k]} color={COND_TEXT[s.sig]}>{shortName[s.sig]}</SeriesLabel>)}
        <DateCursor x={x(idx)} top={areas[0].top} bottom={bottom} chip={{ label: pts[idx].axis }} bounds={[L, w - Math.max(0, R - GUTTER_R)]} />
        {series.map((s, k) => { const v = vals(k)[idx]; return (s.sig === "rain" && mode === "actual") || v === null || v === undefined ? null : <SelectedMarker key={s.sig} shape={k === 0 ? "circle" : "diamond"} cx={x(idx)} cy={ys(k)(v)} color={s.color} />; })}
      </svg>
    </ChartCard>
  );
}

/** The whole chart block for a primary condition with at least one comparison layered on. */
export function MultiPanel({ primary, list, controls, idx, setIdx, extra, footer, methodNote, title, compareWith, layout, setLayout, eco, setEco }: { primary: Signal; list: Signal[]; controls: ReactNode; idx: number | null; setIdx: (i: number | null) => void; extra?: ReactNode; footer?: ReactNode; methodNote?: ReactNode; title?: string; compareWith?: ReactNode; layout: Layout; setLayout: (l: Layout) => void; eco: boolean; setEco: (v: boolean) => void }) {
  const s = useStore();
  const p = s.period;
  const mode = s.prefs.mode;
  const sigs = [primary, ...list];
  const pts = buildPoints("river", s.valueFor("river"), p);
  const series: S[] = sigs.map((sig) => ({ sig, norm: seriesFor(sig, s), act: actualFor(sig, s), color: sigMeta[sig].color }));
  const N = pts.length;
  const sel = idx ?? N - 1;
  const [table, setTable] = useState(false);
  const [note, setNote] = useState("");
  useEffect(() => setNote(""), [sigs.join()]);
  const combinable = canCombine(sigs);
  const sameUnitPair = sigs.length === 2 && UNIT_FULL[sigs[0]] === UNIT_FULL[sigs[1]];
  const hasRiver = sigs.includes("river");
  const mean = (v: (number | null)[]) => { const a = v.filter((x): x is number => x !== null); return a.length ? a.reduce((t, c) => t + c, 0) / a.length : 100; };
  const phrases = series.map((x, i) => `${i === 0 ? shortName[x.sig] : shortName[x.sig].toLowerCase()} stayed ${dir(mean(x.norm))} typical`);
  const takeText = phrases.length === 2 ? `${phrases[0]} while ${phrases[1]}.` : `${phrases[0]}, ${phrases[1]} and ${phrases[2].replace(/ stayed/, " stayed")}.`;
  const cell = (x: S) => {
    const v = mode === "norm" ? x.norm[sel] : x.act[sel];
    return { label: shortName[x.sig], value: v === null || v === undefined ? "No observation" : mode === "norm" ? `${Math.round(v)}%` : v.toFixed(sigDigits[x.sig]), unit: mode === "norm" ? "of typical" : sigUnit[x.sig], tone: sigMeta[x.sig].tone, missing: v === null || v === undefined };
  };
  const cols = series.map((x) => `${shortName[x.sig]} (${mode === "norm" ? "% of typical" : sigUnit[x.sig]})`);
  const download = () => {
    const head = ["period_start", "period_end", ...series.flatMap((x) => [`${x.sig}_pct_of_typical`, `${x.sig}_${sigUnit[x.sig].replace(/ /g, "_")}`]), "data_status"].join(",");
    const rows = pts.map((d, i) => [d.from, d.to, ...series.flatMap((x) => [x.norm[i] ?? "", x.act[i] ?? ""]), "illustrative_trend"].join(","));
    const url = URL.createObjectURL(new Blob([[head, ...rows].join("\n")], { type: "text/csv" }));
    const el = document.createElement("a"); el.href = url; el.download = `${sigs.join("-")}-${p.start}_to_${p.end}-sample.csv`; el.click(); URL.revokeObjectURL(url);
    setNote("CSV downloaded.");
  };
  return (
    <ChartShell context="multi"
      controls={controls}
      plot={<><MultiPlot pts={pts} series={series} mode={mode} layout={layout} eco={eco} idx={sel} setIdx={setIdx} loading={s.periodLoading} /><InteractionHint />{compareWith}{combinable && <div className="ch-layout"><SegmentedControl label="Chart layout" value={layout} onChange={setLayout} options={[{ id: "separate", label: "Separate charts" }, { id: "combined", label: "Combined chart" }]} />{layout === "combined" && mode === "actual" && !sameUnitPair && <p className="ch-helper">Each axis has its own scale. Where the lines cross, the measurements are not equal.</p>}</div>}</>}
      summary={<SelectedSummary date={pts[sel].from === pts[sel].to ? fmtDate(pts[sel].from) : pts[sel].label} items={series.map(cell)} />}
      takeaway={<Takeaway caveat="These trends occur at the same time but do not show cause and effect.">{takeText}</Takeaway>}
      options={<>{extra}{hasRiver && (
        <Disclosure summary="Chart options">
          <label className="x-check"><input type="checkbox" checked={eco && mode === "actual"} disabled={mode !== "actual"} onChange={(e) => setEco(e.target.checked)} /> Ecological reference flow ({ECO_REF_CFS} cfs)</label>
          <p className="x-muted">{mode === "actual" ? "A contextual line on the river flow chart, not a measured series and not a universal threshold. It is not included in the table or CSV." : "Available in Actual values, where river flow is shown in cubic feet per second."}</p>
        </Disclosure>
      )}</>}
      actions={<>
        <DataActions tableOpen={table} onToggleTable={() => setTable((v) => !v)} onDownload={download} helper="Includes the conditions currently shown in the chart. Historical values are illustrative; only the latest value is a real data snapshot." status={note} describe={`${seriesTitle(primary, list)}, ${rangeText(p)}`} />
        {table && (
          <div className="x-table-wrap"><table className="x-table">
            <caption className="x-sr">{seriesTitle(primary, list)}, {rangeText(p)}, illustrative trend</caption>
            <thead><tr><th scope="col">Date</th>{cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
            <tbody>{[...pts].reverse().map((d, i) => { const j = N - 1 - i; return (<tr key={d.from}><th scope="row">{d.label}</th>{series.map((x) => { const v = mode === "norm" ? x.norm[j] : x.act[j]; return <td key={x.sig}>{v === null ? "—" : mode === "norm" ? Math.round(v) : v.toFixed(sigDigits[x.sig])}</td>; })}</tr>); })}</tbody>
          </table></div>
        )}
        <Disclosure summary="How this comparison works">
          {methodNote}
          {sigs.map((x) => <p key={x}>{methodText[x]}</p>)}
          <p className="x-muted">{mode === "norm" ? "100% is typical for each condition, so different measurements can share one axis." : "Each condition keeps its own unit and axis, so the lines are not directly comparable in height."}</p>
        </Disclosure>
      </>}
      footer={footer} />
  );
}

/** Condition chain: rainfall, groundwater and river flow as linked marks with their existing real status. Opens the matching screen. */
const chainLabel = { rain: "Rainfall", ground: "Groundwater", river: "River flow" } as const;
export function ConditionChain({ current }: { current: "rain" | "ground" | "river" }) {
  const s = useStore();
  const ws = watershedOf(s.river);
  const keys = ["rain", "ground", "river"] as const;
  return (
    <section className="cc" aria-label="How the conditions connect">
      <p className="x-eyebrow">How conditions connect</p>
      <div className="cc-row">
        {keys.map((k, i) => {
          const m = measurementFor(ws, k);
          const ok = Number.isFinite(m.current);
          return (
            <Fragment key={k}>
              {i > 0 && <span className="cc-arrow" aria-hidden="true">→</span>}
              <button className="cc-mark" data-cond={k} aria-current={k === current ? "true" : undefined} disabled={k === current} onClick={() => s.push({ name: "tech", id: k })}>
                <span className="cc-name">{chainLabel[k]}</span>
                <b className="cc-pct">{ok ? `${m.percentOfTypical}%` : "–"}</b>
                <span className="cc-unit">{ok ? "of typical" : "No reading"}</span>
                <small className="cc-status">{ok ? bandOf(m.percentOfTypical) : "\u00a0"}</small>
              </button>
            </Fragment>
          );
        })}
      </div>
    </section>
  );
}
