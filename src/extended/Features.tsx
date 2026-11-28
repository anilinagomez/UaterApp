import "./techDetails.css";
import { useEffect, useState, type ReactNode } from "react";
import { Disclosure, Header, Icon, Screen, useStore } from "./core";
import { EvidenceStatus } from "./summary";
import { useT } from "./shared";
import { EvidencePanel } from "./Evidence";
import { MiniMap } from "./MapView";
import { PeriodMenu, PeriodSelector, StickyPeriod } from "./PeriodControl";
import { GW_LAST_OBS, REF, aggregationFor, buildPoints, fmtDate, gwLatest, gwPoints, periodFor, periodLabel, rainFlowPoints, rangeText, TYPICAL_RIVER_CFS } from "./period";
import { alertCategories, layerInfo, monCatOf, spots, whyHereByMission, whyHereBySpot, whyText, type Layer, type MonCat, type Spot, type WhyReason } from "./data";
import { projects as projectList } from "./projectsData";
import { ChartCard, ChartGrid, ChartShell, DataActions, DateCursor, InteractionHint, SegmentedControl, ModeControl, SelectedMarker, SelectedSummary, SeriesLabel, TypicalLabel, TypicalMarker, PlotHeader, UNIT_FULL, UNIT_SHORT, COND_TEXT, condKeyOf, TYPICAL_GUTTER, GUTTER_L, GUTTER_R, GUTTER_R_DUAL, linePts, Takeaway, XAxisLabels, YAxisLabels, ct, gapPath, niceMax, selectionHandlers, useChartWidth, xTickIndexes } from "../design-system/charts";
import { WildlifeArt, type SpeciesId } from "./Wildlife";
import { RealDataPanel } from "./RealData";
import { stationReading } from "../data/conditions";
import { Marker, type MarkerKind, type MarkerState } from "../design-system/icons";
import { WaterJourneyScene, WhyItMatters } from "./WaterJourneyScene";
import "./features.css";

/* =====================================================================
   Education / Water Journey
   ===================================================================== */
export type Stage = "rain" | "soil" | "ground" | "river" | "estuary";
const stageText: Record<Stage, string> = {
  rain: "Rain can run directly toward rivers or soak into the ground.",
  soil: "Soil temporarily stores water before it evaporates, moves deeper, or reaches streams.",
  ground: "Groundwater moves slowly underground and can help sustain rivers between storms.",
  river: "River flow reflects water arriving from rainfall, runoff, groundwater and other watershed processes.",
  estuary: "River water eventually reaches the coastal estuary and Great Marsh system.",
};
const nodes: Record<Stage, { x: number; y: number; label: string; fill: string }> = {
  rain: { x: 4, y: 30, label: "Rainfall", fill: "#cfe9f7" },
  soil: { x: 62, y: 100, label: "Soil", fill: "#e6c9a0" },
  ground: { x: 134, y: 178, label: "Groundwater", fill: "#a9cde6" },
  river: { x: 206, y: 100, label: "River flow", fill: "#8fc0de" },
  estuary: { x: 264, y: 30, label: "Estuary", fill: "#cfe3d3" },
};
const NW = 92, NH = 42;
// Which diagram parts light up for each stage.
const active: Record<Stage, string[]> = {
  rain: ["rain", "runoff", "p_rs"],
  soil: ["soil", "et", "p_rs", "p_sg"],
  ground: ["ground", "p_sg", "p_gr"],
  river: ["river", "runoff", "p_gr", "p_re"],
  estuary: ["estuary", "p_re"],
};

// Subtle ecology cues, shown only for the selected stage.
const eco: Partial<Record<Stage, { art: SpeciesId[]; text: string }>> = {
  ground: { art: ["trout"], text: "Supports river flow during dry periods" },
  river: { art: ["trout", "mayfly"], text: "Provides aquatic habitat" },
  estuary: { art: ["heron"], text: "Supports coastal and wetland species" },
};

export function WaterJourney({ initial }: { initial?: Stage }) {
  return <WaterJourneyScene initial={initial ?? "none"} />;
}

/** Entry used on Technical Details. Opens the same Water Journey module with the relevant stage highlighted. */
export function WaterJourneyCta({ stage, label }: { stage: Stage; label: string }) {
  const [open, setOpen] = useState(false);
  const t = useT();
  return (
    <section className="x-block" aria-label={t("Water journey")}>
      <button className="x-btn wj-cta" aria-expanded={open} onClick={() => setOpen((v) => !v)}>{t(label)}</button>
      {open && <WaterJourney initial={stage} />}
    </section>
  );
}

/* =====================================================================
   Chart / Seasonal Context
   ===================================================================== */
