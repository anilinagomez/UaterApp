import "./techDetails.css";
import { useEffect, useState } from "react";
import { Disclosure, Header, Icon, Screen, useStore } from "./core";
import { PeriodMenu } from "./PeriodControl";
import { measurementFor, watershedOf } from "../data/conditions";
import { rainPct } from "./OverTime";
import { ECO_REF_CFS, RAIN_EVENT_IN, aggregationFor, fmtDate, periodFor, periodLabel, rainFlowPoints, rainTakeaway, rangeText, type Aggregation, type RainPoint } from "./period";
import { ChartCard, ChartGrid, ChartLegend, ChartShell, DataActions, DateCursor, InteractionHint, SampleNotice, SegmentedControl, TypicalMarker, TYPICAL_GUTTER, linePts, SelectedMarker, SelectedSummary, SeriesLabel, Takeaway, ViewingPeriod, XAxisLabels, YAxisLabels, ct, gapPath, monotone, niceMax, selectionHandlers, useChartWidth, xTickIndexes } from "../design-system/charts";

const BLUE = ct.primary;
const BLUE_FILL = ct.primaryFill;
const RAIN = ct.rain;
const ECO = ct.eco;

export const rainAggLabel: Record<Aggregation, string> = { single: "Latest observation", daily: "Daily values", weekly: "Weekly totals (rainfall) and averages (river flow)", monthly: "Monthly totals (rainfall) and averages (river flow)" };
const rainUnit: Record<Aggregation, string> = { single: "Inches", daily: "Inches per day", weekly: "Inches per week (total)", monthly: "Inches per month (total)" };

