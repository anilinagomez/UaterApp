import { ComparisonHelp, DataSourceSection } from "./RealData";
import { measurementFor, watershedOf } from "../data/conditions";
import { useEffect, useState } from "react";
import { Disclosure, Header, Icon, MapLink, Screen, useStore } from "./core";
import { PeriodMenu, PeriodSelector, StickyPeriod } from "./PeriodControl";
import "./techDetails.css";
import { EvidencePanel, evidenceFor } from "./Evidence";
import { tech } from "./data";
import { SeasonalContext, WaterJourneyCta } from "./Features";
import { CompareControls, DetailedLink, MultiPanel, useCompare } from "./MultiCompare";
import { EvidenceStatus } from "./summary";
import { useT } from "./shared";
import { RiverLife } from "./Wildlife";
import { ChartCard, ChartGrid, ChartLegend, ChartShell, DataActions, DateCursor, InteractionHint, SegmentedControl, SelectedMarker, SelectedSummary, SeriesLabel, TypicalMarker, TYPICAL_GUTTER, linePts, Takeaway, ViewingPeriod, XAxisLabels, YAxisLabels, ct, gapPath, selectionHandlers, useChartWidth } from "../design-system/charts";
import { GW_LAST_OBS, RANGE_DEEP, RANGE_SHALLOW, aggregationFor, fmtDate, gwAnalysis, gwCondition, gwLatest, gwPoints, periodContext, periodFor, periodLabel, rangeText, REF, type GwPoint } from "./period";

const BLUE = ct.primary;
const BAND = ct.range;
const TYPICAL = ct.referenceDark;
const gwAgg = { single: "Latest observation", daily: "Daily observations", weekly: "Weekly observations (averages)", monthly: "Monthly observations (averages)" } as const;

const FT_PER_PCT = 0.093; // same sample mapping used for the groundwater percentage on Today
const condOf = (d: GwPoint) => (d.observed === null ? null : Math.round(Math.max(0, Math.min(140, 100 - (d.observed - d.typical) / FT_PER_PCT)) * 10) / 10);

/** Compared with typical: groundwater condition as % of seasonal typical, 100 = typical. Same frame as the depth chart. */
function NormChart({ data, idx, setIdx, loading }: { data: GwPoint[]; idx: number | null; setIdx: (i: number | null) => void; loading: boolean }) {
  const { ref, w } = useChartWidth();
  const N = data.length;
  const H = 386, L = TYPICAL_GUTTER, R = 22, T = 44, B = 38;
  const plotW = w - L - R, plotH = H - T - B;
  const x = (i: number) => L + (i / Math.max(1, N - 1)) * plotW;
  const y = (v: number) => T + (1 - v / 140) * plotH;
  const ticks = [0, 25, 50, 75, 125]; // the Typical marker replaces the 100% tick
  const maxLabels = N <= 8 ? N : w < 340 ? 4 : 5;
  const xi = Array.from(new Set(Array.from({ length: maxLabels }, (_, k) => Math.round((k * (N - 1)) / Math.max(1, maxLabels - 1)))));
  const vals = data.map(condOf);
  const a = idx !== null ? data[idx] : null;
  const px = a ? x(idx!) : 0;
  const lastI = vals.reduce<number>((m, v, i) => (v !== null ? i : m), -1);
  return (
    <ChartCard innerRef={ref} loading={loading}>
      <svg width={w} height={H} role="img" aria-label={`Groundwater condition as a percentage of seasonal typical, ${data[0].label} to ${data[N - 1].label}. A data table is available below.`}
        {...selectionHandlers({ ref, L, plotW, N, idx, setIdx })}>
        <ChartGrid ticks={ticks} y={y} x1={L} x2={w - R} />
        <YAxisLabels ticks={ticks} y={y} x={L} fmt={(v) => `${v}%`} />
        <XAxisLabels center idxs={xi} x={x} y={T + plotH + 18} last={N - 1} labels={(i) => data[i].axis} hide={(px0) => !!a && Math.abs(px0 - px) < 46} />
        <path d={`M${L} ${y(100)}H${w - R}`} stroke={ct.referenceDark} strokeWidth={ct.referenceLine} strokeDasharray="6 5" />
        <path d={gapPath(vals, x, y)} fill="none" stroke={ct.primary} strokeWidth={ct.linePrimary} strokeLinejoin="round" strokeLinecap="round" />
        <TypicalMarker y={y(100)} L={L} />
        {lastI >= 0 && <SeriesLabel x={Math.min(x(lastI), w - R - 4)} y={y(vals[lastI] as number) + 20} anchor="end" color={ct.primary}>Groundwater</SeriesLabel>}
        {a && (
          <g id="Selected date">
            <DateCursor x={px} top={T - 10} bottom={T + plotH} chip={{ label: a.axis }} bounds={[0, w]} />
            {condOf(a) !== null ? <SelectedMarker cx={px} cy={y(condOf(a) as number)} color={ct.primary} /> : <SeriesLabel x={px < w / 2 ? px + 6 : px - 6} y={T + 12} anchor={px < w / 2 ? "start" : "end"} color="var(--teal-soft)">No observation</SeriesLabel>}
          </g>
        )}
      </svg>
    </ChartCard>
  );
}

