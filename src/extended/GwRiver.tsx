import "./techDetails.css";
import { useEffect, useState } from "react";
import { Disclosure, Header, Icon, Screen, useStore } from "./core";
import { PeriodMenu } from "./PeriodControl";
import { GW_LAST_OBS, aggregationFor, aggregationLabel, buildPoints, fmtDate, gwPoints, periodFor, periodLabel, rangeText } from "./period";
import { ChartCard, ChartGrid, ChartLegend, ChartShell, DataActions, DateCursor, InteractionHint, SampleNotice, SegmentedControl, SelectedMarker, SelectedSummary, SeriesLabel, TypicalMarker, TYPICAL_GUTTER, linePts, Takeaway, ViewingPeriod, XAxisLabels, YAxisLabels, ct, gapPath, selectionHandlers, useChartWidth, xTickIndexes } from "../design-system/charts";

type Mode = "norm" | "actual";
type Row = { label: string; axis: string; from: string; to: string; river: number; riverCfs: number; depth: number | null; typicalDepth: number; lo: number; hi: number; cond: number | null };
const FT_PER_PCT = 0.093; // same sample mapping used for the groundwater percentage on Today

function useRows(): Row[] {
  const s = useStore();
  const p = s.period;
  const rv = buildPoints("river", s.valueFor("river"), p);
  const gw = gwPoints(p, Math.round(s.valueFor("ground")));
  return rv.map((r, i) => {
    const g = gw[i];
    const cond = g.observed === null ? null : Math.max(0, Math.min(140, 100 - (g.observed - g.typical) / FT_PER_PCT));
    return { label: r.label, axis: r.axis, from: r.from, to: r.to, river: r.river, riverCfs: r.riverCfs, depth: g.observed, typicalDepth: g.typical, lo: g.lo, hi: g.hi, cond: cond === null ? null : Math.round(cond * 10) / 10 };
  });
}

