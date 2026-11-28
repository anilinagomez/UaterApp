import "./techDetails.css";
import { useEffect, useState } from "react";
import { Disclosure, Header, Screen, useStore } from "./core";
import { ChartCard, ChartGrid, ChartLegend, ChartShell, DataActions, DateCursor, InteractionHint, SampleNotice, SegmentedControl, ModeControl, SelectedMarker, SelectedSummary, SeriesLabel, TypicalLabel, TypicalMarker, PlotHeader, UNIT_SHORT, COND_TEXT, TYPICAL_GUTTER, GUTTER_L, GUTTER_R, linePts, Takeaway, ViewingPeriod, XAxisLabels, YAxisLabels, ct, gapPath, selectionHandlers, useChartWidth, xTickIndexes } from "../design-system/charts";
import { aggregationFor, aggregationLabel, buildPoints, fmtDate, meanOf, periodContext, periodFor, periodLabel, rangeText, type Point } from "./period";

const TYPICAL_RIVER_CFS = 90;
const BLUE = ct.primary;
const BLUE_FILL = ct.primaryFill;
const CORAL = ct.secondary;
const GREY = ct.reference;

/** Simplified, label-free preview used inside Technical Details. */
export function DemandPreview({ points }: { points: Point[] }) {
  const N = points.length;
  const W = 300, H = 90, y = (v: number) => H - 8 - (v / 140) * (H - 16), x = (i: number) => (i / Math.max(1, N - 1)) * W;
  const line = (k: "river" | "demand") => points.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d[k]).toFixed(1)}`).join("");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="90" preserveAspectRatio="none" aria-hidden="true" className="x-demand-preview">
      <path d={`${line("river")}L${W} ${H}L0 ${H}Z`} fill={BLUE_FILL} />
      <path d={line("river")} fill="none" stroke={BLUE} strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <path d={`M0 ${y(100)}H${W}`} stroke={GREY} strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
      <path d={line("demand")} fill="none" stroke={CORAL} strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

type Mode = "norm" | "actual";

function Chart({ data, mode, showDemand, showTypical, idx, setIdx, loading }: { data: Point[]; mode: Mode; showDemand: boolean; showTypical: boolean; idx: number | null; setIdx: (i: number | null) => void; loading: boolean }) {
  const { ref, w } = useChartWidth();
  const N = data.length;
  const H = 262, L = mode === "norm" ? TYPICAL_GUTTER : GUTTER_L, R = GUTTER_R, T = mode === "norm" ? 24 : 44, B = 38;
  const max = mode === "norm" ? 140 : 120;
  const ticks = mode === "norm" ? [0, 25, 50, 75, 125] : [0, 30, 60, 90, 120]; // the Typical marker replaces the 100% tick
  const x = (i: number) => L + (i / (N - 1)) * (w - L - R);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const rv = (d: Point) => (mode === "norm" ? d.river : d.riverCfs);
  const dv = (d: Point) => (mode === "norm" ? d.demand : d.demandCfs);
  const riverPath = gapPath(data.map(rv), x, y);
  const demandPath = gapPath(data.map(dv), x, y);
  const typicalY = y(mode === "norm" ? 100 : TYPICAL_RIVER_CFS);
  const xi = Array.from(new Set([0, Math.round((N - 1) / 3), Math.round(((N - 1) * 2) / 3), N - 1]));
  const last = data[N - 1];
  const a = idx !== null ? data[idx] : null;
  const px = a ? x(idx!) : 0;
  return (
    <ChartCard innerRef={ref} loading={loading}>
      <svg width={w} height={H} role="img"
        aria-label={`Line chart, ${data[0].label} to ${last.label}. River flow ends at ${Math.round(last.river)}% of typical${showDemand ? `, water use at ${Math.round(last.demand)}%` : ""}. A data table is available below.`}
        {...selectionHandlers({ ref, L, plotW: w - L - R, N, idx, setIdx })}>
        <ChartGrid ticks={ticks} y={y} x1={L} x2={w - R} />
        <YAxisLabels edge={0} ticks={ticks} y={y} x={L} fmt={(t) => `${t}${mode === "norm" ? "%" : ""}`} />
        <XAxisLabels center idxs={xTickIndexes(N)} x={x} y={H - B + 18} last={N - 1} labels={(i) => data[i].axis} hide={(px0) => !!a && Math.abs(px0 - px) < 46} />
        <path d={`${riverPath}L${x(N - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} fill={BLUE_FILL} />
        {showTypical && <path d={`M${L} ${typicalY}H${w - R}`} stroke={GREY} strokeWidth={ct.referenceLine} strokeDasharray="6 5" />}
        <path d={riverPath} fill="none" stroke={BLUE} strokeWidth={ct.linePrimary} strokeLinejoin="round" strokeLinecap="round" />
        {showDemand && <path d={demandPath} fill="none" stroke={CORAL} strokeWidth={ct.lineSecondary} strokeLinejoin="round" strokeLinecap="round" />}
        {showTypical && mode === "norm" && <TypicalMarker y={typicalY} L={L} />}
        {showTypical && mode !== "norm" && <TypicalLabel text="Typical" y={typicalY} xMin={L} xMax={w - R} yMin={T} lines={[linePts(data.map(rv), x, y), ...(showDemand ? [linePts(data.map(dv), x, y)] : [])]} cursorX={a ? px : null} />}
        {mode === "norm" && <SeriesLabel x={w - R - 2} y={y(rv(last)) - 9} color={BLUE}>River flow</SeriesLabel>}
        {mode === "norm" && showDemand && <SeriesLabel x={w - R - 2} y={y(dv(last)) - 9} color="var(--text-demand)">Water use</SeriesLabel>}
        {mode !== "norm" && <PlotHeader x={0} y={22} names={[{ name: "River flow", color: COND_TEXT.river }, ...(showDemand ? [{ name: "Water use", color: COND_TEXT.demand }] : [])]} unit={UNIT_SHORT.river} />}
        {a && (
          <g id="Selected date">
            <DateCursor x={px} top={T} bottom={H - B} chip={{ label: a.axis }} bounds={[L, w - Math.max(0, R - GUTTER_R)]} />
            <SelectedMarker cx={px} cy={y(rv(a))} color={BLUE} />
            {showDemand && <SelectedMarker shape="diamond" cx={px} cy={y(dv(a))} color={CORAL} />}
          </g>
        )}
      </svg>
    </ChartCard>
  );
}