function Chart({ data, agg, idx, setIdx, loading }: { data: GwPoint[]; agg: keyof typeof gwAgg; idx: number | null; setIdx: (i: number | null) => void; loading: boolean }) {
  const { ref, w } = useChartWidth();
  const N = data.length;
  const H = 386, L = TYPICAL_GUTTER, R = 22, T = 44, B = 38;
  const vals = data.flatMap((d) => [d.lo, d.hi, ...(d.observed !== null ? [d.observed] : [])]);
  const min = Math.floor((Math.min(...vals) - 0.4) / 2) * 2, max = Math.ceil((Math.max(...vals) + 0.4) / 2) * 2;
  const step = max - min > 12 ? 4 : 2;
  const ticks: number[] = [];
  for (let v = min; v <= max; v += step) ticks.push(v);
  const plotW = w - L - R, plotH = H - T - B;
  const x = (i: number) => L + (i / Math.max(1, N - 1)) * plotW;
  // Depth axis: smaller depth (closer to the surface) is higher. Labels are not inverted.
  const y = (v: number) => T + ((v - min) / (max - min)) * plotH;
  const maxLabels = N <= 8 ? N : w < 340 ? 4 : 5;
  const xi = Array.from(new Set(Array.from({ length: maxLabels }, (_, k) => Math.round((k * (N - 1)) / Math.max(1, maxLabels - 1)))));
  const band = `${data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d.lo).toFixed(1)}`).join("")}${[...data].map((d, i) => [d, i] as const).reverse().map(([d, i]) => `L${x(i).toFixed(1)} ${y(d.hi).toFixed(1)}`).join("")}Z`;
  const typ = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d.typical).toFixed(1)}`).join("");
  const a = idx !== null ? data[idx] : null;
  const obsIdx = data.map((d, i) => (d.observed !== null ? i : -1)).filter((i) => i >= 0);
  const labelIdx = obsIdx.length ? obsIdx[Math.floor(obsIdx.length * 0.3)] : 0;
  const last = data[N - 1];
  const px = a ? x(idx!) : 0;
  const diff = a && a.observed !== null ? Math.round((a.observed - a.typical) * 10) / 10 : null;
  return (
    <ChartCard innerRef={ref} loading={loading}>
      <svg width={w} height={H} role="img"
        aria-label={`Groundwater depth below land surface, ${data[0].label} to ${data[N - 1].label}. Observed water table, dashed typical water table, shaded typical seasonal range. A data table is available below. Chart points are explored by touch, pointer or the left and right arrow keys.`}
        {...selectionHandlers({ ref, L, plotW, N, idx, setIdx })}>
        <text x={L + 112} y={T - 17} fontSize="11" fontWeight="800" fill="var(--teal-soft)">ft below ground</text>
        <ChartGrid ticks={ticks} y={y} x1={L} x2={w - R} />
        <YAxisLabels ticks={ticks} y={y} x={L} />
        <text x={w - R} y={T - 16} textAnchor="end" fontSize="11" fontWeight="800" fill="var(--teal-soft)">Closer to surface ↑</text>
        <text x={w - R - 4} y={T + plotH - 6} textAnchor="end" fontSize="11" fontWeight="800" fill="var(--teal-soft)" stroke={ct.surface} strokeWidth="3" paintOrder="stroke">Deeper below ground ↓</text>
        <g id="Land surface">
          <path d={`M${L} ${T - 10}H${w - R}`} stroke="var(--stroke-primary)" strokeWidth="2" />
          <rect x={L + 2} y={T - 30} width="104" height="18" rx="9" fill={ct.surface} stroke="var(--stroke-primary)" strokeWidth="1.5" />
          <text x={L + 54} y={T - 17} textAnchor="middle" fontSize="11" fontWeight="800" fill="#7A5A28">Land surface ↑</text>
        </g>
        <path d={band} fill={ct.range} />
        <path d={typ} fill="none" stroke={ct.referenceDark} strokeWidth={ct.referenceLine} strokeDasharray="6 5" />
        <path d={gapPath(data.map((d) => d.observed), x, y)} fill="none" stroke={ct.primary} strokeWidth={ct.linePrimary} strokeLinejoin="round" strokeLinecap="round" />
        {obsIdx.length > 0 && <SeriesLabel x={x(labelIdx)} y={y(data[labelIdx].observed!) - 10} anchor="start" color={ct.primary}>Observed water table</SeriesLabel>}
        <SeriesLabel x={w - R - 4} y={y(a ? a.typical : last.typical) - 7} color={ct.referenceDark}>Typical water table</SeriesLabel>
        {!a && <SeriesLabel x={w - R - 6} y={y(last.lo) + 16} color="var(--teal-soft)">Typical seasonal range</SeriesLabel>}
        <XAxisLabels center idxs={xi} x={x} y={T + plotH + 18} last={N - 1} labels={(i) => data[i].axis} hide={(px0) => !!a && Math.abs(px0 - px) < 46} />
        {a && (
          <g id="Selected date">
            <DateCursor x={px} top={T - 10} bottom={T + plotH} chip={{ label: a.axis }} bounds={[0, w]} />
            {a.observed !== null ? (
              <>
                <SelectedMarker cx={px} cy={y(a.observed)} color={ct.primary} />
              </>
            ) : (
              <SeriesLabel x={px < w / 2 ? px + 6 : px - 6} y={T + 12} anchor={px < w / 2 ? "start" : "end"} color="var(--teal-soft)">No observation</SeriesLabel>
            )}
          </g>
        )}
      </svg>
    </ChartCard>
  );
}

