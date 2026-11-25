import { useEffect, useState, type ReactNode } from "react";
import "./techDetails.css";
import { Disclosure, useStore } from "./core";
import { actualFor, detailRoute, options, seriesFor, sigDigits, sigMeta, sigUnit, type Signal } from "./Features";
import { buildPoints, fmtDate, periodLabel, rangeText } from "./period";
import { ChartCard, ChartGrid, ChartShell, DataActions, DateCursor, InteractionHint, SegmentedControl, SelectedMarker, SelectedSummary, SeriesLabel, TypicalMarker, TYPICAL_GUTTER, linePts, Takeaway, XAxisLabels, YAxisLabels, ct, gapPath, niceMax, selectionHandlers, useChartWidth, xTickIndexes } from "../design-system/charts";

/** Comparison is a chart state, not a destination. The screen's own condition is the primary series; up to two more can be layered on. */
const MAX_SERIES = 3;

export function useCompare(primary: Signal) {
  const [list, setList] = useState<Signal[]>([]);
  const toggle = (sig: Signal) => setList((cur) => (cur.includes(sig) ? cur.filter((x) => x !== sig) : [...cur, sig].slice(-(MAX_SERIES - 1)))); // a third comparison replaces the oldest
  return { list: list.filter((x) => x !== primary), toggle };
}

export const seriesTitle = (primary: Signal, list: Signal[]) => (list.length ? [primary, ...list].map((x) => sigMeta[x].label).join(" + ") : null);