const dirWord = (m: number) => (m < 97 ? "below" : m > 103 ? "above" : "near");

export function Demand() {
  const s = useStore();
  const p = s.period;
  const { mode, showDemand, showTypical } = s.prefs;
  const agg = aggregationFor(p);
  const data = buildPoints("river", s.valueFor("river"), p);
  const [idx, setIdx] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const [note, setNote] = useState("");
  useEffect(() => setIdx(null), [p]);

  const typical = mode === "norm" ? true : showTypical;
  const rangeStr = rangeText(p);

  const header = <Header title="River flow & water use" onBack />;
  const period = <ViewingPeriod label={periodLabel(p)} range={rangeStr} note={aggregationLabel[agg]} />;

  if (data.length < 3)
    return (
      <Screen><div className="td">
        {header}
        <ChartShell state="empty" subtitle="Compared with seasonal typical (100%)" period={period} emptyTitle="Not enough data for a trend in Today view."
          emptyBody={<><p>Choose a longer period.</p><button className="x-btn x-btn-primary" onClick={() => s.setPeriod(periodFor("7d"))}>View past 7 days</button></>} />
      </div></Screen>
    );

  const at = data[idx ?? data.length - 1];
  const riverMean = meanOf(data.map((d) => ({ ...d, value: d.river })));
  const demandMean = meanOf(data.map((d) => ({ ...d, value: d.demand })));
  const fv = (v: number, cfs: number) => (mode === "norm" ? `${Math.round(v)}%` : cfs.toFixed(1));
  const unit = mode === "norm" ? "of typical" : "cfs";

  const download = () => {
    const rows = ["period_start,period_end,aggregation,river_flow_pct_of_typical,municipal_use_pct_of_typical,river_flow_cfs,municipal_use_cfs_converted,sample_data"];
    data.forEach((d) => rows.push(`${d.from},${d.to},${agg},${d.river},${d.demand},${d.riverCfs},${d.demandCfs},true`));
    const url = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = `river-flow-and-municipal-demand-${p.start}_to_${p.end}-sample.csv`; a.click();
    URL.revokeObjectURL(url);
    setNote("CSV downloaded.");
  };

  return (
    <Screen><div className="td">
      {header}
      <ChartShell context="compared" period={period} scaleNote="Compared with seasonal typical (100%)"
        controls={<ModeControl value={mode} onChange={(m) => s.setPrefs({ mode: m })} />}
        plot={<>
          <Chart data={data} mode={mode} showDemand={showDemand} showTypical={typical} idx={idx ?? data.length - 1} setIdx={setIdx} loading={s.periodLoading} />
          <p className="x-sr" aria-live="polite">{at.label}: river flow {mode === "norm" ? `${Math.round(at.river)}% of typical` : `${at.riverCfs} cfs`}{showDemand ? `, water use ${mode === "norm" ? `${Math.round(at.demand)}% of typical` : `${at.demandCfs} cfs`}` : ""}.</p>
        </>}
        summary={<SelectedSummary date={at.from === at.to ? fmtDate(at.from) : at.label}
          items={[{ label: "River flow", value: fv(at.river, at.riverCfs), unit, tone: "primary" }, ...(showDemand ? [{ label: "Water use", value: fv(at.demand, at.demandCfs), unit, tone: "secondary" as const }] : [])]} />}
        takeaway={<Takeaway caveat="These trends occur at the same time but do not show cause and effect.">
          River flow stayed {dirWord(riverMean)} typical{showDemand ? <> while water use stayed {dirWord(demandMean)} typical</> : null}.
        </Takeaway>}
        hint={<InteractionHint />}
        options={<Disclosure summary="Chart options">
          <fieldset className="x-fieldset">
            <legend>Show series</legend>
            <label className="x-check"><input type="checkbox" checked disabled /> River flow <span className="x-muted">required</span></label>
            <label className="x-check"><input type="checkbox" checked={showDemand} onChange={(e) => s.setPrefs({ showDemand: e.target.checked })} /> Water use</label>
            <label className="x-check"><input type="checkbox" checked={typical} disabled={mode === "norm"} onChange={(e) => s.setPrefs({ showTypical: e.target.checked })} /> Seasonal typical {mode === "norm" && <span className="x-muted">required</span>}</label>
          </fieldset>
        </Disclosure>}
        actions={<>
          <DataActions tableOpen={table} onToggleTable={() => setTable((t) => !t)} onDownload={download} helper="Includes river flow and water use data for the selected period." status={note} />
          {table && (
            <div className="x-table-wrap">
              <table className="x-table">
                <caption className="x-sr">River flow and water use, {rangeStr}, {aggregationLabel[agg]}, illustrative trend</caption>
                <thead><tr><th scope="col">{agg === "daily" ? "Date" : agg === "weekly" ? "Week" : "Month"}</th><th scope="col">River flow (% typical)</th><th scope="col">Water use (% typical)</th><th scope="col">River (cfs)</th><th scope="col">Water use (cfs, converted)</th></tr></thead>
                <tbody>{[...data].reverse().map((d) => (<tr key={d.from}><th scope="row">{agg === "weekly" ? `${fmtDate(d.from)} – ${fmtDate(d.to)}` : d.label}</th><td>{d.river}</td><td>{d.demand}</td><td>{d.riverCfs}</td><td>{d.demandCfs}</td></tr>))}</tbody>
              </table>
            </div>
          )}
        </>}
        footer={<Disclosure summary="About this comparison">
          <ul className="x-bullets">
            <li>Each series is compared with its own seasonal baseline, so 100% means typical for the time of year. This lets two different quantities share one scale.</li>
            <li>Actual values shows river flow in cubic feet per second (cfs). Water use is converted to cfs so it fits the same axis.</li>
            <li>The analysis period is chosen once on Technical Details. It is not the baseline period, which is not defined in this prototype.</li>
            <li>Both lines move together in time. That is a correlation and does not prove one causes the other. Rainfall, groundwater, season and other factors also affect river flow.</li>
            <li>All values are sample, illustrative data. Real sources and dates will show here once connected.</li>
          </ul>
        </Disclosure>} />
      <SampleNotice />
    </div></Screen>
  );
}
