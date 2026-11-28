import { ComparisonHelp, DataSourceSection } from "./RealData";
import { DataSourceCompact } from "../design-system/DataSource";
import { bandOf, fmtShortDate, measurementFor, sourceShort, watershedOf } from "../data/conditions";
import { useEffect, useState } from "react";
import "./techDetails.css";
import { Disclosure, Header, Icon, MapLink, Screen, useStore } from "./core";
import { SeasonalContext, type Signal } from "./Features";
import { ConditionChain, CompareModeControl, CompareWith, MultiPanel, useCompare } from "./MultiCompare";
import { EvidenceStatus } from "./summary";
import { useT } from "./shared";
import { RiverLife } from "./Wildlife";
import { DemandPreview } from "./Demand";
import { RainPreview } from "./RainResponse";
import { EvidencePanel, evidenceFor } from "./Evidence";
import { layerInfo, tech } from "./data";
import { PeriodMenu, PeriodSelector, StickyPeriod } from "./PeriodControl";
import { ECO_REF_CFS, REF, TYPICAL_RIVER_CFS, aggregationFor, buildPoints, fmtDate, periodFor, periodLabel, rainFlowPoints, rangeText, type RainPoint } from "./period";
import { ChartCard, ChartGrid, ChartShell, DataActions, DateCursor, InteractionHint, SegmentedControl, TypicalLabel, TypicalMarker, PlotHeader, UNIT_SHORT, COND_TEXT, TYPICAL_GUTTER, GUTTER_L, GUTTER_R, linePts, SelectedMarker, SelectedSummary, SeriesLabel, Takeaway, XAxisLabels, YAxisLabels, ct, gapPath, niceMax, selectionHandlers, useChartWidth, xTickIndexes } from "../design-system/charts";

type Kind = "rain" | "flow";
export const rainPct = (d: RainPoint, typDaily: number) => (typDaily > 0 ? (d.rain / (typDaily * d.n)) * 100 : 0);
const pctNote = (pct: number) => { const r = Math.round(pct); const dev = Math.abs(r - 100); return <span className={`x-chip ${r < 95 ? "x-chip-warn" : "x-chip-ok"}`}>{r < 95 ? `${dev}% below typical` : r > 105 ? `${dev}% above typical` : "Typical"}</span>; };