export function DepthMeaning({ pct }: { pct: number }) {
  const latest = gwLatest(pct);
  const surfaceY = 28, waterY = 28 + Math.min(150, latest.observed * 6);
  return (
    <>
      <p>Monitoring wells report depth below the land surface, in feet. A larger depth means the water table is farther below the ground.</p>
      <svg viewBox="0 0 320 230" width="100%" role="img" aria-label={`Cross-section: the land surface at the top, unsaturated soil beneath it, and the water table ${latest.observed.toFixed(1)} feet below the surface.`} className="x-xsection">
        <rect x="0" y="0" width="320" height="230" fill="#E8F7FF" />
        <rect x="0" y={surfaceY} width="320" height={waterY - surfaceY} fill="#E3A94F" opacity=".55" />
        <rect x="0" y={waterY} width="320" height={230 - waterY} fill="#5B9BC5" opacity=".6" />
        <path d={`M0 ${surfaceY}H320`} stroke="var(--stroke-primary)" strokeWidth="3" />
        <path d={`M0 ${waterY}q20 -6 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0`} fill="none" stroke="var(--stroke-primary)" strokeWidth="2.5" />
        <path d={`M150 ${surfaceY + 6}V${waterY - 6}M144 ${surfaceY + 14}l6 -8 6 8M144 ${waterY - 14}l6 8 6 -8`} fill="none" stroke="#123F4A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <text x="164" y={(surfaceY + waterY) / 2 + 5} fontSize="16" fontWeight="800" fill="#123F4A">{latest.observed.toFixed(1)} ft</text>
        <text x="8" y="18" fontSize="12" fontWeight="800" fill="#123F4A" letterSpacing="1">LAND SURFACE</text>
        <text x="8" y={(surfaceY + waterY) / 2} fontSize="12" fontWeight="700" fill="var(--stroke-primary)">Unsaturated soil</text>
        <text x="8" y={waterY + 20} fontSize="12" fontWeight="800" fill="#123F4A" letterSpacing="1">WATER TABLE</text>
      </svg>
      <p className="x-muted">An educational sketch, not to scale and not a second data chart.</p>
    </>
  );
}