export function SeasonalContext({ measure }: { measure: "ground" | "river" }) {
  const t = useT();
  const L = 12, R = 328, T = 22, B = 90;
  const x = (m: number) => L + (m / 12) * (R - L);
  const y = (m: number) => B - ((Math.cos(((m - 3.5) / 12) * Math.PI * 2) + 1) / 2) * (B - T);
  const pts = Array.from({ length: 25 }, (_, i) => i / 2);
  const d = pts.map((m, i) => `${i ? "L" : "M"}${x(m).toFixed(1)} ${y(m).toFixed(1)}`).join("");
  const nowM = ((new Date(REF + "T12:00:00Z").getTime() - Date.UTC(new Date(REF).getUTCFullYear(), 0, 1)) / 86400000 / 365) * 12; // where the snapshot date falls in the year
  const hi = measure === "ground" ? "Usually shallower" : "Usually higher";
  const lo = measure === "ground" ? "Usually deeper" : "Usually lower";
  const seasons: [string, number][] = [["Winter", 1], ["Spring", 3.5], ["Summer", 6.5], ["Fall", 9.5]];
  return (
    <section className="sc" aria-label={t("Typical seasonal pattern")}>
      <h2>{t("Typical seasonal pattern")}</h2>
      <svg viewBox="0 0 340 124" role="img" aria-label={`${hi} in spring, ${lo.toLowerCase()} in late summer and fall. The marker shows where we are now in the year. Illustrative seasonal pattern.`}>
        {[2, 5, 8, 11].map((m) => <path key={m} d={`M${x(m)} ${T - 6}V${B + 4}`} stroke="var(--ink)" strokeOpacity=".2" strokeDasharray="3 4" />)}
        <path d={d} fill="none" stroke={ct.referenceDark} strokeWidth="3" strokeDasharray="6 5" strokeLinecap="round" />
        <text x={x(3.5)} y={13} textAnchor="middle">{t(hi)}</text>
        <text x={x(9.5)} y={B + 14} textAnchor="middle">{t(lo)}</text>
        <path d={`M${x(nowM)} ${T - 6}V${y(nowM)}`} stroke="var(--ink)" strokeWidth="2" />
        <circle cx={x(nowM)} cy={y(nowM)} r="6" fill={ct.primary} stroke="var(--ink)" strokeWidth="3" />
        <text x={x(nowM) + 9} y={T + 6} fontWeight="800" fill="var(--teal)">Now</text>
        {seasons.map(([n, m]) => <text key={n} x={x(m)} y={118} textAnchor="middle">{n}</text>)}
      </svg>
      <p className="td-note">Illustrative seasonal pattern · not connected data</p>
    </section>
  );
}

/* =====================================================================
   Monitoring / Station Detail
   ===================================================================== */
const monKind: Record<MonCat, MarkerKind> = { river: "river", rain: "rain", ground: "ground", quality: "quality", community: "observation" };
/** Monitoring marker: the shared Marker, keyed by monitoring category. */
export function MonitorMarker({ cat, size = 28, state = "default" }: { cat: MonCat; size?: number; state?: MarkerState }) {
  return <Marker kind={monKind[cat]} size={size} state={state} />;
}

