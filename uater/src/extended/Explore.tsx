import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ActionsLearningButton } from "../design-system/ActionsLearning";
import { EmptyState, Header, Icon, Note, Rail, Screen, useStore } from "./core";
import { MarkerShape, WatershedMap, centerOn } from "./MapView";
import { monCatLabel, monCatOf, spots, type Kind, type Layer, type MonCat, type Spot } from "./data";
import { MonitorMarker } from "./Features";
import { Marker, type MarkerKind, type MarkerState } from "../design-system/icons";
import { DataSourceCompact } from "../design-system/DataSource";
import { measureName, bandOf, fmtValue, stationReading, sourceShort, fmtShortDate, watershedOf } from "../data/conditions";
import { projects, projectById, type Project } from "./projectsData";
import { ProjectMarker, projectTypeIds, projectTypes, scopes, statusFilters, type ProjectTypeId, type StatusKind } from "../design-system/projects";
import { AreaCreate, AreasModal } from "./Features";
import { useT } from "./shared";
import "./explore.css";

/* =====================================================================
   Explore: what (tab) -> how (map / list) -> narrow (filters) -> marker.
   Map and List are two presentations of one result set.
   ===================================================================== */
type Tab = "Conditions" | "Monitoring" | "Community";
type Zone = "upper" | "middle" | "lower" | "regional";
type Source = "IRWA" | "USGS" | "NOAA" | "Community";
const zoneLabel: Record<Zone, string> = { upper: "Upper watershed", middle: "Middle watershed", lower: "Lower watershed", regional: "Regional" };
const areaOptions: { id: "all" | Zone; label: string }[] = [{ id: "all", label: "Entire watershed" }, { id: "upper", label: "Upper watershed" }, { id: "middle", label: "Middle watershed" }, { id: "lower", label: "Lower watershed" }, { id: "regional", label: "Regional" }];
const zoneOfLon = (lon: number): Zone => (lon > -70.95 ? "lower" : lon < -71.07 ? "upper" : "middle");

type Opt = { id: string; label: string };
const typeOptions: Record<Tab, Opt[]> = {
  Conditions: [{ id: "all", label: "All conditions" }, { id: "river", label: "River flow" }, { id: "rain", label: "Rainfall" }, { id: "ground", label: "Groundwater" }, { id: "quality", label: "Water quality" }],
  Monitoring: [{ id: "all", label: "All monitoring" }, { id: "river", label: "River gauge" }, { id: "rain", label: "Rain gauge" }, { id: "ground", label: "Groundwater well" }, { id: "quality", label: "Water-quality site" }],
  Community: [{ id: "all", label: "All community" }, { id: "obs", label: "Community observation" }, { id: "project", label: "Project" }, { id: "need", label: "Mission need" }, { id: "place", label: "Place to visit" }],
};
const tabIcon: Record<Tab, string> = { Conditions: "conditions", Monitoring: "monitoring", Community: "community" };
const tabHint: Record<Tab, string> = { Conditions: "How is the watershed doing?", Monitoring: "Where is water measured?", Community: "What are people observing and improving?" };
/** Same icon for the same concept: condition icons for Conditions, monitoring markers for Monitoring. */
const condIcon: Record<string, string> = { all: "conditions", river: "river", rain: "rain", ground: "ground", quality: "quality" };
const isCond = (id: string) => (["river", "rain", "ground", "quality"].includes(id) ? id : undefined);
const optIcon = (tab: Tab, id: string, size: number): ReactNode =>
  tab === "Conditions" ? <Icon name={condIcon[id]} size={size} />
  : tab === "Monitoring" && id !== "all" ? <Marker kind={id as MarkerKind} size={size - 4} state="legend" /> : null;
const selectorTitle: Record<Tab, string> = { Conditions: "Condition", Monitoring: "Monitoring type", Community: "Community" };
const sourceOptions: Source[] = ["USGS", "NOAA", "IRWA", "Community"];
const isStationKind = (k: Kind) => k === "irwa" || k === "usgs" || k === "noaa";

/** One normalised result, whatever it came from. */
type Item = { id: string; name: string; context: string; lat?: number; lon?: number; kind: Kind; zone: Zone; source?: Source; spot?: Spot; project?: Project };