export function GwEvidence({ unavailable }: { unavailable: boolean }) {
  const s = useStore();
  const gwM = measurementFor(watershedOf(s.river), "ground");
  const p = s.period;
  const agg = aggregationFor(p);
  return (
    <>
      <dl className="x-facts">
        <div><dt>Measurement type</dt><dd>Depth to water below land surface (physical metric). Today’s percentage compares the current depth with the typical depth and the deepest level on record for this date.</dd></div>
        <div><dt>Unit</dt><dd>Feet below ground</dd></div>
        <div><dt>Monitoring source</dt><dd>{unavailable ? "None connected" : `${gwM.source} (real data snapshot)`}</dd></div>
        <div><dt>Well / station ID</dt><dd>{gwM.station.id} · {gwM.station.place}</dd></div>
        <div><dt>Latest observation</dt><dd>{unavailable ? "None" : `${fmtDate(GW_LAST_OBS)} (real reading). Snapshot date ${fmtDate(REF)}`}</dd></div>
        <div><dt>Data freshness</dt><dd>{unavailable ? "Unavailable" : "Provisional USGS data. Groundwater wells can report with a delay, and values can be revised."}</dd></div>
        <div><dt>Selected analysis period</dt><dd>{rangeText(p)}</dd></div>
        <div><dt>Aggregation</dt><dd>{gwAgg[agg]}</dd></div>
        <div><dt>Typical reference</dt><dd>{gwM.typicalNote} The shaded range is the 25th to 75th percentile for this date; the curve around it is illustrative.</dd></div>
        <div><dt>Limitations</dt><dd>One monitoring well represents conditions at one location, not groundwater everywhere in the watershed.</dd></div>
        <div><dt>Missing data</dt><dd>Days without an observation are shown as gaps and “—”, never as zero.</dd></div>
        <div><dt>Data status</dt><dd>Real data snapshot from USGS (current and typical values). The chart between them is an illustrative trend.</dd></div>
      </dl>
    </>
  );
}

export { gwCondition };


const gwTrendText = (trend: string, endWord: string) => {
  const head = trend.includes("deeper") ? "became deeper during the selected period" : trend.includes("shallower") ? "became shallower during the selected period" : trend.includes("within") ? "stayed within the typical range during the selected period" : "varied during the selected period";
  const tail = trend.includes("within") ? "" : endWord === "Deeper than typical" ? " and remained deeper than typical" : endWord === "Shallower than typical" ? " and ended shallower than typical" : " and ended within the typical range";
  return `Groundwater ${head}${tail}.`;
};

/** Groundwater Technical Details. One home per piece of information:
 *  current condition = now, viewing period = when, chart = change, selected date = exact values,
 *  pattern = interpretation, why it matters = relevance, evidence = verification. */