/** Scale control, then the Compare with chips. Chips are series controls, not links. */
export function CompareControls({ primary, list, toggle }: { primary: Signal; list: Signal[]; toggle: (s: Signal) => void }) {
  const s = useStore();
  const mode = s.prefs.mode;
  return (
    <>
      <SegmentedControl label="Scale" value={mode} onChange={(v) => s.setPrefs({ mode: v })} options={[{ id: "norm", label: "Compared with typical" }, { id: "actual", label: "Actual values" }]} />
      <div className="cmp-with" role="group" aria-label="Compare with">
        <p className="x-eyebrow">Compare with</p>
        <div className="pj-filter-chips">
          {options[primary].map((o) => {
            const on = list.includes(o);
            return (
              <button key={o} className="x-chip pj-fchip" data-cond={o === "demand" ? "demand" : o} aria-pressed={on} onClick={() => toggle(o)}>
                {o === "demand" ? "Water use" : sigMeta[o].label}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

/** Secondary link, shown only when a dedicated analysis adds something beyond the inline graph. */
export function DetailedLink({ primary, list }: { primary: Signal; list: Signal[] }) {
  const s = useStore();
  const route = list.map((o) => detailRoute[`${primary}-${o}`]).find(Boolean);
  if (!route) return null;
  return <button className="td-link" onClick={() => s.push({ name: route })}>Open detailed comparison <span aria-hidden="true">→</span></button>;
}

const shortName: Record<Signal, string> = { river: "River flow", rain: "Rainfall", ground: "Groundwater", demand: "Municipal use" };
const dir = (m: number) => (m < 97 ? "below" : m > 103 ? "above" : "near");
const methodText: Record<Signal, string> = {
  river: "River flow is the water passing the station, in cubic feet per second (cfs), compared with typical flow for the same time of year.",
  rain: "Rainfall is measured in inches and compared with typical rainfall for the same number of days.",
  ground: "Compared with typical, groundwater is shown as a condition relative to its seasonal typical level, where a shallower water table reads higher.",
  demand: "Municipal water use is reported use, converted to cfs so it can sit beside river flow, and compared with its own seasonal typical level.",
};

type S = { sig: Signal; norm: (number | null)[]; act: (number | null)[]; color: string };

function MultiPlot({ pts, series, mode, idx, setIdx, loading }: { pts: { axis: string }[]; series: S[]; mode: "norm" | "actual"; idx: number; setIdx: (i: number | null) => void; loading: boolean }) {
  const { ref, w } = useChartWidth();
  const N = pts.length, n = series.length;
  const L = TYPICAL_GUTTER, R = 22, T = 10, B = 38, bandH = 100, gap = 16;
  const H = T + n * bandH + (n - 1) * gap + B; // same height in both modes, so switching never shifts the page
  const plotW = w - L - R;
  const bw = Math.max(2, Math.min(10, (plotW / N) * 0.5));
  const x = (i: number) => L + (i / Math.max(1, N - 1)) * plotW;
  const bottom = H - B;
  const normMax = niceMax(Math.max(150, ...series.flatMap((s) => s.norm.map((v) => v ?? 0))) * 1.05);
  const yN = (v: number) => T + (1 - v / normMax) * (bottom - T);
  const bandTop = (k: number) => T + k * (bandH + gap);
  const maxes = series.map((s) => niceMax(Math.max(0.01, ...s.act.map((v) => v ?? 0)) * 1.1));
  const yB = (k: number) => (v: number) => bandTop(k) + (1 - v / maxes[k]) * bandH;
  const ys = (k: number) => (mode === "norm" ? yN : yB(k));
  const vals = (k: number) => (mode === "norm" ? series[k].norm : series[k].act);
  const lastOf = (v: (number | null)[]) => { for (let i = v.length - 1; i >= 0; i--) if (v[i] !== null) return v[i] as number; return 0; };
  // Direct labels at the right edge, nudged apart where lines end close together.
  const rawY = series.map((_, k) => ys(k)(lastOf(vals(k))) - 9);
  const order = rawY.map((v, k) => [v, k] as const).sort((a, b) => a[0] - b[0]);
  const labelY: number[] = [];
  order.forEach(([v, k], j) => { labelY[k] = j > 0 ? Math.max(v, labelY[order[j - 1][1]] + 15) : v; });
  const ticksN = [0, 50, 150].filter((t) => t <= normMax); // 100 is the Typical marker
  const fmt = (v: number) => String(Math.round(v * 100) / 100);
  return (
    <ChartCard innerRef={ref} loading={loading}>
      <svg width={w} height={H} role="img"
        aria-label={`Comparison chart of ${series.map((s) => shortName[s.sig].toLowerCase()).join(", ")}, ${mode === "norm" ? "each as a percent of its own typical level, with typical at 100 percent" : "each in its own unit on its own scale"}. A data table is available below.`}
        {...selectionHandlers({ ref, L, plotW, N, idx, setIdx })}>
        {mode === "norm" ? (
          <>
            <ChartGrid ticks={ticksN} y={yN} x1={L} x2={w - R} />
            <YAxisLabels edge={0} ticks={ticksN} y={yN} x={L} fmt={(v) => `${v}%`} />
            <path d={`M${L} ${yN(100)}H${w - R}`} stroke={ct.reference} strokeWidth={ct.referenceLine} strokeDasharray="6 5" />
            <TypicalMarker y={yN(100)} L={L} />
          </>
        ) : (
          series.map((s, k) => (
            <g key={s.sig} id={`Band / ${shortName[s.sig]}`}>
              <ChartGrid ticks={[0, maxes[k] / 2, maxes[k]]} y={yB(k)} x1={L} x2={w - R} />
              <YAxisLabels edge={0} ticks={[0, maxes[k] / 2, maxes[k]]} y={yB(k)} x={L} fmt={fmt} />
              <text x={L} y={bandTop(k) - 1} fontSize="11" fontWeight="800" fill="var(--teal-soft)">{sigUnit[s.sig]}</text>
            </g>
          ))
        )}
        <XAxisLabels center idxs={xTickIndexes(N)} x={x} labels={(i) => pts[i].axis} y={bottom + 18} last={N - 1} hide={(px0) => Math.abs(px0 - x(idx)) < 46} />
        {/* Actual values: rainfall is an amount per interval, so bars (zero stays a zero-height bar, nothing connected). Compared with typical: all series are lines on one 100% baseline. */}
        {series.map((s, k) => s.sig === "rain" && mode === "actual"
          ? <g key={s.sig} id="Series / Rainfall">{vals(k).map((v, i) => v !== null && v > 0 && <rect key={i} x={x(i) - bw / 2} width={bw} y={ys(k)(v)} height={ys(k)(0) - ys(k)(v)} rx="1" fill={i === idx ? "var(--rain)" : s.color} stroke={i === idx ? ct.selected : "none"} strokeWidth="1.5" />)}</g>
          : <path key={s.sig} d={gapPath(vals(k), x, ys(k))} fill="none" stroke={s.color} strokeWidth={ct.linePrimary} strokeLinejoin="round" strokeLinecap="round" />)}
        {series.map((s, k) => <SeriesLabel key={s.sig} x={w - R - 2} y={labelY[k]} color={s.sig === "rain" ? "#23749F" : s.sig === "ground" ? "#8E4A2A" : s.sig === "demand" ? "#A84F00" : "var(--teal)"}>{shortName[s.sig]}</SeriesLabel>)}
        <DateCursor x={x(idx)} top={T} bottom={bottom} chip={{ label: pts[idx].axis }} bounds={[0, w]} />
        {series.map((s, k) => { const v = vals(k)[idx]; return (s.sig === "rain" && mode === "actual") || v === null || v === undefined ? null : <SelectedMarker key={s.sig} shape={k === 0 ? "circle" : "diamond"} cx={x(idx)} cy={ys(k)(v)} color={s.color} />; })}
      </svg>
    </ChartCard>
  );
}

/** The whole chart block for a primary condition with at least one comparison layered on. */
export function MultiPanel({ primary, list, controls, idx, setIdx, extra, footer, methodNote }: { primary: Signal; list: Signal[]; controls: ReactNode; idx: number | null; setIdx: (i: number | null) => void; extra?: ReactNode; footer?: ReactNode; methodNote?: ReactNode }) {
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
  const mean = (v: (number | null)[]) => { const a = v.filter((x): x is number => x !== null); return a.length ? a.reduce((t, c) => t + c, 0) / a.length : 100; };
  const phrases = series.map((x, i) => `${i === 0 ? shortName[x.sig] : shortName[x.sig].toLowerCase()} stayed ${dir(mean(x.norm))} typical`);
  const takeText = phrases.length === 2 ? `${phrases[0]} while ${phrases[1]}.` : `${phrases[0]}, ${phrases[1]} and ${phrases[2].replace(/ stayed/, " stayed")}.`;
  const cell = (x: S) => {
    const v = mode === "norm" ? x.norm[sel] : x.act[sel];
    return { label: shortName[x.sig], value: v === null || v === undefined ? "No observation" : mode === "norm" ? `${Math.round(v)}%` : v.toFixed(sigDigits[x.sig]), unit: mode === "norm" ? "of typical" : sigUnit[x.sig], tone: sigMeta[x.sig].tone, missing: v === null || v === undefined };
  };
  const cols = series.map((x) => `${shortName[x.sig]} (${mode === "norm" ? "% of typical" : sigUnit[x.sig]})`);
  const download = () => {
    const head = ["period_start", "period_end", ...series.flatMap((x) => [`${x.sig}_pct_of_typical`, `${x.sig}_${sigUnit[x.sig].replace(/ /g, "_")}`]), "sample_data"].join(",");
    const rows = pts.map((d, i) => [d.from, d.to, ...series.flatMap((x) => [x.norm[i] ?? "", x.act[i] ?? ""]), "true"].join(","));
    const url = URL.createObjectURL(new Blob([[head, ...rows].join("\n")], { type: "text/csv" }));
    const el = document.createElement("a"); el.href = url; el.download = `${sigs.join("-")}-${p.start}_to_${p.end}-sample.csv`; el.click(); URL.revokeObjectURL(url);
    setNote("CSV downloaded.");
  };
  return (
    <ChartShell context="multi" title={seriesTitle(primary, list)!} titleAs="h2"
      subtitle={mode === "norm" ? "Compared with seasonal typical (100%)" : "Each condition in its own unit and scale"}
      controls={controls}
      plot={<><MultiPlot pts={pts} series={series} mode={mode} idx={sel} setIdx={setIdx} loading={s.periodLoading} /><InteractionHint /></>}
      summary={<SelectedSummary date={pts[sel].from === pts[sel].to ? fmtDate(pts[sel].from) : pts[sel].label} items={series.map(cell)} />}
      takeaway={<Takeaway caveat="These trends occur at the same time but do not show cause and effect.">{takeText}</Takeaway>}
      options={extra}
      actions={<>
        <DataActions tableOpen={table} onToggleTable={() => setTable((v) => !v)} onDownload={download} helper="Includes the conditions currently shown in the chart." status={note} describe={`${seriesTitle(primary, list)}, ${rangeText(p)}`} />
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