const spotItem = (p: Spot): Item => ({
  id: p.id, name: p.name, context: p.context, lat: p.lat, lon: p.lon, kind: p.kind, zone: zoneOfLon(p.lon), spot: p,
  source: p.kind === "irwa" ? "IRWA" : p.kind === "usgs" ? "USGS" : p.kind === "noaa" ? "NOAA" : p.kind === "obs" || p.kind === "need" ? "Community" : undefined,
});
const projectItem = (p: Project): Item => ({
  id: p.id, name: p.name, context: [p.municipality, scopes[p.scope].area].filter(Boolean).join(" · "), lat: p.loc?.lat, lon: p.loc?.lon, kind: "project",
  zone: p.scope === "regional" ? "regional" : p.loc ? zoneOfLon(p.loc.lon) : "regional", project: p,
});

type Filters = { type: string; area: "all" | Zone; sources: Source[]; projTypes: ProjectTypeId[]; projStatus: "all" | StatusKind };
const noFilters = (type = "all"): Filters => ({ type, area: "all", sources: [], projTypes: [], projStatus: "all" });
// Remembered while the user visits a detail page and comes back.
let remembered: { asList: boolean; byTab: Record<Tab, Filters> } = { asList: false, byTab: { Conditions: noFilters(), Monitoring: noFilters(), Community: noFilters() } };

const legacyMode = (mode: string): { tab: Tab; type?: string } => {
  if (mode === "Conditions" || mode === "Monitoring") return { tab: mode };
  const type = ({ Issues: "obs", Projects: "project", Places: "place", Missions: "need" } as Record<string, string>)[mode];
  return { tab: "Community", type };
};