/** Compact Technical Details style chart: observed line, typical reference, gaps left as gaps. */
export function MiniTrend({ layer }: { layer: Layer }) {
  const s = useStore();
  const p = s.period;
  const t = useT();
  const agg = aggregationFor(p);
  if (layer === "quality") return <p className="ch-helper">No connected data, so there is nothing to plot.</p>;
  if (agg === "single")
    return (<><p className="ch-helper">Not enough data for a trend in Today view.</p><button className="x-btn" onClick={() => s.setPeriod(periodFor("30d"))}>View past 30 days</button></>);
  const W = 340, H = 150, L = 8, R = 8, T = 16, B = 22;
  let obs: (number | null)[] = [], typ: (number | null)[] = [], labels: string[] = [];
  let bars = false;
  if (layer === "ground") { const g = gwPoints(p, s.valueFor("ground")); obs = g.map((d) => d.observed); typ = g.map((d) => d.typical); labels = g.map((d) => d.axis); }
  else if (layer === "river") { const r = rainFlowPoints(p, s.valueFor("river")); obs = r.map((d) => d.flow); typ = r.map(() => TYPICAL_RIVER_CFS); labels = r.map((d) => d.axis); }
  else { const r = rainFlowPoints(p, s.valueFor("river")); obs = r.map((d) => d.rain); bars = true; labels = r.map((d) => d.axis); }
  const all = [...obs, ...typ].filter((v): v is number => v !== null);
  let lo = Math.min(...all), hi = Math.max(...all);
  if (layer === "river") { lo = 0; hi = 120; }
  if (layer === "rain") { lo = 0; hi = Math.max(0.5, hi); }
  if (layer === "ground") { const pad = (hi - lo) * 0.15 || 1; lo -= pad; hi += pad; }
  const N = obs.length;
  const x = (i: number) => L + (i / Math.max(1, N - 1)) * (W - L - R);
  // Groundwater is a depth: deeper values sit lower on the chart.
  const y = (v: number) => (layer === "ground" ? T + ((v - lo) / (hi - lo)) * (H - T - B) : T + (1 - (v - lo) / (hi - lo)) * (H - T - B));
  const idxs = xTickIndexes(N);
  const lastVal = [...obs].reverse().find((v) => v !== null) ?? null;
  return (
    <>
      <svg className="st-trend" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${layerInfo[layer].label} over ${periodLabel(p)}${layer === "ground" ? ", depth below ground, deeper values lower" : ""}. Observed and typical reference. Missing observations are gaps.`}>
        {bars ? obs.map((v, i) => v !== null && v > 0 && <rect key={i} x={x(i) - 2} width="4" y={y(v)} height={y(0) - y(v)} fill={ct.rain} />)
          : <path d={gapPath(obs, x, y)} fill="none" stroke={ct.primary} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />}
        {!bars && <path d={gapPath(typ, x, y)} fill="none" stroke={ct.referenceDark} strokeWidth="2.5" strokeDasharray="6 5" />}
        {lastVal !== null && !bars && <SeriesLabel x={W - R} y={y(lastVal) - 8} color={ct.primary}>{t("Observed")}</SeriesLabel>}
        {!bars && typ.length > 0 && <TypicalLabel text="Typical" y={y(typ[N - 1] as number)} xMin={L} xMax={W - R} yMin={T} lines={[linePts(obs, x, y)]} />}
        {idxs.map((i) => <text key={i} x={x(i)} y={H - 6} fontSize="11" fontWeight="600" textAnchor={i === 0 ? "start" : i === N - 1 ? "end" : "middle"} fill={ct.axis}>{labels[i]}</text>)}
      </svg>
      {layer === "ground" && <p className="ch-helper">Depth below ground: deeper values appear lower.</p>}
    </>
  );
}

const typeLabel: Record<MonCat, string> = { river: "River gauge", rain: "Rain gauge", ground: "Groundwater well", quality: "Water-quality site", community: "Community location" };
const monitoringWhy: Record<MonCat, string> = {
  ground: "Groundwater can help sustain river flow between storms.",
  river: "River flow shows how much water is moving through the watershed.",
  rain: "Rainfall refills soil, groundwater and rivers.",
  quality: "Water quality shows what is in the river at one location.",
  community: "Community observations help show where more information is useful.",
};
const stageFor: Record<string, Stage> = { ground: "ground", river: "river", rain: "rain", quality: "river" };
const shortDate = (iso: string) => fmtDate(iso).replace(/, \d{4}$/, "");

function Reading({ spot }: { spot: Spot }) {
  const s = useStore();
  const layer = (spot.layers?.[0] ?? "river") as Layer;
  if (layer === "ground") {
    const g = gwLatest(s.valueFor("ground"));
    const deeper = g.diff > 0;
    return (
      <>
        <p className="st-big">{g.observed.toFixed(1)} <small>ft below ground</small></p>
        <p className="st-sub">{Math.abs(g.diff).toFixed(1)} ft {deeper ? "deeper" : "shallower"} than seasonal typical</p>
        <p className="x-chip-line"><span className={`x-chip ${g.condition === "Within typical range" ? "x-chip-ok" : "x-chip-warn"}`}>{g.condition}</span></p>
      </>
    );
  }
  if (layer === "river") {
    const r = rainFlowPoints(periodFor("30d"), s.valueFor("river"));
    const pct = Math.round(s.valueFor("river"));
    return (<><p className="st-big">{r[r.length - 1].flow.toFixed(1)} <small>cfs</small></p><p className="st-sub">{pct}% of typical river flow</p><p className="x-chip-line"><span className={`x-chip ${pct < 95 ? "x-chip-warn" : "x-chip-ok"}`}>{pct < 95 ? "Below typical" : "Typical"}</span></p></>);
  }
  if (layer === "rain") {
    const r = rainFlowPoints(periodFor("30d"), s.valueFor("river"));
    const total = r.reduce((a, d) => a + d.rain, 0);
    const pct = Math.round(s.valueFor("rain"));
    return (<><p className="st-big">{total.toFixed(2)} <small>in, past 30 days</small></p><p className="st-sub">{pct}% of typical rainfall</p><p className="x-chip-line"><span className={`x-chip ${pct < 95 ? "x-chip-warn" : "x-chip-ok"}`}>{pct < 95 ? "Below typical" : "Typical"}</span></p></>);
  }
  return (<><p className="st-big">No connected reading</p><p className="st-sub">No score or condition is shown. Unknown is not the same as good quality.</p></>);
}

function StationBody({ spot, compact }: { spot: Spot; compact?: boolean }) {
  const s = useStore();
  const t = useT();
  const [menu, setMenu] = useState(false);
  const layer = (spot.layers?.[0] ?? "river") as Layer;
  const cat = monCatOf(spot);
  const org = spot.kind === "irwa" ? "IRWA" : spot.kind === "usgs" ? "USGS" : undefined;
  const info: [string, string][] = [
    ...(org ? [["Organization", org] as [string, string]] : []),
    ["Monitoring type", typeLabel[cat]],
    ...(layer === "ground" ? [["Last observation", `${fmtDate(GW_LAST_OBS)} (sample)`] as [string, string]] : []),
    ["Location accuracy", "Approximate. The marker is illustrative"],
    ...(spot.evidence[0]?.source ? [["Source", spot.evidence[0].source] as [string, string]] : []),
  ];
  return (
    <>
      <section className="st-read" aria-label={t("Current reading")}>
        <p className="x-eyebrow">{t("Current reading")}</p>
        <Reading spot={spot} />
      </section>

      {!compact && (
        <section className="x-block" aria-labelledby="st-meas">
          <h2 id="st-meas">{t("What is measured")}</h2>
          <dl className="x-facts">
            <div><dt>Measures</dt><dd>{layer === "ground" ? "Groundwater depth below land surface" : layer === "river" ? "River flow (discharge)" : layer === "rain" ? "Rainfall total" : "Not defined in current prototype"}</dd></div>
            {layer !== "quality" && <div><dt>Unit</dt><dd>{layer === "ground" ? "Feet below ground" : layer === "river" ? "Cubic feet per second (cfs)" : "Inches"}</dd></div>}
          </dl>
        </section>
      )}

      <section className="x-block" aria-labelledby="st-trend">
        <h2 id="st-trend">{t("Recent pattern")}</h2>
        <PeriodSelector period={s.period} onOpen={() => setMenu(true)} note={aggregationFor(s.period) === "single" ? undefined : "Daily values"} />
        <MiniTrend layer={layer} />
        {layer !== "quality" && <button className="x-btn" onClick={() => { s.setLayer(layer); s.push({ name: "tech", id: layer }); }}>{layer === "ground" ? t("View full groundwater details →") : `View full ${layerInfo[layer].label.toLowerCase()} details →`}</button>}
      </section>

      <section className="x-block" aria-labelledby="st-why">
        <h2 id="st-why">{t("Why this matters")}</h2>
        <p>{monitoringWhy[cat]}</p>
        {layer !== "quality" && <WaterJourneyCta stage={stageFor[layer]} label="See the water journey →" />}
      </section>

      {!compact && (
        <section className="x-block" aria-labelledby="st-info">
          <h2 id="st-info">{t("Station information")}</h2>
          <dl className="x-facts">{info.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <p className="x-muted">Fields without a known value are not shown.</p>
        </section>
      )}
      {menu && <PeriodMenu period={s.period} onSelect={s.setPeriod} onClose={() => setMenu(false)} />}
    </>
  );
}

export function StationDetail({ spot }: { spot: Spot }) {
  const s = useStore();
  const t = useT();
  const layer = (spot.layers?.[0] ?? "river") as Layer;
  const cat = monCatOf(spot);
  const saved = s.saved.includes(spot.id);
  const toMap = () => { s.setMode("Monitoring"); s.setSelected(spot.id); s.tab("explore"); };
  const reading = spot.stationId ? stationReading(spot.stationId) : null;
  return (
    <Screen>
      <Header title={spot.name} eyebrow={t("MONITORING LOCATION")} onBack />
      {reading ? (
        <>
          <p className="ev-line"><span className="x-muted">{typeLabel[cat]}</span><EvidenceStatus kind="snapshot" /></p>
          <RealDataPanel m={reading} />
          <p className="ch-helper">Trend charts for this station are not connected yet. The Technical Details screens show an illustrative trend only.</p>
        </>
      ) : (
        <>
          <p className="ev-line"><span className="x-muted">{typeLabel[cat]}{layer === "ground" ? ` · Last update ${shortDate(GW_LAST_OBS)}` : ""}</span><EvidenceStatus kind={layer === "quality" ? "unavailable" : "prototype"} /></p>
          <StationBody spot={spot} />
        </>
      )}
      <div className="x-actions">
        <button className="x-btn x-btn-primary" onClick={toMap}><Icon name="map" size={18} /> {t("View station on map")}</button>
        <button className="x-btn" aria-pressed={saved} onClick={() => s.toggleSaved(spot.id)}><Icon name="bookmark" size={18} /> {saved ? t("Saved place") : t("Save place")}</button>
        {spot.acceptsObs && <button className="x-btn" onClick={() => s.push({ name: "mission", id: "low-flow" })}>{t("Add an observation")}</button>}
      </div>
    </Screen>
  );
}

/* =====================================================================
   QR / Station Landing
   ===================================================================== */
export function QRLanding({ id }: { id?: string }) {
  const s = useStore();
  const t = useT();
  const stations = spots.filter((x) => (x.kind === "irwa" || x.kind === "usgs") && x.layers);
  const [pick, setPick] = useState(id ?? "ground-topsfield");
  const spot = stations.find((x) => x.id === pick) ?? stations[0];
  const layer = (spot.layers?.[0] ?? "river") as Layer;
  return (
    <Screen>
      <Header title={spot.name} eyebrow="STATION QR" onBack />
      <p className="qr-banner" role="status"><Icon name="check" size={22} /> QR scanned</p>
      <p className="ev-line"><EvidenceStatus kind={layer === "quality" ? "unavailable" : "prototype"} /></p>
      <StationBody spot={spot} compact />
      <div className="x-actions">
        {spot.mission && <button className="x-btn x-btn-primary" onClick={() => s.push({ name: "mission", id: spot.mission })}>{t("Participate here")}</button>}
        <button className={`x-btn ${spot.mission ? "" : "x-btn-primary"}`} onClick={() => s.push({ name: "station", id: spot.id })}>{t("View full station")}</button>
        <button className="x-btn" onClick={() => { s.setMode("Monitoring"); s.setSelected(spot.id); s.tab("explore"); }}><Icon name="map" size={18} /> {t("View station on map")}</button>
        {spot.acceptsObs && <button className="x-btn" onClick={() => s.push({ name: "mission", id: "low-flow" })}>Add observation</button>}
      </div>
      <Disclosure summary="Prototype: choose the station that was scanned">
        <div role="radiogroup" aria-label="Scanned station" className="x-options">
          {stations.map((x) => (<button key={x.id} role="radio" aria-checked={pick === x.id} className={`x-option ${pick === x.id ? "on" : ""}`} onClick={() => setPick(x.id)}><span className="x-radio" aria-hidden="true" /><span><strong>{x.name}</strong><span className="x-muted">{x.context}</span></span></button>))}
        </div>
      </Disclosure>
    </Screen>
  );
}

/* =====================================================================
   Missions / Why here?
   ===================================================================== */
export function WhyHere({ spotId, missionId }: { spotId?: string; missionId?: string }) {
  const t = useT();
  const reason: WhyReason | undefined = (spotId && whyHereBySpot[spotId]) || (missionId && whyHereByMission[missionId]) || undefined;
  if (!reason) return null;
  return (
    <section className="x-block" aria-labelledby="why-here">
      <h3 id="why-here">{t("Why here?")}</h3>
      <p><strong>{reason}.</strong> {whyText[reason]}</p>
      <p className="ch-helper">Illustrative example of where additional observations could help.</p>
    </section>
  );
}

/* =====================================================================
   Observation history + Repeat
   ===================================================================== */
const illustrativeHistory: Record<string, { when: string; level: string }[]> = {
  "need-topsfield": [{ when: "Aug 10", level: "Near typical" }, { when: "Aug 24", level: "Somewhat low" }, { when: "Sep 7", level: "Very low" }],
};
export function ObservationHistory({ placeId, currentId }: { placeId: string; currentId: string }) {
  const s = useStore();
  const t = useT();
  if (!placeId.startsWith("need-")) return null;
  const mine = s.observations.filter((o) => o.placeId === placeId && !o.illustrative).map((o) => ({ when: o.when, level: o.level || "Observation", own: true }));
  const rows = [...(illustrativeHistory[placeId] ?? []).map((r) => ({ ...r, own: false })), ...mine];
  return (
    <section className="x-block" aria-labelledby="obs-hist">
      <h2 id="obs-hist">{t("Observation history")}</h2>
      {rows.length === 0 ? <p className="x-muted">No earlier observations at this location yet.</p> : (
        <ol className="x-timeline">{rows.map((r, i) => (<li key={i} className="done"><span aria-hidden="true" /><strong>{r.when}</strong> · {r.level}{!r.own && <em> · Illustrative</em>}</li>))}</ol>
      )}
      <button className="x-btn x-btn-primary" onClick={() => s.push({ name: "capture-repeat", id: currentId })}>{t("Repeat this observation →")}</button>
      <p className="x-muted">Same location, mission and method. You will make a fresh observation: earlier answers and photos are not carried forward.</p>
    </section>
  );
}

/* =====================================================================
   Explore / Monitoring Area
   ===================================================================== */
export function AreasModal({ onClose, onCreate }: { onClose: () => void; onCreate: () => void }) {
  const s = useStore();
  const t = useT();
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return (
    <div className="x-modal" role="presentation" onClick={onClose}>
      <div className="x-modal-sheet" role="dialog" aria-modal="true" aria-label={t("Monitoring areas")} onClick={(e) => e.stopPropagation()}>
        <div className="x-sheet-handle" aria-hidden="true" />
        <h2>{t("Monitoring areas")}</h2>
        {s.areas.length === 0 ? <p className="x-muted">No saved areas yet.</p> : (
          <ul className="x-list">
            {s.areas.map((a) => (
              <li key={a.id}><button className="x-row x-row-card" onClick={() => { s.setView(a.view); s.setMode("Monitoring"); s.setSelected(null); onClose(); }}>
                <span><strong>{a.name}</strong><span className="x-muted">Monitoring area{a.illustrative ? " · Illustrative" : ""}</span></span><Icon name="chevron" size={20} />
              </button></li>
            ))}
          </ul>
        )}
        <button className="x-btn x-btn-primary" onClick={onCreate}>{t("Create area")}</button>
        <button className="x-btn" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

function areaCounts(view: { lat: number; lon: number; z: number }) {
  const lonSpan = (360 * 340) / (2 ** view.z * 256);
  const latSpan = lonSpan * Math.cos((view.lat * Math.PI) / 180);
  const inBox = (lat: number, lon: number) => Math.abs(lat - view.lat) <= latSpan / 2 && Math.abs(lon - view.lon) <= lonSpan / 2;
  const sp = (f: (x: Spot) => boolean) => spots.filter((x) => f(x) && inBox(x.lat, x.lon)).length;
  return {
    "river monitoring locations": sp((x) => (x.kind === "irwa" || x.kind === "usgs") && !!x.layers?.includes("river")),
    "rainfall gauges": sp((x) => !!x.layers?.includes("rain")),
    "groundwater wells": sp((x) => !!x.layers?.includes("ground")),
    "water-quality sites": sp((x) => !!x.layers?.includes("quality")),
    missions: sp((x) => x.kind === "need"),
    "restoration projects": projectList.filter((p) => p.loc && inBox(p.loc.lat, p.loc.lon)).length,
  };
}

export function AreaCreate({ onDone }: { onDone: () => void }) {
  const s = useStore();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [view] = useState(s.view);
  const counts = areaCounts(step === 1 ? s.view : view);
  const entries = Object.entries(counts).filter(([, n]) => n > 0);
  return (
    <section className="area-step" aria-label="Create a monitoring area">
      <p className="x-eyebrow">STEP {step} OF 3</p>
      {step === 1 && (
        <>
          <h2>Move the map to the area you want to follow.</h2>
          <p className="x-muted">Drag or zoom the map below, then use the current map view. Drawing a custom shape is not available in this prototype.</p>
          <div className="x-row-btns"><button className="x-btn" onClick={onDone}>Cancel</button><button className="x-btn x-btn-primary" onClick={() => setStep(2)}>Use this map area</button></div>
        </>
      )}
      {step === 2 && (
        <>
          <h2>Name this area</h2>
          <label className="x-field">Area name<input value={name} onChange={(e) => { setName(e.target.value); setErr(""); }} placeholder="Upper Ipswich" aria-invalid={!!err} /></label>
          {err && <small className="x-err" role="alert">{err}</small>}
          <div className="x-row-btns"><button className="x-btn" onClick={() => setStep(1)}>Back</button><button className="x-btn x-btn-primary" onClick={() => (name.trim() ? setStep(3) : setErr("Enter a name for this area."))}>Continue</button></div>
        </>
      )}
      {step === 3 && (
        <>
          <h2>This area contains</h2>
          {entries.length === 0 ? <p>No known locations in this map view.</p> : <ul className="x-bullets">{entries.map(([k, n]) => <li key={k}>{n} {k}</li>)}</ul>}
          <p className="ch-helper">Counted from the illustrative positions in this prototype, not from verified locations.</p>
          <div className="x-row-btns">
            <button className="x-btn" onClick={() => setStep(2)}>Back</button>
            <button className="x-btn x-btn-primary" onClick={() => { s.addArea({ id: `area-${Date.now()}`, name: name.trim(), view, illustrative: false }); onDone(); }}>Save area</button>
          </div>
        </>
      )}
    </section>
  );
}

/* =====================================================================
   Notifications
   ===================================================================== */
export function NotificationPrefs() {
  const s = useStore();
  const t = useT();
  const keys = [...alertCategories.map((c) => c.key), "Review status updates"];
  return (
    <>
      {keys.map((k) => (
        <div key={k} className="x-toggle-row">
          <span id={`n-${k}`}>{k}</span>
          <button className={`x-switch ${s.notify[k] ? "on" : ""}`} role="switch" aria-checked={!!s.notify[k]} aria-labelledby={`n-${k}`} onClick={() => s.setNotify(k)}><span /></button>
        </div>
      ))}
      <Disclosure summary="Example alerts (illustrative)">
        <ul className="x-list">
          {alertCategories.flatMap((c) => c.examples.map((e) => (
            <li key={e.title} className="x-card"><p className="x-eyebrow">{t(c.key)}</p><strong>{e.title}</strong><p>{e.body}</p></li>
          )))}
        </ul>
        <p className="x-muted">Illustrative copy. Alerts are not sent in this prototype.</p>
      </Disclosure>
      <p className="x-muted">Preferences are not saved or sent in this prototype.</p>
    </>
  );
}

/* =====================================================================
   Chart / Reference Band (future water quality)
   ===================================================================== */
export type BandType = "Regulatory limit" | "Public-health guideline" | "Ecological reference" | "Typical range" | "Organization target";
export function ReferenceBand({ parameter, value, unit, band, bandType, status, evidence, min, max }: { parameter: string; value: number; unit: string; band: [number, number]; bandType: BandType; status: string; evidence: ReactNode; min: number; max: number }) {
  const pos = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  return (
    <section className="rb" aria-label={`${parameter} reference band`}>
      <p className="x-eyebrow">{parameter}</p>
      <p className="rb-val">{value} <small>{unit}</small></p>
      <div className="rb-bar" role="img" aria-label={`${value} ${unit}; ${bandType} from ${band[0]} to ${band[1]} ${unit}`}>
        <span className="rb-band" style={{ left: pos(band[0]), width: `calc(${pos(band[1])} - ${pos(band[0])})` }} />
        <span className="rb-dot" style={{ left: pos(value) }} />
      </div>
      <p className="x-muted">{bandType}: {band[0]}–{band[1]} {unit}</p>
      <p><strong>{status}</strong></p>
      {evidence}
    </section>
  );
}

/* =====================================================================
   Chart / Compare Signals
   ===================================================================== */
export type Signal = "rain" | "river" | "ground" | "demand";
export const sigMeta: Record<Signal, { label: string; color: string; tone: "primary" | "comparison" | "rain" | "earth" }> = {
  rain: { label: "Rainfall", color: ct.rain, tone: "rain" },
  river: { label: "River flow", color: ct.primary, tone: "primary" },
  ground: { label: "Groundwater", color: ct.groundwater, tone: "earth" },
  demand: { label: "Water use", color: ct.comparison, tone: "comparison" },
};
export const detailRoute: Record<string, string> = { "river-rain": "rain-response", "rain-river": "rain-response", "river-ground": "gw-river", "ground-river": "gw-river", "river-demand": "demand", "demand-river": "demand" };
export const options: Record<Signal, Signal[]> = { river: ["rain", "ground", "demand"], ground: ["river", "rain"], rain: ["river", "ground"], demand: ["river"] };

/** Entry point on Technical Details: "Compare {signal} with". */
export function CompareEntry({ signal }: { signal: Signal }) {
  const s = useStore();
  const t = useT();
  return (
    <section className="x-block" aria-labelledby="cmp-h">
      <h2 id="cmp-h">{t("Compare with…")}</h2>
      <div className="x-chip-line">
        {options[signal].map((o) => (<button key={o} className="x-btn" onClick={() => s.push({ name: "compare", id: `${signal}-${o}` })}>{sigMeta[o].label}</button>))}
      </div>
    </section>
  );
}

export function seriesFor(sig: Signal, s: ReturnType<typeof useStore>) {
  const p = s.period;
  if (sig === "demand") return buildPoints("river", s.valueFor("river"), p).map((d) => d.demand);
  return buildPoints(sig, s.valueFor(sig), p).map((d) => d.value);
}

export const sigUnit: Record<Signal, string> = { river: "cfs", rain: "in", ground: "ft below ground", demand: "cfs" };
export const sigDigits: Record<Signal, number> = { river: 1, rain: 2, ground: 1, demand: 1 };
/** Measured values in source units. Gaps stay null, never zero. */
export function actualFor(sig: Signal, s: ReturnType<typeof useStore>): (number | null)[] {
  const p = s.period;
  if (sig === "river") return buildPoints("river", s.valueFor("river"), p).map((d) => d.riverCfs);
  if (sig === "demand") return buildPoints("river", s.valueFor("river"), p).map((d) => d.demandCfs);
  if (sig === "rain") return rainFlowPoints(p, s.valueFor("river")).map((d) => d.rain);
  return gwPoints(p, Math.round(s.valueFor("ground"))).map((d) => d.observed);
}

export function CompareSignals({ id }: { id: string }) {
  const s = useStore();
  const [a, b] = id.split("-") as [Signal, Signal];
  const A = sigMeta[a], B = sigMeta[b];
  const p = s.period;
  const agg = aggregationFor(p);
  const pts = buildPoints("river", s.valueFor("river"), p);
  const va = seriesFor(a, s), vb = seriesFor(b, s);
  const mode = s.prefs.mode;
  const aa = actualFor(a, s), ab = actualFor(b, s);
  const [idx, setIdx] = useState<number | null>(null);
  const [menu, setMenu] = useState(false);
  const [table, setTable] = useState(false);
  const [note, setNote] = useState("");
  useEffect(() => setIdx(null), [p]);
  const title = `${A.label} & ${B.label}`;
  const N = pts.length;
  const mean = (v: number[]) => Math.round(v.reduce((x, y) => x + y, 0) / v.length);
  const at = idx ?? N - 1;
  const pattern = `${A.label} averaged ${mean(va)}% of typical while ${B.label.toLowerCase()} averaged ${mean(vb)}%. ${mean(va) < 95 && mean(vb) < 95 ? "Both stayed below typical." : mean(va) >= 95 && mean(vb) >= 95 ? "Both stayed near or above typical." : "They moved differently."}`;
  const download = () => {
    const rows = [`period_start,period_end,${a}_pct_of_typical,${b}_pct_of_typical,sample_data`];
    pts.forEach((d, i) => rows.push(`${d.from},${d.to},${va[i]},${vb[i]},true`));
    const url = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
    const el = document.createElement("a"); el.href = url; el.download = `${a}-vs-${b}-${p.start}_to_${p.end}-sample.csv`; el.click(); URL.revokeObjectURL(url);
    setNote("CSV downloaded.");
  };
  const detail = detailRoute[id];
  return (
    <Screen>
      <StickyPeriod period={p} onOpen={() => setMenu(true)} target="period-main" />
      <div className="td">
      <Header title={title} eyebrow="COMPARE SIGNALS" onBack />
      <div className="gw-context"><EvidenceStatus kind="prototype" /></div>
      <PeriodSelector id="period-main" period={p} onOpen={() => setMenu(true)} note={agg === "single" ? "Latest observation" : agg === "daily" ? "Daily values" : agg === "weekly" ? "Weekly averages" : "Monthly averages"} />
      {agg === "single" ? (
        <ChartShell subtitle="Compared with typical (% of typical)" state="empty" emptyTitle="Not enough data for a trend in Today view." emptyBody={<button className="x-btn" onClick={() => s.setPeriod(periodFor("30d"))}>View past 30 days</button>} />
      ) : (
        <ChartShell context="multi" scaleNote={mode === "norm" ? "Compared with typical · each signal as % of its own typical level" : `${A.label} (${sigUnit[a]}) and ${B.label} (${sigUnit[b]}), each on its own scale`}
          controls={<ModeControl value={mode} onChange={(v) => s.setPrefs({ mode: v })} />}
          plot={<><CompareChart mode={mode} aa={aa} ab={ab} ua={sigUnit[a]} ub={sigUnit[b]} pts={pts} va={va} vb={vb} A={A} B={B} idx={idx ?? N - 1} setIdx={setIdx} loading={s.periodLoading} /><InteractionHint /></>}
          summary={<SelectedSummary date={pts[at].from === pts[at].to ? fmtDate(pts[at].from) : pts[at].label}
            items={mode === "norm"
              ? [{ label: A.label, value: `${Math.round(va[at])}%`, unit: "of typical", tone: A.tone }, { label: B.label, value: `${Math.round(vb[at])}%`, unit: "of typical", tone: B.tone }]
              : [{ label: A.label, value: aa[at] === null ? "No observation" : (aa[at] as number).toFixed(sigDigits[a]), unit: sigUnit[a], tone: A.tone, missing: aa[at] === null }, { label: B.label, value: ab[at] === null ? "No observation" : (ab[at] as number).toFixed(sigDigits[b]), unit: sigUnit[b], tone: B.tone, missing: ab[at] === null }]} />}
          takeaway={<Takeaway title={`${periodLabel(p)} pattern`}>{pattern}</Takeaway>}
          actions={<>
            <DataActions tableOpen={table} onToggleTable={() => setTable((v) => !v)} onDownload={download} status={note} describe={`${title}, ${rangeText(p)}`} />
            {table && (
              <div className="x-table-wrap"><table className="x-table">
                <caption className="x-sr">{title}, percent of typical, {rangeText(p)}, illustrative trend</caption>
                <thead><tr><th scope="col">Date</th><th scope="col">{A.label} (% of typical)</th><th scope="col">{B.label} (% of typical)</th></tr></thead>
                <tbody>{[...pts].reverse().map((d, i) => { const j = N - 1 - i; return (<tr key={d.from}><th scope="row">{d.label}</th><td>{Math.round(va[j])}</td><td>{Math.round(vb[j])}</td></tr>); })}</tbody>
              </table></div>
            )}
          </>} />
      )}
      <section className="x-block" aria-labelledby="cmp-rel">
        <h2 id="cmp-rel">Related analysis</h2>
        {([a, b].filter((x) => x !== "demand") as Exclude<Signal, "demand">[]).map((x) => (
          <button key={x} className="x-row x-row-card" onClick={() => s.push({ name: "tech", id: x })}><span><strong>{sigMeta[x].label} details</strong></span><Icon name="chevron" size={20} /></button>
        ))}
      </section>
      <EvidencePanel
        rows={[
          ["Comparison", "Each signal is shown as a percent of its own typical level, because the signals use different units. 100% is typical."],
          ["Period", `${rangeText(p)} (shared with every Technical Details screen)`],
          ["Source", "Not connected. Sample data for this mockup"],
          ["Limitations", "Conditions occurring at the same time do not necessarily mean one caused the other. Responses can be delayed."],
          ["Downloadable data", "CSV for the selected period"],
        ]}
        gaps={["No monitoring source is connected in this prototype.", "This prototype uses sample values."]} />
      <p className="ch-sample" role="note">ⓘ Illustrative trend — only today’s value is a real data snapshot.</p>
      {menu && <PeriodMenu period={p} onSelect={s.setPeriod} onClose={() => setMenu(false)} />}
    </div></Screen>
  );
}

function CompareChart({ mode, aa, ab, ua, ub, pts, va, vb, A, B, idx, setIdx, loading }: { mode: "norm" | "actual"; aa: (number | null)[]; ab: (number | null)[]; ua: string; ub: string; pts: { axis: string; to: string }[]; va: number[]; vb: number[]; A: { label: string; color: string }; B: { label: string; color: string }; idx: number | null; setIdx: (i: number | null) => void; loading: boolean }) {
  const { ref, w } = useChartWidth();
  const N = pts.length;
  const norm = mode === "norm";
  const H = 240, L = norm ? TYPICAL_GUTTER : GUTTER_L, R = norm ? GUTTER_R : GUTTER_R_DUAL, T = norm ? 14 : 34, Bm = 38; // R is fixed so switching modes never moves the plot
  const plotW = w - L - R, plotH = H - T - Bm;
  const maxA = niceMax(Math.max(0.01, ...aa.map((v) => v ?? 0)) * 1.1), maxB = niceMax(Math.max(0.01, ...ab.map((v) => v ?? 0)) * 1.1);
  const max = 140;
  const x = (i: number) => L + (i / Math.max(1, N - 1)) * plotW;
  const y = (v: number) => T + (1 - v / max) * plotH;
  // Groundwater depth is inverted: smaller depth (nearer the surface) sits higher.
  const yA = (v: number) => (A.label === "Groundwater" ? T + (v / maxA) * plotH : T + (1 - v / maxA) * plotH), yB = (v: number) => (B.label === "Groundwater" ? T + (v / maxB) * plotH : T + (1 - v / maxB) * plotH);
  const ticks = norm ? [0, 50, 140] : [0, 50, 100, 140];
  const fr = [0, 0.5, 1];
  const lastOf = (v: (number | null)[]) => { for (let i = v.length - 1; i >= 0; i--) if (v[i] !== null) return v[i] as number; return 0; };
  const ya = norm ? y(va[N - 1]) : yA(lastOf(aa)), yb = norm ? y(vb[N - 1]) : yB(lastOf(ab));
  const aUp = ya <= yb;
  return (
    <ChartCard innerRef={ref} loading={loading}>
      <svg width={w} height={H} role="img" aria-label={`Line chart: ${A.label} and ${B.label} as percent of typical, with typical at 100 percent. A data table is available below.`}
        {...selectionHandlers({ ref, L, plotW, N, idx, setIdx })}>
        {norm ? (<>
          <ChartGrid ticks={ticks} y={y} x1={L} x2={w - R} />
          <YAxisLabels edge={0} ticks={ticks} y={y} x={L} fmt={(v) => `${v}%`} />
          <path d={`M${L} ${y(100)}H${w - R}`} stroke={ct.reference} strokeWidth={ct.referenceLine} strokeDasharray="6 5" />
          <TypicalMarker y={y(100)} L={L} />
        </>) : (<>
          <PlotHeader x={0} y={16} names={[{ name: A.label, color: COND_TEXT[condKeyOf(A.label)] }]} unit={UNIT_SHORT[condKeyOf(A.label)]} />
          <PlotHeader x={w - R} y={16} anchor="end" names={[{ name: B.label, color: COND_TEXT[condKeyOf(B.label)] }]} unit={UNIT_SHORT[condKeyOf(B.label)]} />
          <ChartGrid ticks={fr.map((f) => f * maxA)} y={yA} x1={L} x2={w - R} />
          <YAxisLabels edge={0} ticks={fr.map((f) => f * maxA)} y={yA} x={L} fmt={(v) => String(Math.round(v * 100) / 100)} color={COND_TEXT[condKeyOf(A.label)]} />
          <YAxisLabels id="Y axis / right" side="right" ticks={fr.map((f) => f * maxB)} y={yB} x={w - R} fmt={(v) => String(Math.round(v * 100) / 100)} color={COND_TEXT[condKeyOf(B.label)]} />
        </>)}
        <XAxisLabels center idxs={xTickIndexes(N)} x={x} labels={(i) => pts[i].axis} y={T + plotH + 18} last={N - 1} hide={(px0) => idx !== null && Math.abs(px0 - x(idx!)) < 46} />
        {(() => { const bw = Math.max(2, Math.min(10, (plotW / N) * 0.5)); const bars = (vals: (number | null)[], ys: (v: number) => number, color: string) => (<g id="Series / Rainfall">{vals.map((v, i) => v !== null && v > 0 && <rect key={i} x={x(i) - bw / 2} width={bw} y={ys(v)} height={ys(0) - ys(v)} rx="1" fill={i === idx ? "var(--rain)" : color} stroke={i === idx ? ct.selected : "none"} strokeWidth="1.5" />)}</g>); const line = (vals: (number | null)[], ys: (v: number) => number, color: string, dash?: string) => <path d={gapPath(vals, x, ys)} fill="none" stroke={color} strokeWidth={ct.linePrimary} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={dash} />; return (<>{A.label === "Rainfall" && !norm ? bars(norm ? va : aa, norm ? y : yA, A.color) : line(norm ? va : aa, norm ? y : yA, A.color)}{B.label === "Rainfall" && !norm ? bars(norm ? vb : ab, norm ? y : yB, B.color) : line(norm ? vb : ab, norm ? y : yB, B.color, "1 0")}</>); })()}
        {norm && <SeriesLabel x={w - R - 2} y={ya + (aUp ? -9 : 17)} color="var(--teal)">{A.label}</SeriesLabel>}
        {norm && <SeriesLabel x={w - R - 2} y={yb + (aUp ? 17 : -9)} color="var(--teal)">{B.label}</SeriesLabel>}
        {idx !== null && <DateCursor x={x(idx)} top={T} bottom={T + plotH} chip={{ label: pts[idx].axis }} bounds={[L, w - Math.max(0, R - GUTTER_R)]} />}
        {idx !== null && !(A.label === "Rainfall" && !norm) && (norm ? va[idx] !== null : aa[idx] !== null) && <SelectedMarker cx={x(idx)} cy={norm ? y(va[idx] as number) : yA(aa[idx] as number)} color={A.color} />}
        {idx !== null && !(B.label === "Rainfall" && !norm) && (norm ? vb[idx] !== null : ab[idx] !== null) && <SelectedMarker shape="diamond" cx={x(idx)} cy={norm ? y(vb[idx] as number) : yB(ab[idx] as number)} color={B.color} />}
      </svg>
    </ChartCard>
  );
}

/** Education / Water Journey screen. Why are these conditions connected? No data, charts or map controls here. */
export function WaterJourneyScreen() {
  const dark = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("wjdark");
  return (
    <Screen>
      <Header title="Water Journey" eyebrow="HOW IT CONNECTS" onBack />
      <WaterJourneyScene dark={dark} />
      <div className={dark ? "wj-dark" : ""} style={{ display: "contents" }}><WhyItMatters /></div>
    </Screen>
  );
}