function Plot({ data, mode, idx, setIdx, loading }: { data: Row[]; mode: Mode; idx: number | null; setIdx: (i: number | null) => void; loading: boolean }) {
  const { ref, w } = useChartWidth();
  const N = data.length;
  const norm = mode === "norm";
  const narrow = w < 360;
  const H = 342, L = TYPICAL_GUTTER, R = norm ? 22 : 54, T = 56, B = 38;
  const plotW = w - L - R, plotH = H - T - B;
  const x = (i: number) => L + (i / Math.max(1, N - 1)) * plotW;
  const yN = (v: number) => T + (1 - v / 140) * plotH;
  const yC = (v: number) => T + (1 - v / 120) * plotH;
  const depths = data.flatMap((d) => [d.lo, d.hi, ...(d.depth !== null ? [d.depth] : [])]);
  const dmin = Math.floor((Math.min(...depths) - 0.4) / 2) * 2, dmax = Math.ceil((Math.max(...depths) + 0.4) / 2) * 2;
  // Depth axis is inverted so deeper (larger) values sit lower, matching "less groundwater" lower on the chart.
  const yD = (v: number) => T + ((v - dmin) / (dmax - dmin)) * plotH;
  const dTicks: number[] = [];
  for (let v = dmin; v <= dmax; v += dmax - dmin > 12 ? 4 : 2) dTicks.push(v);
  const leftTicks = norm ? [0, 25, 50, 75, 125] : [0, 30, 60, 90, 120];
  const yRiver = norm ? yN : yC;
  const riverVals = data.map((d) => (norm ? d.river : d.riverCfs));
  const gwVals = data.map((d) => (norm ? d.cond : d.depth));
  const yGw = norm ? yN : yD;
  const lastGwIdx = gwVals.map((v, i) => (v !== null ? i : -1)).filter((i) => i >= 0).pop() ?? 0;
  const a = idx !== null ? data[idx] : null;
  const px = a ? x(idx!) : 0;
  const last = data[N - 1];
  return (
    <ChartCard innerRef={ref} loading={loading}>
      <svg width={w} height={H} role="img"
        aria-label={`Comparison chart, ${data[0].label} to ${last.label}. River flow in blue and groundwater in brown on one timeline${norm ? ", both compared with seasonal typical" : ", river flow in cubic feet per second and groundwater depth in feet below ground"}. A data table is available below.`}
        {...selectionHandlers({ ref, L, plotW, N, idx, setIdx })}>
        <g id="Scale titles">
          {norm ? (
            <text x={L} y={16} fontSize="14" fontWeight="800" fill="var(--teal)">Percent of typical</text>
          ) : (<>
            <text x={L} y={16} fontSize="14" fontWeight="800" fill="var(--teal)">River flow</text>
            <text x={L} y={33} fontSize="12" fontWeight="600" fill={ct.axis}>{narrow ? "cfs" : "Cubic feet per second (cfs)"}</text>
            <text x={w - R} y={16} textAnchor="end" fontSize="14" fontWeight="800" fill="#8E4A2A">Groundwater depth</text>
            <text x={w - R} y={33} textAnchor="end" fontSize="12" fontWeight="600" fill="#8E4A2A">{narrow ? "ft" : "ft below ground"}</text>
          </>)}
        </g>
        <ChartGrid ticks={leftTicks} y={yRiver} x1={L} x2={w - R} />
        <YAxisLabels id="Y axis / left" edge={0} ticks={leftTicks} y={yRiver} x={L} fmt={(v) => `${v}${norm ? "%" : ""}`} />
        {!norm && <YAxisLabels id="Y axis / Groundwater depth / right" side="right" ticks={dTicks} y={yD} x={w - R} color="#8E4A2A" />}
        {!norm && (<>
          <text x={w - R - 4} y={T + 14} textAnchor="end" fontSize="11" fontWeight="800" fill="#8E4A2A" stroke={ct.surface} strokeWidth="3" paintOrder="stroke">↑ Shallower</text>
          <text x={w - R - 4} y={T + plotH - 6} textAnchor="end" fontSize="11" fontWeight="800" fill="#8E4A2A" stroke={ct.surface} strokeWidth="3" paintOrder="stroke">↓ Deeper</text>
        </>)}
        {norm && <path d={`M${L} ${yN(100)}H${w - R}`} stroke={ct.reference} strokeWidth={ct.referenceLine} strokeDasharray="6 5" />}
        <path d={gapPath(riverVals, x, yRiver)} fill="none" stroke={ct.primary} strokeWidth={ct.linePrimary} strokeLinejoin="round" strokeLinecap="round" />
        <path d={gapPath(gwVals, x, yGw)} fill="none" stroke={ct.groundwater} strokeWidth={ct.lineSecondary} strokeLinejoin="round" strokeLinecap="round" />
        {norm && <TypicalMarker y={yN(100)} L={L} />}
        <SeriesLabel x={w - R - 2} y={yRiver(riverVals[N - 1]) - 9} color={ct.primary}>River flow</SeriesLabel>
        {gwVals[lastGwIdx] !== null && <SeriesLabel x={Math.min(x(lastGwIdx) + 6, w - R - 4)} y={yGw(gwVals[lastGwIdx] as number) + 18} anchor={x(lastGwIdx) > w * 0.6 ? "end" : "start"} color="#8E4A2A">{norm ? "Groundwater condition" : "Groundwater depth"}</SeriesLabel>}
        <XAxisLabels center idxs={xTickIndexes(N)} x={x} y={T + plotH + 18} last={N - 1} labels={(i) => data[i].axis} hide={(px0) => !!a && Math.abs(px0 - px) < 46} />
        {a && (
          <g id="Selected date">
            <DateCursor x={px} top={T} bottom={T + plotH} chip={{ label: a.axis }} bounds={[0, w]} />
            <SelectedMarker cx={px} cy={yRiver(riverVals[idx!])} color={ct.primary} />
            {gwVals[idx!] !== null && <SelectedMarker shape="diamond" cx={px} cy={yGw(gwVals[idx!] as number)} color={ct.groundwater} />}
          </g>
        )}
      </svg>
    </ChartCard>
  );
}

const corr = (xs: number[], ys: number[]) => {
  const n = xs.length; if (n < 4) return 0;
  const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sx = 0, sy = 0;
  for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sx += (xs[i] - mx) ** 2; sy += (ys[i] - my) ** 2; }
  return sx && sy ? sxy / Math.sqrt(sx * sy) : 0;
};