/** Compact miniature for Technical Details: rain bars above, flow line and area below, shared timeline. */
export function RainPreview({ points }: { points: RainPoint[] }) {
  const N = points.length, W = 300, H = 96;
  const maxR = Math.max(0.5, ...points.map((p) => p.rain));
  const maxF = Math.max(...points.map((p) => p.flow), ECO_REF_CFS) * 1.05;
  const x = (i: number) => 4 + (i / Math.max(1, N - 1)) * (W - 8);
  const bw = Math.max(1.5, (W / N) * 0.45);
  const fy = (v: number) => H - 4 - (v / maxF) * (H - 12);
  const line = monotone(points.map((p, i) => [x(i), fy(p.flow)] as [number, number]));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="96" preserveAspectRatio="none" aria-hidden="true" className="x-demand-preview">
      <path d={`${line}L${x(N - 1)} ${H - 4}L${x(0)} ${H - 4}Z`} fill={BLUE_FILL} opacity=".6" />
      {points.map((p, i) => p.rain > 0 && <rect key={i} x={x(i) - bw / 2} width={bw} y={H - 4 - (p.rain / maxR) * (H - 12)} height={(p.rain / maxR) * (H - 12)} fill={RAIN} />)}
      <path d={`M4 ${fy(ECO_REF_CFS)}H${W - 4}`} stroke={ECO} strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
      <path d={line} fill="none" stroke={BLUE} strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Chart({ data, agg, mode, typDaily, showRain, showEco: showEcoProp, idx, setIdx, loading }: { data: RainPoint[]; mode: "norm" | "actual"; typDaily: number; agg: Aggregation; showRain: boolean; showEco: boolean; idx: number | null; setIdx: (i: number | null) => void; loading: boolean }) {
  const { ref, w } = useChartWidth();
  const N = data.length;
  const norm = mode === "norm";
  const showEco = showEcoProp && !norm; // the ecological reference is a threshold, not a typical value
  const flowV = (d: RainPoint) => (norm ? d.pctOfTypical : d.flow);
  const rainV = (d: RainPoint) => (norm ? rainPct(d, typDaily) : d.rain);
  const narrow = w < 360;
  const L = TYPICAL_GUTTER, R = showRain ? 44 : 22, T = 56, B = 38, H = 336;
  const plotW = w - L - R, plotH = H - T - B;
  const x = (i: number) => L + (i / Math.max(1, N - 1)) * plotW;
  const bw = Math.max(2, Math.min(10, (plotW / N) * 0.45));
  const maxNorm = niceMax(Math.max(150, ...data.map(flowV), ...data.map(rainV)) * 1.05);
  const maxRain = norm ? maxNorm : niceMax(Math.max(0.5, ...data.map((d) => d.rain)));
  const maxFlow = norm ? maxNorm : niceMax(Math.max(...data.map((d) => d.flow), showEco ? ECO_REF_CFS : 0) * 1.1);
  // Left axis belongs to river flow only. Right axis belongs to rainfall bars only.
  const fy = (v: number) => T + (1 - v / maxFlow) * plotH;
  const ry = (v: number) => T + (1 - v / maxRain) * plotH;
  const flowLine = monotone(data.map((d, i) => [x(i), fy(flowV(d))] as [number, number]));
  const xi = Array.from(new Set([0, Math.round((N - 1) / 3), Math.round(((N - 1) * 2) / 3), N - 1]));
  const ticks = [0, 0.5, 1];
  const a = idx !== null ? data[idx] : null;
  const px = a ? x(idx!) : 0, py = a ? fy(flowV(a)) : 0;
  return (
    <ChartCard innerRef={ref} loading={loading}>
      <svg width={w} height={H} role="img"
        aria-label={`Combined chart: river flow line on the left scale in cubic feet per second${showRain ? " and rainfall bars on the right scale in inches" : ""}, one shared timeline, ${data[0].label} to ${data[N - 1].label}. A data table is available below.`}
        {...selectionHandlers({ ref, L, plotW, N, idx, setIdx })}>
        <g id="Scale titles">
          <text x={L} y={16} fontSize="14" fontWeight="800" fill="var(--teal)">{norm ? "Percent of typical" : "River flow"}</text>
          <text x={L} y={33} fontSize="12" fontWeight="600" fill={ct.axis}>{norm ? "100% = typical for the same period" : narrow ? "cfs" : "Cubic feet per second (cfs)"}</text>
          {showRain && !norm && (<>
            <text x={w - R} y={16} textAnchor="end" fontSize="14" fontWeight="800" fill="#23749F">Rainfall</text>
            <text x={w - R} y={33} textAnchor="end" fontSize="12" fontWeight="600" fill="#23749F">{narrow ? "in/day" : "Inches per day"}</text>
          </>)}
        </g>
        <ChartGrid ticks={ticks.map((f) => f * maxFlow)} y={fy} x1={L} x2={w - R} />
        <YAxisLabels id="Y axis / River flow / Left" edge={0} ticks={ticks.map((f) => f * maxFlow).filter((v) => !(norm && Math.round(v) === 100))} y={fy} x={L} fmt={(v) => `${Math.round(v)}${norm ? "%" : ""}`} />
        {showRain && !norm && <YAxisLabels id="Y axis / Rainfall / Right" side="right" ticks={ticks.map((f) => f * maxRain)} y={ry} x={w - R} fmt={(v) => String(Math.round(v * 10) / 10)} color="#23749F" />}
        <g id="Plot area">
          <path d={`${flowLine}L${x(N - 1)} ${fy(0)}L${x(0)} ${fy(0)}Z`} fill={ct.primaryFill} opacity=".6" />
          {showRain && norm && <path id="Series / Rainfall" d={gapPath(data.map(rainV), x, ry)} fill="none" stroke={ct.rain} strokeWidth={ct.lineSecondary} strokeLinejoin="round" strokeLinecap="round" />}
          {showRain && !norm && (
            <g id="Series / Rainfall">
              {data.map((d, i) => d.rain > 0 && (<rect key={i} x={x(i) - bw / 2} width={bw} y={ry(rainV(d))} height={ry(0) - ry(rainV(d))} fill={i === idx ? "var(--rain)" : ct.rain} stroke={i === idx ? ct.selected : "none"} strokeWidth="1.5" rx="1" />))}
            </g>
          )}
          {norm && <path id="Series / Typical" d={`M${L} ${fy(100)}H${w - R}`} stroke={ct.reference} strokeWidth={ct.referenceLine} strokeDasharray="6 5" />}
          {showEco && <path id="Series / Ecological reference" d={`M${L} ${fy(ECO_REF_CFS)}H${w - R}`} stroke={ct.eco} strokeWidth="1.5" strokeDasharray="6 5" />}
          <path id="Series / River flow" d={flowLine} fill="none" stroke={ct.primary} strokeWidth={ct.linePrimary} strokeLinejoin="round" strokeLinecap="round" />
        </g>
        {norm && <TypicalMarker y={fy(100)} L={L} />}
        {norm && <SeriesLabel x={w - 4} y={fy(flowV(data[N - 1])) - 9} color={ct.primary}>River flow</SeriesLabel>}
        {norm && showRain && <SeriesLabel x={w - 4} y={ry(rainV(data[N - 1])) + 17} color="#23749F">Rainfall</SeriesLabel>}
        {showEco && <SeriesLabel x={L + 4} y={fy(ECO_REF_CFS) - 6} anchor="start" color="#B4543F">Ecological reference</SeriesLabel>}
        <XAxisLabels center idxs={xi} x={x} y={T + plotH + 18} last={N - 1} labels={(i) => data[i].axis} hide={(px0) => !!a && Math.abs(px0 - px) < 46} />
        {a && <DateCursor x={px} top={T} bottom={T + plotH} chip={{ label: a.axis }} bounds={[0, w]} />}
        {a && <SelectedMarker cx={px} cy={py} color={ct.primary} />}
        {a && showRain && norm && <SelectedMarker shape="diamond" cx={px} cy={ry(rainV(a))} color={ct.rain} />}
      </svg>
    </ChartCard>
  );
}

export function RainResponse() {
  const s = useStore();
  const p = s.period;
  const agg = aggregationFor(p);
  const riverNow = s.valueFor("river");
  const data = rainFlowPoints(p, riverNow);
  const mode = s.prefs.mode;
  const typDaily = measurementFor(watershedOf(s.river), "rain").typical / 30;
  const [showRain, setShowRain] = useState(true);
  const [showEco, setShowEco] = useState(true);
  const [idx, setIdx] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const [menu, setMenu] = useState(false);
  const [note, setNote] = useState("");
  useEffect(() => setIdx(null), [p]);
  const rangeStr = rangeText(p);

  const header = <Header title="How does the river respond to rainfall?" onBack />;
  const period = <ViewingPeriod label={periodLabel(p)} range={rangeStr} note={rainAggLabel[agg]} onOpen={() => setMenu(true)} />;
  const sub = "Rainfall can increase river flow, but the river may respond several days later.";

  if (agg === "single") {
    const d = data[0];
    return (
      <Screen><div className="td">
        {header}
        <ChartShell context="dual" subtitle={sub} period={period} state="empty" emptyTitle="Not enough data for a trend in Today view."
          emptyBody={<><p>Rainfall and river response need several days. Showing the latest day only.</p><button className="x-btn x-btn-primary" onClick={() => s.setPeriod(periodFor("7d"))}>View past 7 days</button></>} />
        <SelectedSummary date={fmtDate(d.from)} items={[{ label: "Rainfall", value: d.rain.toFixed(2), unit: "in", tone: "rain" }, { label: "River flow", value: d.flow.toFixed(1), unit: "cfs", tone: "primary" }]} />
        {menu && <PeriodMenu period={p} onSelect={s.setPeriod} onClose={() => setMenu(false)} />}
      </div></Screen>
    );
  }

  const at = data[idx ?? data.length - 1];
  const status = at.pctOfTypical < 100 ? "Below typical for this time of year" : "At or above typical for this time of year";
  const rainWord = agg === "daily" ? "Rainfall" : "Rainfall total";

  const download = () => {
    const rows = ["period_start,period_end,aggregation,rainfall_inches,river_flow_cfs,sample_data"];
    data.forEach((d) => rows.push(`${d.from},${d.to},${agg},${d.rain},${d.flow},true`));
    const url = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = `rainfall-and-river-flow-${p.start}_to_${p.end}-sample.csv`; a.click();
    URL.revokeObjectURL(url);
    setNote("CSV downloaded.");
  };

  return (
    <Screen><div className="td">
      {header}
      <ChartShell context="dual" subtitle={sub} period={period}
        controls={<SegmentedControl label="Scale" value={mode} onChange={(v) => s.setPrefs({ mode: v })} options={[{ id: "norm", label: "Compared with typical" }, { id: "actual", label: "Actual values" }]} />}
        plot={<>
          <Chart data={data} agg={agg} mode={mode} typDaily={typDaily} showRain={showRain} showEco={showEco} idx={idx ?? data.length - 1} setIdx={setIdx} loading={s.periodLoading} />
          <p className="x-sr" aria-live="polite">{at.label}: {rainWord} {at.rain > 0 ? `${at.rain.toFixed(2)} inches` : "none recorded"}, river flow {at.flow.toFixed(1)} cubic feet per second. {status}.</p>
        </>}
        summary={<SelectedSummary date={at.from === at.to ? fmtDate(at.from) : at.label}
          items={mode === "norm"
            ? [...(showRain ? [{ label: rainWord, value: `${Math.round(rainPct(at, typDaily))}%`, unit: "of typical", tone: "rain" as const }] : []), { label: "River flow", value: `${Math.round(at.pctOfTypical)}%`, unit: "of typical", tone: "primary" as const }]
            : [...(showRain ? [{ label: rainWord, value: at.rain.toFixed(2), unit: "in", tone: "rain" as const }] : []), { label: "River flow", value: at.flow.toFixed(1), unit: "cfs", tone: "primary" as const }]}
          note={mode === "norm" ? <span className={`x-chip ${at.pctOfTypical < 95 ? "x-chip-warn" : "x-chip-ok"}`}>{at.pctOfTypical < 95 ? `${100 - Math.round(at.pctOfTypical)}% below typical` : at.pctOfTypical > 105 ? `${Math.round(at.pctOfTypical) - 100}% above typical` : "Typical"}</span> : <>{status}{(agg === "daily" ? at.rain >= RAIN_EVENT_IN : at.rain >= RAIN_EVENT_IN * 2) ? ". River response may occur several days later." : ""}</>} />}
        takeaway={<Takeaway caveat="The river may respond several days after rainfall.">{rainTakeaway(p, riverNow)}</Takeaway>}
        hint={<InteractionHint />}
        legend={<ChartLegend items={mode === "norm" ? [...(showRain ? [{ kind: "line" as const, color: ct.rain, label: "Rainfall" }] : []), { kind: "line" as const, color: ct.primary, label: "River flow" }, { kind: "dashed" as const, label: "Typical (100%)" }] : [...(showRain ? [{ kind: "bar" as const, label: "Rainfall" }] : []), { kind: "area", label: "Observed river flow" }, ...(showEco ? [{ kind: "dashed" as const, color: ct.eco, label: "Ecological reference flow" }] : [])]} />}
        options={<Disclosure summary="Chart options">
          <fieldset className="x-fieldset">
            <legend>Show series</legend>
            <label className="x-check"><input type="checkbox" checked disabled /> River flow <span className="x-muted">essential series</span></label>
            <label className="x-check"><input type="checkbox" checked={showRain} onChange={(e) => setShowRain(e.target.checked)} /> Rainfall</label>
            <label className="x-check"><input type="checkbox" checked={showEco} onChange={(e) => setShowEco(e.target.checked)} /> Ecological reference</label>
          </fieldset>
        </Disclosure>}
        actions={<>
          <DataActions tableOpen={table} onToggleTable={() => setTable((t) => !t)} onDownload={download} helper="Includes all chart data for the selected period, including series hidden from the chart." status={note} />
          {table && (
            <div className="x-table-wrap">
              <table className="x-table">
                <caption className="x-sr">Rainfall and river flow, {rangeStr}, {rainAggLabel[agg]}, illustrative trend</caption>
                <thead><tr><th scope="col">{agg === "daily" ? "Date" : agg === "weekly" ? "Week" : "Month"}</th><th scope="col">Rainfall (in)</th><th scope="col">River flow (cfs)</th></tr></thead>
                <tbody>{[...data].reverse().map((d) => (<tr key={d.from}><th scope="row">{agg === "weekly" ? `${fmtDate(d.from)} – ${fmtDate(d.to)}` : d.label}</th><td>{d.rain.toFixed(2)}</td><td>{d.flow.toFixed(1)}</td></tr>))}</tbody>
              </table>
            </div>
          )}
        </>}
        footer={<Disclosure summary="About this graphic">
          <ul className="x-bullets">
            <li>Rainfall (right scale) and river flow (left scale) share one plot and one date timeline, with different units. Nothing is shifted to show a delay, and no delay length has been calculated.</li>
            <li>The ecological reference is a contextual line, not a measured series, and not a universal threshold. It is not included in the table or CSV.</li>
            <li>The period is shared with Technical Details. Changing it here changes it there.</li>
            <li>This prototype uses sample, illustrative data. Real sources, stations and dates will show here once connected.</li>
          </ul>
        </Disclosure>} />

      <section className="x-card" aria-labelledby="why-delay">
        <h2 id="why-delay">Why the delay?</h2>
        <p>Rainfall takes time to move through the watershed. Some water reaches the river within days as runoff, while some soaks into the ground and may take much longer to reach the river.</p>
        <button className="x-btn" onClick={() => s.push({ name: "learn", id: "watershed" })}>Learn how water moves <span aria-hidden="true">→</span></button>
      </section>

      <section className="x-block" aria-labelledby="related-h">
        <h2 id="related-h">Related</h2>
        <button className="x-row x-row-card" onClick={() => (s.stack[s.stack.length - 2]?.name === "tech" && s.stack[s.stack.length - 2]?.id === "rain" ? s.back() : s.push({ name: "tech", id: "rain" }))}><span><strong>Rainfall details</strong></span><Icon name="chevron" size={20} /></button>
        <button className="x-row x-row-card" onClick={() => s.push({ name: "tech", id: "ground" })}><span><strong>Groundwater conditions</strong></span><Icon name="chevron" size={20} /></button>
        <button className="x-row x-row-card" onClick={() => s.push({ name: "tech", id: "river" })}><span><strong>River flow details</strong></span><Icon name="chevron" size={20} /></button>
      </section>
      <SampleNotice />
      {menu && <PeriodMenu period={p} onSelect={s.setPeriod} onClose={() => setMenu(false)} />}
    </div></Screen>
  );
}