/* ---------- Shared bottom sheet shell (selectors, filters, about). Drag the handle down to dismiss. ---------- */
function Sheet({ title, onClose, children, tall }: { title: string; onClose: () => void; children: ReactNode; tall?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const [dy, setDy] = useState(0);
  const start = useRef<number | null>(null);
  const close = () => { setClosing(true); window.setTimeout(onClose, 200); };
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const k = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  return (
    <div className={`x-modal ex-modal ${closing ? "closing" : ""}`} role="presentation" onClick={close}>
      <div className={`x-modal-sheet ex-sheet ${tall ? "tall" : ""}`} role="dialog" aria-modal="true" aria-label={title} ref={ref} onClick={(e) => e.stopPropagation()}
        style={dy ? { transform: `translateY(${dy}px)`, transition: "none" } : undefined}>
        <div className="ex-grab"
          onPointerDown={(e) => { start.current = e.clientY; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { if (start.current !== null) setDy(Math.max(0, e.clientY - start.current)); }}
          onPointerUp={() => { const d = dy; start.current = null; setDy(0); if (d > 90) close(); }}>
          <div className="x-sheet-handle" aria-hidden="true" />
        </div>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

/* ---------- One reusable Map Detail Bottom Sheet: peek / expanded. Header and footer fixed, body scrolls. ---------- */
type SheetState = "collapsed" | "half";
type DetailProps = {
  id: string; icon: ReactNode; title: string; status: string; where?: string; tags?: { text: string; quiet?: boolean }[];
  half: ReactNode; primary?: { label: string; onClick: () => void };
  saved: boolean; onSave: () => void; onClose: () => void; initial?: SheetState; onState?: (s: SheetState) => void;
};
function MapDetailSheet({ icon, title, status, where, tags, half, primary, saved, onSave, onClose, initial = "half", onState }: DetailProps) {
  const [state, setState] = useState<SheetState>(initial);
  const start = useRef<number | null>(null);
  useEffect(() => { onState?.(state); return () => onState?.("collapsed"); }, [state]); // eslint-disable-line react-hooks/exhaustive-deps
  const up = () => setState("half");
  const down = () => (state === "half" ? setState("collapsed") : onClose());
  return (
    <section className={`x-sheet ex-detail ex-${state}`} role="dialog" aria-label={`Selected: ${title}`}>
      <div className="ex-grab"
        onPointerDown={(e) => { start.current = e.clientY; }}
        onPointerUp={(e) => { if (start.current === null) return; const d = e.clientY - start.current; start.current = null; if (d < -30) up(); else if (d > 30) down(); }}>
        <button className="ex-handle" aria-expanded={state === "half"} aria-label={state === "half" ? "Collapse details" : "Show more details"} onClick={() => (state === "half" ? setState("collapsed") : up())}
          onKeyDown={(e) => { if (e.key === "ArrowUp") { e.preventDefault(); up(); } if (e.key === "ArrowDown") { e.preventDefault(); down(); } }}>
          <span className="x-sheet-handle" aria-hidden="true" />
        </button>
      </div>
      <div className="x-sheet-head">
        <span className="x-sheet-icon">{icon}</span>
        <div>
          <h2>{title}</h2>
          {where && <p className="x-muted">{where}</p>}
          {state === "collapsed" && <p className="ex-status-line">{status}</p>}
        </div>
        <button className="x-circle" aria-label="Close details" onClick={onClose}><Icon name="close" /></button>
      </div>
      {state === "half" && (
        <>
          <div className="ex-body">
            {tags && tags.length > 0 && <p className="x-chip-line">{tags.slice(0, 2).map((t) => <span key={t.text} className={`x-chip ${t.quiet ? "x-chip-quiet" : ""}`}>{t.text}</span>)}</p>}
            {half}
          </div>
          <div className="ex-footer">
            {primary && <button className="x-btn x-btn-primary" onClick={primary.onClick}>{primary.label}</button>}
            <button className="x-btn" aria-pressed={saved} onClick={onSave}><Icon name="bookmark" size={18} /> {saved ? "Saved" : "Save place"}</button>
          </div>
        </>
      )}
    </section>
  );
}

function ItemSheet({ item, onClose, initial, onState }: { item: Item; onClose: () => void; initial?: SheetState; onState?: (s: SheetState) => void }) {
  const s = useStore();
  const saved = s.saved.includes(item.id);
  const common = { id: item.id, saved, onSave: () => s.toggleSaved(item.id), onClose, initial, onState };
  const town = item.context.split(" · ")[0];
  const sp = item.spot;

  if (item.project) {
    const p = item.project;
    return (
      <MapDetailSheet {...common} key={item.id} icon={<ProjectMarker type={p.type} status={p.status} size={28} />} title={p.name} status={p.statusLabel} where={scopes[p.scope].area}
        tags={[{ text: p.statusLabel }]}
        half={<><p><strong>{projectTypes[p.type].label}</strong></p><p>{p.summary ?? projectTypes[p.type].summary}</p><p className="x-muted">Approximate location</p></>}
        primary={{ label: "View project", onClick: () => s.push({ name: "project", id: p.id }) }} />
    );
  }
  if (!sp) return null;

  if (sp.kind === "obs") {
    return (
      <MapDetailSheet {...common} key={item.id} icon={<MarkerShape kind="obs" size={26} />} title="Community observation" status="Awaiting review" where={town}
        tags={[{ text: "Awaiting review" }, { text: "Illustrative location", quiet: true }]}
        half={<><h3 className="ex-headline">{sp.info?.observed?.split(";")[0] ?? sp.name}</h3><p>Submitted by a community member.</p><p className="x-muted">Community observations are not verified monitoring data.</p></>}
        primary={{ label: "View observation", onClick: () => s.push({ name: "detail", id: sp.id }) }} />
    );
  }
  if (sp.kind === "need") {
    return (
      <MapDetailSheet {...common} key={item.id} icon={<MarkerShape kind="need" size={26} />} title={sp.name.replace("Observation need", "Observation needed")} status={sp.time ?? "Observation needed"} where={town}
        half={<dl className="x-facts"><div><dt>What to observe</dt><dd>{sp.need}</dd></div><div><dt>Time</dt><dd>{sp.time}</dd></div></dl>}
        primary={{ label: "Start observation", onClick: () => s.push({ name: "mission", id: "low-flow" }) }} />
    );
  }
  if (sp.kind === "place") {
    return (
      <MapDetailSheet {...common} key={item.id} icon={<MarkerShape kind="place" size={26} />} title={sp.name} status="Place to visit" where="Ipswich River watershed"
        tags={[{ text: "Place to visit" }]}
        half={<><p>{sp.description}</p><p className="x-muted">Approximate location</p></>}
        primary={{ label: "View place", onClick: () => s.push({ name: "place", id: sp.id }) }} />
    );
  }
  // Monitoring site. Real stations show the raw measurement and the Uater comparison separately.
  const rd = sp.stationId ? stationReading(sp.stationId) : null;
  if (rd) {
    const band = bandOf(rd.percentOfTypical);
    const label = rd.condition === "rain" ? "Rainfall, 30 days" : rd.condition === "river" ? "Current flow" : "Water level";
    return (
      <MapDetailSheet {...common} key={item.id} icon={<MonitorMarker cat={monCatOf(sp)} size={28} />} title={rd.station.name} status={`${fmtValue(rd)} · ${band}`} where={`${rd.station.place} · ${zoneLabel[item.zone]}`}
        tags={[{ text: rd.station.id }, { text: rd.station.nearby ? "Nearby station" : "Real data snapshot", quiet: true }]}
        half={
          <>
            <div className="ex-cells">
              <div><span>{label}</span><strong>{fmtValue(rd)}</strong></div>
              <div><span>Condition</span><strong>{band}</strong><span>{rd.percentOfTypical}% of typical</span></div>
            </div>
            <DataSourceCompact source={sourceShort(rd)} stationId={rd.station.code} date={fmtShortDate(rd.measuredAt)} />
          </>
        }
        primary={{ label: "View station", onClick: () => s.push({ name: "station", id: sp.id }) }} />
    );
  }
  return (
    <MapDetailSheet {...common} key={item.id} icon={<MonitorMarker cat={monCatOf(sp)} size={28} />} title={sp.name} status="No live data" where={`${town} · ${zoneLabel[item.zone]}`}
      tags={[{ text: "Illustrative" }, { text: "Illustrative location", quiet: true }]}
      half={
        <>
          <div className="ex-cells">
            <div><span>Current data</span><strong>No live data available</strong></div>
            <div><span>Condition</span><strong>Unknown</strong></div>
          </div>
          <p className="x-muted">No current reading is connected in this prototype.</p>
        </>
      }
      primary={sp.layers ? { label: "View station", onClick: () => s.push({ name: "station", id: sp.id }) } : undefined} />
  );
}

/** Short status and one supporting line for compact list cards. */
function listLines(i: Item): { status: string; line: string } {
  if (i.project) return { status: i.project.statusLabel, line: projectTypes[i.project.type].label };
  const sp = i.spot!;
  if (sp.kind === "obs") return { status: "Awaiting review", line: sp.info?.observed?.split(";")[0] ?? "Community observation" };
  if (sp.kind === "need") return { status: "Needs an observation", line: sp.need ?? "" };
  if (sp.kind === "place") return { status: "Place to visit", line: "Approximate location" };
  const rd = sp.stationId ? stationReading(sp.stationId) : null;
  const src = sp.kind === "irwa" ? "IRWA" : sp.kind === "usgs" ? "USGS" : "NOAA";
  if (rd) return { status: `${fmtValue(rd)} · ${bandOf(rd.percentOfTypical)}`, line: `${monCatLabel[monCatOf(sp)]} · ${rd.station.id}` };
  return { status: "No live data", line: `${monCatLabel[monCatOf(sp)]} · ${src}` };
}

/* ---------- Screen ---------- */
export default function Explore() {
  const s = useStore();
  const t = useT();
  const init = legacyMode(s.mode);
  const [tab, setTab] = useState<Tab>(init.tab);
  const [byTab, setByTab] = useState<Record<Tab, Filters>>(() => {
    const b = { ...remembered.byTab };
    if (init.type !== undefined) b.Community = { ...b.Community, type: init.type };
    return b;
  });
  const [asList, setAsList] = useState(remembered.asList);
  const stageRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const [topH, setTopH] = useState(200);
  const [searching, setSearching] = useState(false);
  const peekId = useRef<string | null>(null);
  const [sheetState, setSheetState] = useState<SheetState>("collapsed");
  const [sheet, setSheet] = useState<null | "type" | "filters" | "about" | "areas">(null);
  const [legendOpen, setLegendOpen] = useState(false);
  const [userPos, setUserPos] = useState<{ lat: number; lon: number } | null>(null);
  const [locMsg, setLocMsg] = useState("");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<Filters>(noFilters());

  // Conditions use the app-wide layer so other screens can deep-link to one.
  useEffect(() => {
    setByTab((b) => (b.Conditions.type === s.layer ? b : { ...b, Conditions: { ...b.Conditions, type: s.layer } }));
  }, [s.layer]);
  // Arriving with a station already selected (data-source map button): make sure no remembered type filter hides it.
  useEffect(() => { if (s.selected?.startsWith("st-")) setByTab((b) => ({ ...b, Monitoring: { ...b.Monitoring, type: "all" } })); }, []);
  useEffect(() => { remembered = { asList, byTab }; }, [asList, byTab]);
  // Other screens may ask for a specific category through the store mode.
  useEffect(() => {
    const l = legacyMode(s.mode);
    setTab(l.tab);
    if (l.type !== undefined) setByTab((b) => ({ ...b, Community: { ...b.Community, type: l.type! } }));
  }, [s.mode]);

  const f = byTab[tab];
  const setF = (patch: Partial<Filters>) => setByTab((b) => ({ ...b, [tab]: { ...b[tab], ...patch } }));
  const types = typeOptions[tab];
  const typeLabel = types.find((o) => o.id === f.type)?.label ?? types[0].label;
  const catSel = (tab === "Monitoring" || tab === "Conditions") && f.type !== "all" ? (f.type as MonCat) : null;

  const ws = watershedOf(s.river);
  const mine = ws === "Parker" ? "parker" : "ipswich";
  const compute = (ff: Filters): Item[] => {
    let list: Item[] = [];
    const cs = (tab === "Monitoring" || tab === "Conditions") && ff.type !== "all" ? ff.type : null;
    if (tab === "Conditions" || tab === "Monitoring") {
      list = spots.filter((p) => p.river === ws && isStationKind(p.kind) && (!cs || p.layers?.includes(cs as Layer))).map(spotItem);
    } else {
      list.push(...spots.filter((p) => p.river === ws && (p.kind === "obs" || p.kind === "need" || p.kind === "place")).map(spotItem));
      list.push(...projects.filter((p) => p.scope === mine || p.scope === "regional").map(projectItem));
      if (ff.type !== "all") list = list.filter((i) => i.kind === ff.type);
      if (ff.projTypes.length) list = list.filter((i) => !i.project || ff.projTypes.includes(i.project.type));
      if (ff.projStatus !== "all") list = list.filter((i) => !i.project || i.project.status === ff.projStatus);
    }
    if (ff.area !== "all") list = list.filter((i) => i.zone === ff.area);
    if (ff.sources.length) list = list.filter((i) => !i.source || ff.sources.includes(i.source));
    return list;
  };
  const items: Item[] = compute(f);
  const mapped = items.filter((i) => i.lat !== undefined);
  const selected = items.find((i) => i.id === s.selected && i.lat !== undefined);
  const showSource = tab !== "Community";
  const showProjectFilters = tab === "Community" && (f.type === "all" || f.type === "project");

  const count = (x: Filters) => (x.area !== "all" ? 1 : 0) + (x.sources.length ? 1 : 0) + x.projTypes.length + (x.projStatus !== "all" ? 1 : 0);
  const active = count(f);
  const chips: { key: string; label: string; clear: () => void }[] = [];
  if (f.area !== "all") chips.push({ key: "area", label: zoneLabel[f.area], clear: () => setF({ area: "all" }) });
  if (f.sources.length) chips.push({ key: "src", label: f.sources.join(" + "), clear: () => setF({ sources: [] }) });
  f.projTypes.forEach((pt) => chips.push({ key: pt, label: projectTypes[pt].label, clear: () => setF({ projTypes: f.projTypes.filter((x) => x !== pt) }) }));
  if (f.projStatus !== "all") chips.push({ key: "st", label: statusFilters.find((o) => o.id === f.projStatus)!.label, clear: () => setF({ projStatus: "all" }) });

  const changeTab = (next: Tab) => { setTab(next); s.setMode(next); s.setSelected(null); s.setFocusMon(false); };
  const pickType = (id: string) => {
    setF({ type: id });
    s.setFocusMon(false);
    if (tab === "Conditions" && id !== "all") s.setLayer(id as Layer);
    if (tab === "Community") s.setMode("Community");
    s.setSelected(null);
  };
  const openFilters = () => { setDraft({ ...f }); setSheet("filters"); };
  const applyFilters = () => {
    setByTab((b) => ({ ...b, [tab]: { ...draft } }));
    if (tab === "Conditions" && draft.type !== "all") s.setLayer(draft.type as Layer);
    s.setSelected(null);
    setSheet(null);
  };

  const todayText = tab === "Conditions" && f.type !== "all"
    ? f.type === "quality" ? "No current reading" : `${Math.round(s.layerValue)}% of typical${s.layer === "rain" ? " · 30 days" : " today"}`
    : "";

  useEffect(() => {
    const el = topRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setTopH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Close floating popovers when the mode changes.
  useEffect(() => { setLegendOpen(false); setSearching(false); }, [tab]);

  // Keep the selected marker centred in the part of the map the half sheet leaves visible.
  useEffect(() => {
    if (!selected || selected.lat === undefined || selected.lon === undefined || asList) return;
    const h = stageRef.current?.clientHeight ?? 500;
    const H = h + topH;
    const clearMid = (topH + 64 + H * 0.53) / 2; // middle of the map left clear above the sheet
    const v = centerOn(selected.lat, selected.lon, s.view.z, H / 2 - clearMid);
    s.setView(v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id, asList]);

  const everything: Item[] = useMemo(() => [
    ...spots.filter((p) => p.river === ws).map(spotItem),
    ...projects.filter((p) => p.scope === mine || p.scope === "regional").map(projectItem),
  ], [ws, mine]);
  const results = query.trim().length < 2 ? [] : everything.filter((i) => `${i.name} ${i.context}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 12);
  const goTo = (i: Item) => {
    const next: Tab = isStationKind(i.kind) ? "Monitoring" : "Community";
    setTab(next); s.setMode(next);
    setByTab((b) => ({ ...b, [next]: noFilters() }));
    if (i.lat !== undefined && i.lon !== undefined) { s.setView({ lat: i.lat, lon: i.lon, z: Math.max(s.view.z, 11) }); s.setSelected(i.id); setAsList(false); }
    else if (i.project) s.push({ name: "project", id: i.id });
    peekId.current = i.id;
    setSearching(false); setQuery("");
  };
  const locate = () => {
    if (!navigator.geolocation) { setLocMsg("Location is not available on this device."); return; }
    setLocMsg("Finding your location...");
    navigator.geolocation.getCurrentPosition(
      (pos) => { const p = { lat: pos.coords.latitude, lon: pos.coords.longitude }; setUserPos(p); s.setView({ ...p, z: 12 }); setLocMsg(""); },
      () => setLocMsg("Location permission is off. You can still pan and zoom the map."),
      { timeout: 8000 },
    );
  };
  useEffect(() => { if (!locMsg || locMsg.startsWith("Finding")) return; const id = window.setTimeout(() => setLocMsg(""), 4000); return () => window.clearTimeout(id); }, [locMsg]);

  const rawMarker = (i: Item, state: MarkerState = "default"): ReactNode =>
    i.project ? <ProjectMarker type={i.project.type} status={i.project.status} selected={state === "selected"} size={28} />
    : i.spot && isStationKind(i.kind) ? <MonitorMarker cat={catSel && i.spot.layers?.includes(catSel as Layer) ? (catSel as MonCat) : monCatOf(i.spot)} size={28} state={state} />
    : <MarkerShape kind={i.kind} size={28} state={state} />;

  const isRelated = (i: Item) => !!i.spot && isStationKind(i.kind) && ["river", "rain", "ground"].includes(monCatOf(i.spot));
  const markerFor = (i: Item, state: MarkerState = "default"): ReactNode => {
    const m = rawMarker(i, state);
    if (!s.focusMon || state === "selected" || tab === "Community") return m;
    return <span className={isRelated(i) ? "ex-rel" : "ex-unrel"}>{m}</span>;
  };

  // Legend lists only what this view can show.
  const legend: { key: string; icon: ReactNode; label: string }[] = [];
  if (tab === "Community") {
    const all: [string, Kind, string][] = [["obs", "obs", "Community observation"], ["project", "project", "Project"], ["need", "need", "Mission need"], ["place", "place", "Place to visit"]];
    all.filter(([id]) => f.type === "all" || f.type === id).forEach(([id, k, label]) => legend.push({ key: id, icon: <MarkerShape kind={k} state="legend" />, label }));
  } else {
    (["river", "rain", "ground", "quality"] as MonCat[]).filter((c) => !catSel || c === catSel).forEach((c) => legend.push({ key: c, icon: <MonitorMarker cat={c} state="legend" />, label: monCatLabel[c] }));
  }

  const emptyText = "Nothing matches these filters.";

  return (
    <Screen>
      <div className={`ex-root ${selected && sheetState === "half" ? "ex-expanded" : ""} ${selected ? "ex-sel" : ""}`} style={{ ["--ex-top" as string]: `${topH}px` }}>
        {/* Canvas: the map (or the list) fills the whole screen behind everything */}
        <div className="ex-canvas">
          {asList ? (
            <div className="ex-listwrap">
              {items.length === 0 ? <EmptyState title={emptyText} action={active ? "Reset filters" : undefined} onAction={() => setF(noFilters(f.type))} /> : (
                <ul className="ex-list" aria-label={`${typeLabel} results`}>
                  {items.map((i) => {
                    const l = listLines(i);
                    return (
                      <li key={i.id}>
                        <button className="ex-card" onClick={() => { if (i.lat !== undefined) { s.setSelected(i.id); setAsList(false); } else if (i.project) s.push({ name: "project", id: i.id }); }}>
                          {markerFor(i)}
                          <span className="ex-card-text">
                            <strong>{i.name}</strong>
                            <span className="x-muted">{i.context}</span>
                            <span className="ex-card-status">{l.status}<span className="x-muted"> · {l.line}</span></span>
                          </span>
                          <Icon name="chevron" size={20} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : (
            <div className="x-map-wrap ex-map">
              <WatershedMap items={mapped.map((i) => ({ id: i.id, name: i.name, context: i.context, lat: i.lat!, lon: i.lon!, kind: i.kind }))}
                userPos={userPos}
                extraControls={<>
                  <button className="x-circle ex-fbtn" aria-haspopup="dialog" aria-label={active ? `Filters, ${active} active` : "Filters"} onClick={openFilters}>
                    <Icon name="filter" size={20} />
                    {active > 0 && <span className="ex-badge" aria-hidden="true">{active}</span>}
                  </button>
                  <button aria-label="Search places or sites" aria-expanded={searching} onClick={() => setSearching((v) => !v)}><Icon name="search" size={20} /></button>
                  <button aria-label="Show my location" onClick={locate}><Icon name="locate" size={20} /></button>
                </>}
                renderMarker={(p, sel) => markerFor(items.find((i) => i.id === p.id)!, sel ? "selected" : "default")}
                labelFor={(p) => { const i = items.find((x) => x.id === p.id)!; return `${i.name}, ${i.context}`; }} />
              {mapped.length === 0 && <div className="x-map-empty"><EmptyState title={emptyText} /></div>}
            </div>
          )}
        </div>

        <div className="ex-scrim" aria-hidden="true" />
        <div className="ex-scrim-bottom" aria-hidden="true" />

        {/* Floating interface */}
        <div className="ex-ui">
          <div className={`ex-top ${asList ? "solid" : ""}`} ref={topRef}>
            <Header title="Explore" onBack={s.fromToday}
              right={<ActionsLearningButton onOpen={() => s.push({ name: "learn" })} />} />
            <div className="ex-tabs">
              <Rail kind="tabs" label="Explore" items={(["Conditions", "Monitoring", "Community"] as Tab[]).map((m) => ({ id: m, label: <span className="ex-tablabel"><Icon name={tabIcon[m]} size={16} />{t(m)}</span> }))} value={tab} onChange={(m) => changeTab(m as Tab)} />
            </div>
            <p className="ex-hint">{tabHint[tab]}</p>
            <div className="ex-chiprow">
              <button className="ex-select" data-cond={isCond(f.type)} aria-haspopup="dialog" onClick={() => setSheet("type")}>{optIcon(tab, f.type, 16)}<span>{typeLabel}</span><Icon name="down" size={16} /></button>
              {todayText && <span className="ex-today" aria-live="polite">{todayText}</span>}
              {tab === "Conditions" && f.type === "quality" && <button className="ex-link" onClick={() => s.push({ name: "tech", id: "quality" })}>Technical Details</button>}
            </div>
          </div>

          <div className="ex-stage" ref={stageRef}>
            <div className="ex-bar">
              {searching ? (
                <label className="ex-search ex-search-inline">
                  <span className="sr-only">Search sites, places, or projects</span>
                  <input autoFocus type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search sites, places, or projects" />
                  <button type="button" className="ex-search-x" aria-label="Close search" onClick={() => { setSearching(false); setQuery(""); }}><Icon name="close" size={18} /></button>
                </label>
              ) : (
                <>
                  <div className="x-viewtoggle" role="group" aria-label="Map or list">
                    <button aria-pressed={!asList} onClick={() => setAsList(false)}><Icon name="map" size={18} /> Map</button>
                    <button aria-pressed={asList} onClick={() => setAsList(true)}><Icon name="list" size={18} /> List</button>
                  </div>
                </>
              )}
            </div>
            {searching && query.trim().length >= 2 && (
              <ul className="ex-results" aria-label="Search results">
                {results.length === 0 ? <li className="x-muted ex-noresult">No matches for &ldquo;{query}&rdquo;.</li> : results.map((i) => (
                  <li key={i.id}><button className="ex-card" onClick={() => goTo(i)}>{markerFor(i)}<span className="ex-card-text"><strong>{i.name}</strong><span className="x-muted">{i.context}</span></span><Icon name="chevron" size={20} /></button></li>
                ))}
              </ul>
            )}

            {!selected && !asList && (
              <div className="ex-corner">
                {locMsg && <p className="ex-pill" role="status">{locMsg}</p>}
                {legendOpen && (
                  <div className="ex-legend" role="group" aria-label="Legend">
                    <strong className="ex-legend-title">Legend</strong>
                    <ul>{legend.map((l) => (<li key={l.key}>{l.icon}<span>{l.label}</span></li>))}</ul>
                  </div>
                )}
                <div className="ex-corner-row">
                  <button className="ex-pill ex-pill-btn" aria-expanded={legendOpen} onClick={() => setLegendOpen((v) => !v)}>Legend <Icon name="down" size={16} /></button>
                  <button className="ex-pill ex-pill-btn ex-proto" onClick={() => setSheet("about")} aria-label="About this map"><Icon name="info" size={16} /> Prototype</button>
                </div>
              </div>
            )}

            {selected && <ItemSheet item={selected} onClose={() => s.setSelected(null)} onState={setSheetState} initial={peekId.current === selected.id ? "collapsed" : "half"} />}
            {tab === "Community" && f.type === "need" && !asList && !selected && (
              <button className="x-btn x-btn-primary ex-missions" onClick={() => s.push({ name: "missions" })}>Open Community Missions</button>
            )}
          </div>
        </div>
      </div>

      {creating && <AreaCreate onDone={() => setCreating(false)} />}
      {sheet === "areas" && <AreasModal onClose={() => setSheet(null)} onCreate={() => { setSheet(null); setCreating(true); setAsList(false); }} />}

      {sheet === "type" && (
        <Sheet title={selectorTitle[tab]} onClose={() => setSheet(null)}>
          <div className="ex-options" role="radiogroup" aria-label={selectorTitle[tab]}>
            {types.map((o) => (
              <button key={o.id} role="radio" aria-checked={f.type === o.id} data-cond={isCond(o.id)} className={`ex-option ${f.type === o.id ? "on" : ""}`} onClick={() => { pickType(o.id); setSheet(null); }}>
                <span className="ex-opt-label">{optIcon(tab, o.id, 24)}{o.label}</span>{f.type === o.id && <Icon name="check" size={20} />}
              </button>
            ))}
          </div>
        </Sheet>
      )}

      {sheet === "filters" && (
        <Sheet title="Filters" tall onClose={() => setSheet(null)}>
          <fieldset className="x-fieldset"><legend>Type</legend>
            <div className="pj-filter-chips">
              {types.map((o) => (<button key={o.id} className="x-chip pj-fchip" aria-pressed={draft.type === o.id} onClick={() => setDraft({ ...draft, type: o.id })}>{o.id === "all" ? "All" : o.label}</button>))}
            </div>
          </fieldset>
          {showProjectFilters && (
            <>
              <fieldset className="x-fieldset"><legend>Project type</legend>
                <div className="pj-filter-chips">
                  {projectTypeIds.map((p) => (<button key={p} className="x-chip pj-fchip" aria-pressed={draft.projTypes.includes(p)} onClick={() => setDraft({ ...draft, projTypes: draft.projTypes.includes(p) ? draft.projTypes.filter((x) => x !== p) : [...draft.projTypes, p] })}>{projectTypes[p].label}</button>))}
                </div>
              </fieldset>
              <fieldset className="x-fieldset"><legend>Project status</legend>
                <div className="pj-filter-chips">
                  {statusFilters.map((o) => (<button key={o.id} className="x-chip pj-fchip" aria-pressed={draft.projStatus === o.id} onClick={() => setDraft({ ...draft, projStatus: o.id })}>{o.label}</button>))}
                </div>
              </fieldset>
            </>
          )}
          <fieldset className="x-fieldset"><legend>Area</legend>
            <div className="pj-filter-chips">
              {areaOptions.map((o) => (<button key={o.id} className="x-chip pj-fchip" aria-pressed={draft.area === o.id} onClick={() => setDraft({ ...draft, area: o.id })}>{o.label}</button>))}
            </div>
          </fieldset>
          {showSource && (
            <fieldset className="x-fieldset"><legend>Source</legend>
              <div className="pj-filter-chips">
                {sourceOptions.map((o) => (<button key={o} className="x-chip pj-fchip" aria-pressed={draft.sources.includes(o)} onClick={() => setDraft({ ...draft, sources: draft.sources.includes(o) ? draft.sources.filter((x) => x !== o) : [...draft.sources, o] })}>{o}</button>))}
              </div>
            </fieldset>
          )}
          {ws === "Ipswich" && <button className="ex-link" onClick={() => setSheet("areas")}><Icon name="bookmark" size={16} /> Saved monitoring areas</button>}
          <div className="x-row-btns">
            <button className="x-btn" onClick={() => setDraft(noFilters(tab === "Conditions" ? s.layer : "all"))}>Reset</button>
            <button className="x-btn x-btn-primary" onClick={applyFilters}>Show {compute(draft).length} {compute(draft).length === 1 ? "location" : "locations"}</button>
          </div>
        </Sheet>
      )}

      {sheet === "about" && (
        <Sheet title="About this map" onClose={() => setSheet(null)}>
          <p>Some locations in this prototype are approximate and do not represent verified stations, access points, or live readings.</p>
          <p className="x-muted">Basemap: OpenStreetMap.</p>
          <button className="x-btn" onClick={() => setSheet(null)}>Close</button>
        </Sheet>
      )}
    </Screen>
  );
}