export function GroundwaterTech() {
  const s = useStore();
  const [menu, setMenu] = useState(false);
  const [unavail, setUnavail] = useState(false);
  const [evKey, setEvKey] = useState(0);
  const [evOpen, setEvOpen] = useState(false);
  const p = s.period;
  const agg = aggregationFor(p);
  const pct = Math.round(s.valueFor("ground"));
  const data = gwPoints(p, pct);
  const latest = gwLatest(pct);
  const analysis = gwAnalysis(data);
  const hasObs = data.some((d) => d.observed !== null);
  const mode = s.prefs.mode;
  const cmp = useCompare("ground");
  const testing = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("dev");
  const [idx, setIdx] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const [csv, setCsv] = useState<"idle" | "preparing" | "done" | "error">("idle");
  const [menuHint, setMenuHint] = useState(false);
  useEffect(() => setIdx(null), [p]);
  const rangeStr = rangeText(p);
  const f = (v: number | null) => (v === null ? "—" : v.toFixed(1));
  const status = pct < 95 ? "Below typical" : "Typical";

  const download = () => {
    setCsv("preparing");
    window.setTimeout(() => {
      try {
        const rows = ["date,observed_depth_ft_below_ground,typical_depth_ft_below_ground,typical_range_shallow_bound_ft,typical_range_deep_bound_ft,sample_data"];
        data.forEach((d) => rows.push(`${d.from}${d.from !== d.to ? `/${d.to}` : ""},${d.observed ?? ""},${d.typical},${d.lo},${d.hi},true`));
        const url = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
        const a = document.createElement("a");
        a.href = url; a.download = `groundwater-${p.start}_to_${p.end}-sample.csv`; a.click();
        URL.revokeObjectURL(url);
        setCsv("done");
      } catch { setCsv("error"); }
    }, 600);
  };

  const ev = evidenceFor("ground", p, { method: tech.ground.method, unavailable: unavail, groundHasGap: !data.every((d) => d.observed !== null) });
  const title = "Groundwater depth over time";
  const sub = "Depth below ground (ft)";

  const chartBlock = (() => {
    if (agg === "single")
      return <ChartShell subtitle={sub} state="empty" emptyTitle="Not enough data to show a groundwater trend for Today." emptyBody={<><p>Choose a longer period.</p><button className="x-btn" onClick={() => s.setPeriod(periodFor("30d"))}>View past 30 days</button></>} />;
    if (!hasObs)
      return <ChartShell subtitle={sub} state="nodata" emptyTitle="No groundwater observation in the selected period."
        emptyBody={<><p>Latest available: {fmtDate(GW_LAST_OBS)}</p><button className="x-btn" onClick={() => setMenu(true)}>Change viewing period</button></>} />;
    const lastObs = [...data].reverse().find((d) => d.observed !== null)!;
    const sel = idx !== null ? data[idx] : lastObs;
    const df = sel.observed !== null ? Math.round((sel.observed - sel.typical) * 10) / 10 : null;
    const isLatest = sel === lastObs;
    const patternTitle = p.id === "30d" ? "30-day pattern" : `${periodLabel(p)} pattern`;
    if (cmp.list.length)
      return <MultiPanel primary="ground" list={cmp.list} idx={idx} setIdx={setIdx} methodNote={(() => { const g = measurementFor(watershedOf(s.river), "ground"); return <p>{g.typicalNote}</p>; })()}
        controls={<CompareControls primary="ground" list={cmp.list} toggle={cmp.toggle} />}
        extra={<section className="x-block" aria-labelledby="gw-why">
            <h2 id="gw-why">Why it matters</h2>
            <p>Deeper groundwater can leave less water available to feed rivers and wells between rain events.</p>
            <p className="ch-helper">A monitoring well represents one location, not groundwater everywhere in the watershed.</p>
          </section>} />;
    return (
      <ChartShell context="multi" title={title} titleAs="h2" subtitle={mode === "norm" ? "Compared with seasonal typical (100%)" : sub}
        controls={<CompareControls primary="ground" list={cmp.list} toggle={cmp.toggle} />}
        plot={<>
          {mode === "norm" ? <NormChart data={data} idx={idx ?? data.indexOf(lastObs)} setIdx={setIdx} loading={s.periodLoading} /> : <Chart data={data} agg={agg} idx={idx ?? data.indexOf(lastObs)} setIdx={setIdx} loading={s.periodLoading} />}
          <p className="x-sr" aria-live="polite">{sel.label}: observed {sel.observed !== null ? `${sel.observed.toFixed(1)} feet below ground` : "no observation"}, typical {sel.typical.toFixed(1)} feet below ground{df !== null ? `, ${Math.abs(df).toFixed(1)} feet ${df > 0 ? "deeper" : "shallower"} than typical` : ""}.</p>
          <InteractionHint />
          {mode === "actual" && <ChartLegend hideOnMobile items={[{ kind: "line", color: ct.primary, label: "Observed water table" }, { kind: "dashed", color: ct.referenceDark, label: "Typical water table" }, { kind: "range", label: "Typical seasonal range" }]} />}
        </>}
        summary={<SelectedSummary date={sel.from === sel.to ? fmtDate(sel.from) : sel.label}
          items={mode === "norm"
            ? [{ label: "Groundwater condition", value: condOf(sel) === null ? "No observation" : `${Math.round(condOf(sel) as number)}%`, unit: "of typical", tone: "primary", missing: sel.observed === null }]
            : [
              { label: "Observed", value: sel.observed !== null ? sel.observed.toFixed(1) : "No observation", unit: "ft below ground", tone: "primary", missing: sel.observed === null },
              { label: "Typical", value: sel.typical.toFixed(1), unit: "ft below ground", tone: "neutral" },
            ]}
          note={mode === "norm" ? (condOf(sel) === null ? undefined : (() => { const c = Math.round(condOf(sel) as number); return <span className={`x-chip ${c < 95 ? "x-chip-warn" : "x-chip-ok"}`}>{c < 95 ? `${100 - c}% below typical` : c > 105 ? `${c - 100}% above typical` : "Typical"}</span>; })()) : <>{df !== null ? <><b>{Math.abs(df).toFixed(1)} ft {df > 0 ? "deeper" : df < 0 ? "shallower" : "same as"} than typical</b></> : null}{isLatest && sel.observed !== null ? <span className="ch-helper"> · Latest observation, data delayed</span> : null}</>} />}
        takeaway={analysis ? <Takeaway title={patternTitle}>{gwTrendText(analysis.trend, latest.condition)}</Takeaway> : <p className="ch-helper">Fewer than three observations fall in this period, so no trend is stated.</p>}
        options={
          <section className="x-block" aria-labelledby="gw-why">
            <h2 id="gw-why">Why it matters</h2>
            <p>Deeper groundwater can leave less water available to feed rivers and wells between rain events.</p>
            <p className="ch-helper">A monitoring well represents one location, not groundwater everywhere in the watershed.</p>
          </section>
        }        actions={<>
          <DataActions tableOpen={table} onToggleTable={() => setTable((t) => !t)} onDownload={download}
            csvLabel={csv === "idle" ? "Download CSV" : csv === "preparing" ? "Preparing CSV…" : csv === "done" ? "Download started ✓" : "Try again"} csvBusy={csv === "preparing"}
            describe={`${title}, ${rangeStr}`} error={csv === "error" ? "The CSV could not be prepared. Try again." : undefined} />
          {table && (
            <>
              <div className="x-table-wrap x-table-wide">
                <table className="x-table">
                  <caption className="x-sr">Groundwater depth, ft below ground, {rangeStr}, {gwAgg[agg]}, illustrative trend</caption>
                  <thead><tr><th scope="col">Date</th><th scope="col">Observed depth</th><th scope="col">Typical depth</th><th scope="col">Range, shallow bound</th><th scope="col">Range, deep bound</th></tr></thead>
                  <tbody>{[...data].reverse().map((d) => (<tr key={d.from}><th scope="row">{d.from === d.to ? d.label : `${fmtDate(d.from)} – ${fmtDate(d.to)}`}</th><td>{f(d.observed)}</td><td>{f(d.typical)}</td><td>{f(d.lo)}</td><td>{f(d.hi)}</td></tr>))}</tbody>
                </table>
                <p className="x-muted" style={{ padding: 8 }}>All values in ft below ground. — means no observation.</p>
              </div>
              <div className="x-groups" aria-label="Groundwater data, grouped by date">
                {[...data].reverse().map((d) => (
                  <section key={d.from} className="x-group">
                    <h3>{d.from === d.to ? d.label : `${fmtDate(d.from)} – ${fmtDate(d.to)}`}</h3>
                    {([["Observed depth", d.observed, d.observed === null ? "No observation" : d.to === GW_LAST_OBS ? "Delayed" : "Sample"], ["Typical depth", d.typical, "Reference"], ["Typical range — shallow", d.lo, "Reference"], ["Typical range — deep", d.hi, "Reference"]] as [string, number | null, string][]).map(([k, v, tag]) => (
                      <div key={k}><span>{k}</span><strong>{f(v)}</strong><span className="x-muted">ft below ground</span><span className="x-chip x-chip-quiet">{tag}</span></div>
                    ))}
                  </section>
                ))}
              </div>
            </>
          )}
        </>} />
    );
  })();

  return (
    <Screen>
      <StickyPeriod period={p} onOpen={() => setMenu(true)} target="period-main" />
      <div className="td">
      <Header title="Groundwater" eyebrow="TECHNICAL DETAILS" onBack />
      {unavail ? (
        <section className="x-card" role="status" aria-label="Groundwater unavailable">
          <p className="x-eyebrow">Current condition</p>
          <p className="x-card-title">No current groundwater observation available</p>
          <p>We don’t currently have a connected groundwater monitoring source for this watershed.</p>
          <button className="x-btn" onClick={() => { setEvOpen(true); setEvKey((k) => k + 1); window.setTimeout(() => document.getElementById("evidence-anchor")?.scrollIntoView({ block: "center" }), 50); }}>View data evidence</button>
        </section>
      ) : null}

      <div className="td-tied">
              <PeriodSelector id="period-main" period={p} onOpen={() => setMenu(true)} note={gwAgg[agg]} />
      <p className="x-muted" role="status" aria-live="polite">{s.periodLoading ? "Updating selected period…" : ""}</p>
      </div>

      {!unavail && chartBlock}
      {!unavail && <RiverLife kind="groundwater" />}
      {!unavail && <SeasonalContext measure="ground" />}

      {!unavail && (
        <Disclosure summary="How groundwater depth is measured">
          <DepthMeaning pct={pct} />
        </Disclosure>
      )}

      {!unavail && <WaterJourneyCta stage="ground" label="See how groundwater connects to the river →" />}

      {!unavail && !cmp.list.length && <ComparisonHelp m={measurementFor(watershedOf(s.river), "ground")} />}
      <span id="evidence-anchor" className="x-anchor" />
      <EvidencePanel k={evKey} open={evOpen} rows={ev.rows} gaps={ev.gaps} method={tech.ground.method} />

      {!unavail && <DataSourceSection m={measurementFor(watershedOf(s.river), "ground")} />}

      <DetailedLink primary="ground" list={cmp.list} />

      {testing && (
        <Disclosure summary="Prototype state (testing only)">
          <label className="x-check"><input type="checkbox" checked={unavail} onChange={(e) => setUnavail(e.target.checked)} /> Simulate: no connected groundwater source</label>
        </Disclosure>
      )}
      {menu && <PeriodMenu period={p} onSelect={s.setPeriod} onClose={() => setMenu(false)} />}
    </div></Screen>
  );
}