function Plot({ kind, mode, eco, typDaily, data, idx, setIdx, loading }: { kind: Kind; mode: "norm" | "actual"; eco: boolean; typDaily: number; data: RainPoint[]; idx: number | null; setIdx: (i: number | null) => void; loading: boolean }) {
  const { ref, w } = useChartWidth();
  const N = data.length;
  const H = 264, L = mode === "norm" ? TYPICAL_GUTTER : GUTTER_L, R = GUTTER_R, T = mode === "norm" ? 14 : 38, B = 38; // B holds the fixed date axis and, below it, the selected-date pill
  const plotW = w - L - R, plotH = H - T - B;
  const x = (i: number) => L + (i / Math.max(1, N - 1)) * plotW;
  const norm = mode === "norm";
  const ecoOn = eco && !norm && kind === "flow";
  // One value per point in the active mode. Compared with typical: 100 = typical for the same interval.
  const val = (d: RainPoint) => kind === "rain" ? (norm ? rainPct(d, typDaily) : d.rain) : (norm ? d.pctOfTypical : d.flow);
  const typ = norm ? 100 : TYPICAL_RIVER_CFS;
  const max = kind === "rain" ? niceMax(Math.max(norm ? 150 : 0.5, ...data.map(val))) : niceMax(Math.max(typ, ...data.map(val), ecoOn ? ECO_REF_CFS : 0) * 1.15);
  const y = (v: number) => T + (1 - v / max) * plotH;
  const ticks = [0, max / 2, max].filter((t) => !(norm && Math.round(t) === 100)); // the Typical marker replaces a 100% tick
  const ei = idx ?? (kind === "flow" ? N - 1 : null); // flow rests on the latest point
  const a = ei !== null ? data[ei] : null;
  const bw = Math.max(2, Math.min(12, (plotW / N) * 0.55));
  const last = data[N - 1];
  return (
    <ChartCard innerRef={ref} loading={loading}>
      <svg width={w} height={H} role="img"
        aria-label={kind === "rain" ? `Bar chart of rainfall in inches, ${data[0].label} to ${last.label}. A data table is available below.` : `Line chart of river flow in cubic feet per second with the typical level, ${data[0].label} to ${last.label}. A data table is available below.`}
        {...selectionHandlers({ ref, L, plotW, N, idx, setIdx })}>
        {!norm && <PlotHeader x={0} y={22} names={[{ name: kind === "rain" ? "Rainfall" : "River flow", color: kind === "rain" ? COND_TEXT.rain : COND_TEXT.river }]} unit={kind === "rain" ? UNIT_SHORT.rain : UNIT_SHORT.river} />}
        <ChartGrid ticks={ticks} y={y} x1={L} x2={w - R} />
        <YAxisLabels color={norm ? undefined : kind === "rain" ? COND_TEXT.rain : COND_TEXT.river} ticks={ticks} y={y} x={L} edge={0} fmt={(v) => `${Math.round(v * 10) / 10}${norm ? "%" : ""}`} />
        <XAxisLabels center idxs={xTickIndexes(N)} x={x} labels={(i) => data[i].axis} y={T + plotH + 18} last={N - 1} hide={(px0) => !!a && Math.abs(px0 - x(ei!)) < 46} />
        {kind === "rain" ? (
          <g id="Series / Rainfall">{norm && <><path d={`M${L} ${y(100)}H${w - R}`} stroke={ct.reference} strokeWidth={ct.referenceLine} strokeDasharray="6 5" /><TypicalMarker y={y(100)} L={L} /></>}{norm ? <><path d={gapPath(data.map(val), x, y)} fill="none" stroke={ct.rain} strokeWidth={ct.linePrimary} strokeLinejoin="round" strokeLinecap="round" /><SeriesLabel x={w - R - 2} y={y(val(last)) - 9} color="#2F6F9F">Rainfall</SeriesLabel></> : data.map((d, i) => d.rain > 0 && <rect key={i} x={x(i) - bw / 2} width={bw} y={y(val(d))} height={y(0) - y(val(d))} fill={i === idx ? "var(--rain)" : ct.rain} stroke={i === idx ? ct.selected : "none"} strokeWidth="1.5" rx="1" />)}</g>
        ) : (
          <g id="Series / River flow">
            <path d={`M${L} ${y(typ)}H${w - R}`} stroke={ct.reference} strokeWidth={ct.referenceLine} strokeDasharray="6 5" />
            {ecoOn && <><path d={`M${L} ${y(ECO_REF_CFS)}H${w - R}`} stroke={ct.eco} strokeWidth="1.5" strokeDasharray="6 5" /><SeriesLabel x={L + 4} y={y(ECO_REF_CFS) - 6} anchor="start" color="#B4543F">Ecological reference</SeriesLabel></>}
            <path d={`${gapPath(data.map(val), x, y)}L${x(N - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} fill={ct.primaryFill} opacity=".6" />
            <path d={gapPath(data.map(val), x, y)} fill="none" stroke={ct.primary} strokeWidth={ct.linePrimary} strokeLinejoin="round" strokeLinecap="round" />
            {norm ? <TypicalMarker y={y(typ)} L={L} /> : <TypicalLabel text={`Typical · ${Math.round(TYPICAL_RIVER_CFS)} cfs`} y={y(typ)} xMin={L} xMax={w - R} yMin={T} lines={[linePts(data.map(val), x, y)]} cursorX={a ? x(ei!) : null} />}
            {norm && <SeriesLabel x={w - R - 2} y={y(val(last)) - 9} color={ct.primary}>River flow</SeriesLabel>}
          </g>
        )}
        {a && <DateCursor x={x(ei!)} top={T} bottom={T + plotH} chip={{ label: a.axis }} bounds={[L, w - Math.max(0, R - GUTTER_R)]} />}
        {a && (kind === "flow" || norm) && <SelectedMarker cx={x(ei!)} cy={y(val(a))} color={kind === "flow" ? ct.primary : ct.rain} />}
      </svg>
    </ChartCard>
  );
}

const last = <T,>(a: T[]) => a[a.length - 1];

const obsLabel = (kind: Kind, agg: ReturnType<typeof aggregationFor>) =>
  agg === "single" ? "Latest observation" : agg === "daily" ? "Daily observations" : agg === "weekly" ? (kind === "rain" ? "Weekly totals" : "Weekly averages") : kind === "rain" ? "Monthly totals" : "Monthly averages";

/** Rainfall and River flow Technical Details. Same architecture as Groundwater:
 *  current condition, viewing period, chart, selected date, pattern, why it matters, actions, related, evidence. */
export function RainRiverTech({ kind }: { kind: Kind }) {
  const s = useStore();
  const t2 = useT();
  const layer = kind === "rain" ? "rain" : "river";
  const isRain = kind === "rain";
  const t = tech[layer];
  const info = layerInfo[layer];
  const p = s.period;
  const agg = aggregationFor(p);
  const pct = Math.round(s.valueFor(layer));
  const data = rainFlowPoints(p, s.valueFor("river"));
  const mode = s.prefs.mode;
  const primary: Signal = isRain ? "rain" : "river";
  const cmp = useCompare(primary);
  const [idx, setIdx] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const [menu, setMenu] = useState(false);
  const [note, setNote] = useState("");
  useEffect(() => setIdx(null), [p]);
  const title = isRain ? "Rainfall over time" : "River flow over time";
  const subtitle = mode === "norm" ? "Compared with seasonal typical (100%)" : isRain ? (agg === "daily" ? "Rainfall · inches per day" : "Rainfall · inches (period totals)") : "River flow · cubic feet per second (cfs)";
  const status = pct < 95 ? "Below typical" : pct > 105 ? "Above typical" : "Typical";
  const isToday = p.id === "today";
  const patternTitle = p.id === "30d" ? "30-day pattern" : `${periodLabel(p)} pattern`;
  const ev = evidenceFor(layer, p, { method: t.method });
  // Move the old "What the number means" rows here, minus the ones the primary flow now owns.
  const have = new Set(ev.rows.map(([l]) => l));
  const skip = new Set(["Latest value", "Trend", "Selected period"]);
  const moved = t.rows.filter((r) => !skip.has(r.label) && !have.has(r.label)).map((r): [string, string] => [r.label, `${r.value.replace("{pct}", String(pct))}${r.kind ? ` (${r.kind})` : ""}`]);
  const defs: [string, string][] = isRain
    ? [["Chart unit", "Inches of rain per day. Weekly and monthly views are totals."]]
    : [["Chart unit", "Cubic feet per second (cfs) is the volume of water passing a point each second. Weekly and monthly views are averages."]];
  const evRows: [string, string][] = [...ev.rows, ...moved, ...defs];
  const modal = menu && <PeriodMenu period={p} onSelect={s.setPeriod} onClose={() => setMenu(false)} />;

  const empty = agg === "single";
  const at = data[idx ?? data.length - 1];
  const total = Math.round(data.reduce((a, d) => a + d.rain, 0) * 100) / 100;
  const days = data.filter((d) => d.rain > 0).length;
  const mean = Math.round(data.reduce((a, d) => a + d.pctOfTypical, 0) / data.length);
  const first = data[0], end = last(data);
  const flowVerb = end.flow < first.flow * 0.95 ? "declined to" : end.flow > first.flow * 1.05 ? "rose to" : "ended at";
  const unitWord = agg === "daily" ? ["day", "days"] : agg === "weekly" ? ["week", "weeks"] : ["month", "months"];
  const diff = Math.round(Math.abs(1 - at.flow / TYPICAL_RIVER_CFS) * 100);
  const download = () => {
    const rows = [isRain ? "period_start,period_end,aggregation,rainfall_inches,sample_data" : "period_start,period_end,aggregation,river_flow_cfs,typical_cfs,sample_data"];
    data.forEach((d) => rows.push(isRain ? `${d.from},${d.to},${agg},${d.rain},true` : `${d.from},${d.to},${agg},${d.flow},${TYPICAL_RIVER_CFS},true`));
    const url = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
    const el = document.createElement("a");
    el.href = url; el.download = `${isRain ? "rainfall" : "river-flow"}-${p.start}_to_${p.end}-sample.csv`; el.click();
    URL.revokeObjectURL(url);
    setNote("CSV downloaded.");
  };
  const lessThanSeven = () => (
    <>
      <p className="ch-helper">Not enough data for a trend in Today view.</p>
      <button className="x-btn" onClick={() => s.setPeriod(periodFor("7d"))}>View past 7 days</button>
    </>
  );

  const m = measurementFor(watershedOf(s.river), layer);
  const typDaily = isRain ? m.typical / 30 : 0;
  return (
    <Screen>
      <StickyPeriod period={p} onOpen={() => setMenu(true)} target="period-main" />
      <div className="td">
      <Header title={t.title} eyebrow="Technical details" onBack />
      
      <div className="td-tied">
        <PeriodSelector id="period-main" period={p} onOpen={() => setMenu(true)} note={obsLabel(kind, agg)} />
        <p className="x-muted" role="status" aria-live="polite">{s.periodLoading ? "Updating selected period…" : ""}</p>
      </div>

      {empty ? (
        <ChartShell subtitle={subtitle} state="empty" emptyTitle="Not enough data for a trend in Today view." emptyBody={<button className="x-btn" onClick={() => s.setPeriod(periodFor("7d"))}>View past 7 days</button>} />
      ) : cmp.list.length ? (
        <MultiPanel primary={primary} list={cmp.list} idx={idx} setIdx={setIdx} title={title} layout={cmp.layout} setLayout={cmp.setLayout} eco={cmp.eco} setEco={cmp.setEco} methodNote={<p>{m.typicalNote}</p>}
          controls={<CompareModeControl list={cmp.list} />}
          compareWith={<CompareWith primary={primary} list={cmp.list} toggle={cmp.toggle} />}
          />
      ) : (
        <ChartShell context="single"
          options={!isRain ? (
            <Disclosure summary="Chart options">
              <label className="x-check"><input type="checkbox" checked={cmp.eco && mode === "actual"} disabled={mode !== "actual"} onChange={(e) => cmp.setEco(e.target.checked)} /> Ecological reference flow ({ECO_REF_CFS} cfs)</label>
              <p className="x-muted">{mode === "actual" ? "A contextual line on the river flow chart, not a measured series and not a universal threshold. It is not included in the table or CSV." : "Available in Actual values, where river flow is shown in cubic feet per second."}</p>
            </Disclosure>
          ) : undefined}
          controls={<CompareModeControl list={cmp.list} info={subtitle} />}
          plot={<><Plot kind={kind} mode={mode} eco={cmp.eco} typDaily={typDaily} data={data} idx={idx ?? data.length - 1} setIdx={setIdx} loading={s.periodLoading} /><InteractionHint /><CompareWith primary={primary} list={cmp.list} toggle={cmp.toggle} /></>}
          summary={<SelectedSummary reserveNote={mode === "norm" ? 32 : isRain ? 20 : 0} date={at.from === at.to ? fmtDate(at.from) : at.label}
              items={isRain
                ? mode === "norm" ? [{ label: agg === "daily" ? "Rainfall" : "Rainfall total", value: `${Math.round(rainPct(at, typDaily))}%`, unit: "of typical", tone: "rain" }] : [{ label: agg === "daily" ? "Rainfall" : "Rainfall total", value: at.rain.toFixed(2), unit: "in", tone: "rain" }]
                : mode === "norm" ? [{ label: "River flow", value: `${Math.round(at.pctOfTypical)}%`, unit: "of typical", tone: "primary" }] : [{ label: "River flow", value: at.flow.toFixed(1), unit: "cfs", tone: "primary" }]}
              note={mode === "norm" ? pctNote(isRain ? rainPct(at, typDaily) : at.pctOfTypical) : (isRain && at.rain === 0 ? "No rainfall recorded" : undefined)} />}
          takeaway={isRain
            ? <Takeaway title={patternTitle}>{total === 0 ? "No rainfall was recorded in the selected period." : <><strong>{total.toFixed(2)} in</strong> of rain was recorded across {days} {days === 1 ? unitWord[0] : unitWord[1]}. Overall rainfall remained {pct < 95 ? "below typical" : pct > 105 ? "above typical" : "near typical"}.</>}</Takeaway>
            : <Takeaway title={patternTitle}>River flow averaged <strong>{mean}% of typical</strong> and {flowVerb} {end.flow.toFixed(1)} cfs{flowVerb === "ended at" ? "" : " by the end of the period"}.</Takeaway>}
           />
      )}

      <section className="x-block td-why" aria-labelledby="why-h">
        <h2 id="why-h">{t2("Why it matters")}</h2>
        {isRain ? (
          <>
          <p>Below-typical rainfall can reduce groundwater recharge and contribute to lower river flow later.</p>
          <p>Rainfall takes time to move through the watershed. Some water reaches the river within days as runoff, while some soaks into the ground and may take much longer to reach the river. The trends in these charts are illustrative and do not show measured delays.</p>
          </>
        ) : (
          <>
            <p>Lower river flow means less water is available for river habitat and local water supplies.</p>
            <p className="ch-helper">Flow alone does not indicate whether water is safe to use.</p>
          </>
        )}
      </section>

      {!isRain && pct < 95 && <RiverLife kind="lowflow" link />}

      {!isRain && (
        <section className="x-block td-plain" aria-labelledby="affect-h">
          <h2 id="affect-h">What can affect river flow?</h2>
          <p>Rainfall, groundwater, season, and human water use can all influence river flow.</p>
          <p className="ch-helper">Conditions occurring at the same time do not necessarily mean one caused the other.</p>
        </section>
      )}
      {!isRain && <SeasonalContext measure="river" />}

      <ConditionChain current={isRain ? "rain" : "river"} />

      {!cmp.list.length && <div className="td-data">
        <DataActions tableOpen={table} onToggleTable={() => setTable((x) => !x)} onDownload={download} status={note} describe={`${title}, ${rangeText(p)}`} />
        {table && (
          <div className="x-table-wrap">
            <table className="x-table">
              <caption className="x-sr">{title}, {rangeText(p)}, {obsLabel(kind, agg)}, illustrative trend</caption>
              <thead><tr><th scope="col">{agg === "daily" ? "Date" : agg === "weekly" ? "Week" : "Month"}</th>{isRain ? <th scope="col">Rainfall (in)</th> : <><th scope="col">River flow (cfs)</th><th scope="col">Typical (cfs)</th></>}</tr></thead>
              <tbody>{[...data].reverse().map((d) => (<tr key={d.from}><th scope="row">{agg === "weekly" ? `${fmtDate(d.from)} – ${fmtDate(d.to)}` : d.label}</th>{isRain ? <td>{d.rain.toFixed(2)}</td> : <><td>{d.flow.toFixed(1)}</td><td>{TYPICAL_RIVER_CFS}</td></>}</tr>))}</tbody>
            </table>
          </div>
        )}
      </div>}

      <div className="td-acc">
        {!cmp.list.length && <ComparisonHelp m={m} scale={subtitle} />}
        <EvidencePanel rows={evRows} gaps={ev.gaps} method={t.method} />
      </div>

      <DataSourceSection m={m} />
      </div>
      {modal}
    </Screen>
  );
}