export function GwRiver() {
  const s = useStore();
  const p = s.period;
  const agg = aggregationFor(p);
  const data = useRows();
  const mode: Mode = s.prefs.mode;
  const setMode = (v: Mode) => s.setPrefs({ mode: v });
  const [idx, setIdx] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const [menu, setMenu] = useState(false);
  const [note, setNote] = useState("");
  useEffect(() => setIdx(null), [p]);
  const rangeStr = rangeText(p);
  const period = <ViewingPeriod label={periodLabel(p)} range={rangeStr} note={aggregationLabel[agg]} onOpen={() => setMenu(true)} />;
  const modal = menu && <PeriodMenu period={p} onSelect={s.setPeriod} onClose={() => setMenu(false)} />;

  if (agg === "single")
    return (<Screen><div className="td"><Header title="Groundwater & river flow" onBack /><ChartShell subtitle="Compared over the same period" period={period} state="empty" emptyTitle="Not enough data for a trend in Today view." emptyBody={<button className="x-btn x-btn-primary" onClick={() => s.setPeriod(periodFor("30d"))}>View past 30 days</button>} />{modal}</div></Screen>);

  const both = data.filter((d) => d.cond !== null);
  if (both.length === 0)
    return (<Screen><div className="td"><Header title="Groundwater & river flow" onBack /><ChartShell subtitle="Compared over the same period" period={period} state="nodata" emptyTitle="No groundwater observation in the selected period." emptyBody={<p>Latest groundwater observation: {fmtDate(GW_LAST_OBS)}. Choose a period that includes it.</p>} />{modal}</div></Screen>);

  const sel = idx !== null ? data[idx] : [...data].reverse().find((d) => d.cond !== null)!;
  const norm = mode === "norm";
  const riverWord = sel.river < 97 ? "below typical" : sel.river > 103 ? "above typical" : "near typical";
  const gwWord = sel.depth === null ? null : sel.depth > sel.hi ? "deeper than typical" : sel.depth < sel.lo ? "shallower than typical" : "within the typical range";
  const r = corr(both.map((d) => d.river), both.map((d) => d.cond as number));
  const avgRiver = both.reduce((a, d) => a + d.river, 0) / both.length;
  const avgCond = both.reduce((a, d) => a + (d.cond as number), 0) / both.length;
  const lastShared = both[both.length - 1];
  const delayed = lastShared.to < p.end;
  const takeaway = r > 0.5 && avgRiver < 97 && avgCond < 97
    ? "Over this period, lower groundwater conditions generally align with lower river flow. This suggests groundwater helps support streamflow between storms."
    : r > 0.5 ? "Over this period, groundwater conditions and river flow generally moved together."
    : "Over this period, groundwater conditions and river flow did not move together clearly.";

  const csv = () => {
    const rows = ["period_start,period_end,aggregation,river_flow_cfs,river_flow_pct_of_typical,groundwater_depth_ft_below_ground,groundwater_condition_pct_of_typical,sample_data"];
    data.forEach((d) => rows.push(`${d.from},${d.to},${agg},${d.riverCfs},${d.river},${d.depth ?? ""},${d.cond ?? ""},true`));
    const url = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
    const el = document.createElement("a");
    el.href = url; el.download = `groundwater-and-river-flow-${p.start}_to_${p.end}-sample.csv`; el.click();
    URL.revokeObjectURL(url);
    setNote("CSV downloaded.");
  };

  return (
    <Screen><div className="td">
      <Header title="Groundwater & river flow" onBack />
      
      <ChartShell context="dual" subtitle="Compared over the same period" period={period}
        controls={<SegmentedControl label="Scale" value={mode} onChange={setMode} options={[{ id: "norm", label: "Compared with typical" }, { id: "actual", label: "Actual values" }]} />}
        plot={<>
          <Plot data={data} mode={mode} idx={idx ?? data.map((d) => d.cond !== null).lastIndexOf(true)} setIdx={setIdx} loading={s.periodLoading} />
          <p className="x-sr" aria-live="polite">{sel.label}: river flow {sel.riverCfs} cubic feet per second, {sel.river}% of typical; groundwater {sel.depth === null ? "no observation" : `${sel.depth} feet below ground, condition ${Math.round(sel.cond!)}% of typical`}.</p>
        </>}
        summary={<SelectedSummary date={sel.from === sel.to ? fmtDate(sel.from) : sel.label}
          items={norm
            ? [{ label: "River flow", value: `${Math.round(sel.river)}%`, unit: "of typical", tone: "primary" }, { label: "Groundwater condition", value: sel.cond === null ? "No observation" : `${Math.round(sel.cond)}%`, unit: "of typical", tone: "earth", missing: sel.cond === null }]
            : [{ label: "River flow", value: sel.riverCfs.toFixed(1), unit: "cfs", tone: "primary" }, { label: "Groundwater depth", value: sel.depth === null ? "No observation" : sel.depth.toFixed(1), unit: "ft below ground", tone: "earth", missing: sel.depth === null }]}
          note={`River flow: ${riverWord}${gwWord ? ` · Groundwater: ${gwWord}` : ""}`} />}
        takeaway={<Takeaway caveat="This chart shows an association, not proof of cause and effect.">{takeaway}</Takeaway>}
        hint={<p className="ch-hint"><span aria-hidden="true">Drag across the chart to compare groundwater and river flow on the same date.</span><span className="ch-sr">Touch, hover, or use the left and right arrow keys to compare groundwater and river flow on the same date.</span></p>}
        options={<>
          <p className="ch-why"><strong>Why this matters:</strong> When groundwater is lower, less water may be available to feed streams between rain events.</p>
          {delayed && <p className="ch-helper">Groundwater observations are delayed and end {fmtDate(lastShared.to)}; river flow continues. Missing days are left as gaps.</p>}
        </>}
        actions={<>
          <DataActions tableOpen={table} onToggleTable={() => setTable((t) => !t)} onDownload={csv} helper="Includes river flow and groundwater data for the selected period." status={note} />
          {table && (
            <div className="x-table-wrap">
              <table className="x-table">
                <caption className="x-sr">Groundwater and river flow, {rangeStr}, {aggregationLabel[agg]}, illustrative trend</caption>
                <thead><tr><th scope="col">{agg === "daily" ? "Date" : agg === "weekly" ? "Week" : "Month"}</th><th scope="col">River flow (cfs)</th><th scope="col">River flow (% typical)</th><th scope="col">Groundwater depth (ft)</th><th scope="col">Groundwater condition (% typical)</th></tr></thead>
                <tbody>{[...data].reverse().map((d) => (<tr key={d.from}><th scope="row">{agg === "weekly" ? `${fmtDate(d.from)} – ${fmtDate(d.to)}` : d.label}</th><td>{d.riverCfs}</td><td>{d.river}</td><td>{d.depth ?? "—"}</td><td>{d.cond ?? "—"}</td></tr>))}</tbody>
              </table>
            </div>
          )}
        </>}
        footer={<Disclosure summary="About this comparison"><ul className="x-bullets">
          <li>Compared with typical: both series are shown relative to their own seasonal typical (100%). Groundwater condition is derived from depth, so a lower line means the water table is deeper than usual.</li>
          <li>Actual values: river flow in cfs on the left axis, groundwater depth in feet below ground on the right axis. The depth axis is inverted: deeper is lower on the chart.</li>
          <li>Groundwater and river flow are shown for the same comparison period. Groundwater data can be delayed.</li>
          <li>Both series moving together is an association. Rainfall, season and water use also affect river flow.</li>
          <li>All values are sample, illustrative data.</li>
        </ul></Disclosure>} />

      <section className="x-block" aria-labelledby="gwr-rel">
        <h2 id="gwr-rel">Related</h2>
        <button className="x-row x-row-card" onClick={() => s.push({ name: "tech", id: "ground" })}><span><strong>Groundwater details</strong></span><Icon name="chevron" size={20} /></button>
        <button className="x-row x-row-card" onClick={() => s.push({ name: "tech", id: "river" })}><span><strong>River flow details</strong></span><Icon name="chevron" size={20} /></button>
        <button className="x-row x-row-card" onClick={() => s.push({ name: "rain-response" })}><span><strong>How rainfall affects river flow</strong></span><Icon name="chevron" size={20} /></button>
      </section>
      <SampleNotice />
      {modal}
    </div></Screen>
  );
}
