import { WatershedSelector } from "../onboarding/RiverSwitcher";
import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BottomNav, type NavKey } from "../design-system";
import { percentFor, watershedOf } from "../data/conditions";
import { periodFor, setReferenceWatershed, type Period } from "./period";
import type { Layer } from "./data";
import type { ProjectTypeId, ScopeId, StatusKind } from "../design-system/projects";

/* ---------- Icons: one shared system (design-system/icons.tsx) ---------- */
import { Icon } from "../design-system/icons";
export { Icon };

/* ---------- Status model ---------- */
// Contribution lifecycle. "Verified" is deliberately not used: review is not verification.
export type ObsStatus =
  | "Saved on device"
  | "Ready for review"
  | "Under review"
  | "Needs more information"
  | "Reviewed"
  | "Included in summary"
  | "Received";

export const statusTone: Record<ObsStatus, string> = {
  "Saved on device": "amber",
  "Ready for review": "blue",
  "Under review": "blue",
  "Needs more information": "rose",
  Reviewed: "green",
  "Included in summary": "green",
  Received: "blue",
};

export const statusHelp: Record<ObsStatus, string> = {
  "Saved on device": "Stored only on this device. It has not been submitted yet.",
  "Ready for review": "Successfully submitted. It is waiting for organization review.",
  "Under review": "Organization review is in progress.",
  "Needs more information": "The organization asked for something to be updated.",
  Reviewed: "Review is complete. A reviewed community observation is still not official monitoring data.",
  "Included in summary": "Used in a documented mission summary.",
  Received: "Received. This does not confirm an issue.",
};

export function StatusBadge({ status }: { status: ObsStatus }) {
  return (
    <span className={`x-badge x-tone-${statusTone[status]}`}>
      <span className="x-badge-dot" aria-hidden="true" />
      {status}
    </span>
  );
}

export type Obs = {
  id: string;
  placeId: string;
  placeName: string;
  when: string;
  level: string;
  flags: string[];
  notes: string;
  photo: boolean;
  status: ObsStatus;
  illustrative?: boolean;
  reason?: string;
  kind?: "mission" | "repeat" | "concern" | "riverwatch";
  mission?: string;
  extra?: [string, string][];
  repeatOf?: string;
  /** Label for the kind of observation, e.g. "River insect observation". */
  obsType?: string;
};

/* Data state and provenance chips. These are never combined with the environmental condition. */
export type DataStateKind = "current" | "delayed" | "unavailable" | "sample" | "illustrative" | "historical" | "community" | "official";
const dataStates: Record<DataStateKind, [string, string]> = {
  current: ["Current", "green"],
  delayed: ["Delayed", "amber"],
  unavailable: ["Unavailable", "grey"],
  sample: ["Illustrative", "amber"],
  illustrative: ["Illustrative", "grey"],
  historical: ["Historical", "blue"],
  community: ["Community observation", "blue"],
  official: ["Official / observed", "green"],
};
export function StateChip({ kind }: { kind: DataStateKind }) {
  const [label, tone] = dataStates[kind];
  return <span className={`x-badge x-tone-${tone}`}><span className="x-badge-dot" aria-hidden="true" />{label}</span>;
}

/** Compact, repeatable replacement for long prototype notices. Expands for the full explanation. */
export function SampleBadge() {
  const [open, setOpen] = useState(false);
  return (
    <div className="x-samplebadge">
      <button className="x-chip x-chip-quiet" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Icon name="info" size={16} /> Sample / illustrative <Icon name="down" size={16} />
      </button>
      {open && (
        <ul className="x-bullets" role="note">
          <li>Places, dates, values and statuses here are illustrative examples.</li>
          <li>Nothing here is verified, official or live.</li>
          <li>Submissions, registrations and notifications are not sent anywhere.</li>
        </ul>
      )}
    </div>
  );
}

export function EmptyState({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="x-empty" role="status">
      <p>{title}</p>
      {action && <button className="x-btn" onClick={onAction}>{action}</button>}
    </div>
  );
}

export function ErrorCard({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="x-note x-note-error" role="alert">
      <Icon name="alert" size={20} />
      <div>
        <strong>We couldn’t load this information</strong>
        <p>Check your connection and try again.</p>
        <button className="x-btn" onClick={onRetry}>Try again</button>
      </div>
    </div>
  );
}

/** Horizontally scrollable chip rail. The active option scrolls fully into view; arrow keys move between options. */
export function Rail({ label, items, value, onChange, kind = "filters" }: { label: string; items: { id: string; label: ReactNode }[]; value: string; onChange: (id: string) => void; kind?: "tabs" | "filters" }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>("[data-active='true']");
    el?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [value]);
  const key = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const i = items.findIndex((x) => x.id === value);
    const next = items[(i + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length];
    onChange(next.id);
    window.setTimeout(() => ref.current?.querySelector<HTMLElement>("[data-active='true']")?.focus(), 0);
  };
  return (
    <div className="x-modes" ref={ref} role={kind === "tabs" ? "tablist" : "group"} aria-label={label} onKeyDown={key}>
      {items.map((it) => (
        <button key={it.id} data-active={value === it.id} className={value === it.id ? "on" : ""} tabIndex={value === it.id || (!items.some((x) => x.id === value) && it === items[0]) ? 0 : -1}
          {...(kind === "tabs" ? { role: "tab", "aria-selected": value === it.id } : { "aria-pressed": value === it.id })}
          onClick={() => onChange(it.id)}>{it.label}</button>
      ))}
    </div>
  );
}

/* ---------- Navigation + store ---------- */
export type Route = { name: string; id?: string };
type Tab = "explore" | "contribute" | "events" | "myriver";

type Store = {
  stack: Route[];
  route: Route;
  push: (r: Route) => void;
  back: () => void;
  tab: (t: Tab) => void;
  exitToday: () => void;
  saved: string[];
  toggleSaved: (id: string) => void;
  savedEvents: string[];
  toggleEvent: (id: string) => void;
  registered: string[];
  register: (id: string) => void;
  observations: Obs[];
  addObs: (o: Obs) => void;
  setObs: (id: string, patch: Partial<Obs>) => void;
  draft: Record<string, unknown> | null;
  setDraft: (d: Record<string, unknown> | null) => void;
  mode: string;
  setMode: (m: string) => void;
  /** Explore opened from "See monitoring locations": river, rain and groundwater stations are emphasised. */
  focusMon: boolean;
  setFocusMon: (v: boolean) => void;
  view: { lat: number; lon: number; z: number };
  setView: (v: { lat: number; lon: number; z: number }) => void;
  selected: string | null;
  setSelected: (id: string | null) => void;
  followed: string[];
  toggleFollow: (id: string) => void;
  notify: Record<string, boolean>;
  setNotify: (k: string) => void;
  net: "online" | "offline" | "fails";
  setNet: (n: "online" | "offline" | "fails") => void;
  cam: "allowed" | "denied";
  setCam: (c: "allowed" | "denied") => void;
  length: string;
  setLength: (l: string) => void;
  period: Period;
  setPeriod: (p: Period) => void;
  periodLoading: boolean;
  prefs: { mode: "norm" | "actual"; showDemand: boolean; showTypical: boolean };
  setPrefs: (p: Partial<{ mode: "norm" | "actual"; showDemand: boolean; showTypical: boolean }>) => void;
  river: string;
  setRiver: (r: "Ipswich" | "Parker") => void;
  switcherOpen: boolean;
  openSwitcher: () => void;
  closeSwitcher: () => void;
  projFilter: ProjFilter;
  setProjFilter: (p: Partial<ProjFilter>) => void;
  eventFilter: string;
  setEventFilter: (f: string) => void;
  reduceMotion: boolean;
  setReduceMotion: (v: boolean) => void;
  fromToday: boolean;
  layer: Layer;
  setLayer: (l: Layer) => void;
  areas: Area[];
  addArea: (a: Area) => void;
  removeArea: (id: string) => void;
  layerValue: number;
  valueFor: (l: Layer) => number;
};

const Ctx = createContext<Store>(null as never);
export const useStore = () => useContext(Ctx);

const seed: Obs[] = [
  { id: "seed-1", placeId: "need-topsfield", placeName: "Topsfield viewpoint", when: "Illustrative · sample date", level: "A little lower than usual", flags: ["Exposed rocks or riverbed"], notes: "", photo: true, status: "Reviewed", illustrative: true, kind: "mission", mission: "Low-Flow Watch" },
  { id: "seed-2", placeId: "need-reading", placeName: "Reading viewpoint", when: "Illustrative · sample date", level: "Not sure", flags: [], notes: "", photo: true, status: "Needs more information", illustrative: true, reason: "The photo did not show the water surface. A retake would help.", kind: "mission", mission: "Low-Flow Watch" },
  { id: "seed-3", placeId: "place-riverbend", placeName: "Riverbend", when: "Sep 7 · illustrative", level: "Mayfly + Caddisfly", flags: [], notes: "", photo: false, status: "Reviewed", illustrative: true, kind: "riverwatch", mission: "Look for river insects", obsType: "River insect observation", extra: [["Observed groups", "Mayfly, Caddisfly"], ["Photo", "None"]] },
];

export type Area = { id: string; name: string; view: { lat: number; lon: number; z: number }; illustrative?: boolean };
const seedAreas: Area[] = [
  { id: "area-upper", name: "Upper Ipswich", view: { lat: 42.55, lon: -71.15, z: 11 }, illustrative: true },
  { id: "area-riverbend", name: "Near Riverbend", view: { lat: 42.6376, lon: -70.9494, z: 12 }, illustrative: true },
  { id: "area-topsfield", name: "Topsfield", view: { lat: 42.642, lon: -70.939, z: 12 }, illustrative: true },
];

export type ProjFilter = { scope: "mine" | "all" | ScopeId; types: ProjectTypeId[]; status: "all" | StatusKind };

export type Entry = { route: Route; fromToday?: boolean; layer?: Layer; value?: number; focus?: "monitoring" };

export function StoreProvider({ children, onToday, initial, entry, river, onSwitchRiver }: { children: ReactNode; onToday: () => void; initial: Route; entry?: Entry; river: string; onSwitchRiver: (r: "Ipswich" | "Parker") => void }) {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [stack, setStack] = useState<Route[]>([initial]);
  const [saved, setSaved] = useState<string[]>(["place-riverbend"]);
  const [areas, setAreas] = useState<Area[]>(river === "Ipswich" ? seedAreas : []);
  const [savedEvents, setSavedEvents] = useState<string[]>([]);
  const [registered, setRegistered] = useState<string[]>([]);
  const [observations, setObservations] = useState<Obs[]>(seed);
  const [draft, setDraft] = useState<Record<string, unknown> | null>(null);
  const [mode, setMode] = useState(entry?.focus === "monitoring" ? "Monitoring" : "Conditions");
  const [focusMon, setFocusMon] = useState(entry?.focus === "monitoring");
  const [layer, setLayer] = useState<Layer>(entry?.layer ?? "river");
  const [view, setView] = useState(river === "Parker" ? { lat: 42.74, lon: -70.97, z: 11 } : { lat: 42.59, lon: -71.02, z: 11 });
  const [selected, setSelected] = useState<string | null>(null);
  const firstRiver = useRef(river);
  useLayoutEffect(() => {
    if (firstRiver.current === river) return;
    firstRiver.current = river;
    setView(river === "Parker" ? { lat: 42.74, lon: -70.97, z: 11 } : { lat: 42.59, lon: -71.02, z: 11 });
    setSelected(null);
    setSaved([]);
    setAreas([]);
  }, [river]);
  const [followed, setFollowed] = useState<string[]>([]);
  const [notify, setNotifyState] = useState<Record<string, boolean>>({ "River conditions": true, Rainfall: false, Groundwater: false, "Community needs": false, "Saved events": true, "Review status updates": true });
  const [net, setNet] = useState<"online" | "offline" | "fails">("online");
  const [cam, setCam] = useState<"allowed" | "denied">("allowed");
  const [length, setLength] = useState("quick");
  const [eventFilter, setEventFilter] = useState("All");
  const [projFilter, setProjFilterState] = useState<ProjFilter>({ scope: "mine", types: [], status: "all" });
  const [reduceMotion, setReduceMotionState] = useState(() => document.documentElement.classList.contains("reduce-motion"));
  const setReduceMotion = (v: boolean) => {
    document.documentElement.classList.toggle("reduce-motion", v);
    setReduceMotionState(v);
  };
  const [period, setPeriodState] = useState<Period>(periodFor("30d"));
  const [periodLoading, setPeriodLoading] = useState(false);
  const loadTimer = useRef<number | undefined>(undefined);
  const [prefs, setPrefsState] = useState({ mode: "norm" as "norm" | "actual", showDemand: true, showTypical: true });
  const setPeriod = (p: Period) => {
    setPeriodState(p);
    setPeriodLoading(true);
    window.clearTimeout(loadTimer.current);
    loadTimer.current = window.setTimeout(() => setPeriodLoading(false), 450);
  };
  const tog = (set: (f: (a: string[]) => string[]) => void) => (id: string) =>
    set((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));
  const roots: Record<Tab, string> = { explore: "explore", contribute: "contribute", events: "events", myriver: "myriver" };

  setReferenceWatershed(watershedOf(river)); // charts anchor to the selected river's real snapshot
  const valueFor = (l: Layer) => (entry?.layer === l && entry.value !== undefined ? entry.value : (l === "quality" ? 0 : percentFor(watershedOf(river), l)));
  const value: Store = {
    stack,
    route: stack[stack.length - 1],
    push: (r) => setStack((s) => [...s, r]),
    back: () => {
      if (stack.length > 1) setStack((s) => s.slice(0, -1));
      else if (entry?.fromToday) onToday();
    },
    tab: (t) => {
      scrollMemory.clear();
      setStack([{ name: roots[t] }]);
    },
    exitToday: onToday,
    saved, toggleSaved: tog(setSaved),
    savedEvents, toggleEvent: tog(setSavedEvents),
    registered, register: (id) => setRegistered((a) => [...a, id]),
    observations,
    addObs: (o) => setObservations((a) => [o, ...a]),
    setObs: (id, p) => setObservations((a) => a.map((o) => (o.id === id ? { ...o, ...p } : o))),
    draft, setDraft, mode, setMode, focusMon, setFocusMon, view, setView, selected, setSelected,
    followed, toggleFollow: tog(setFollowed),
    notify, setNotify: (k) => setNotifyState((n) => ({ ...n, [k]: !n[k] })),
    net, setNet, cam, setCam, length, setLength,
    period, setPeriod, periodLoading, prefs, setPrefs: (p) => setPrefsState((x) => ({ ...x, ...p })),
    projFilter, setProjFilter: (p) => setProjFilterState((f) => ({ ...f, ...p })), river, setRiver: onSwitchRiver, switcherOpen, openSwitcher: () => setSwitcherOpen(true), closeSwitcher: () => setSwitcherOpen(false), eventFilter, setEventFilter, reduceMotion, setReduceMotion,
    areas, addArea: (a) => setAreas((x) => [a, ...x]), removeArea: (id) => setAreas((x) => x.filter((a) => a.id !== id)),
    fromToday: !!entry?.fromToday, layer, setLayer, layerValue: valueFor(layer), valueFor,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/* ---------- Shared UI ---------- */
const families: Record<string, NavKey> = {
  explore: "Explore", detail: "Explore", station: "Explore", qr: "Explore", place: "Explore", membership: "Explore", learn: "Explore",
  contribute: "Contribute", insects: "Contribute", missions: "Contribute", mission: "Contribute", "offline-info": "Contribute", length: "Contribute", capture: "Contribute", "capture-edit": "Contribute", repeat: "Contribute", concern: "Contribute", riverwatch: "Contribute",
  events: "Events", event: "Events",
  myriver: "My River", impact: "My River", settings: "My River", obs: "My River", "staff-dash": "My River", "staff-create": "My River",
};

/** Exactly one destination is active: the parent tab of the current screen. */
export function activeTab(route: Route, stack: Route[], fromToday: boolean): NavKey {
  if (route.name === "tech" || route.name === "demand" || route.name === "rain-response" || route.name === "gw-river" || route.name === "compare" || route.name === "journey") return fromToday ? "Today" : "Explore";
  return families[route.name] ?? families[stack[0].name] ?? "Explore";
}

export function TabBar() {
  const s = useStore();
  return (
    <BottomNav
      active={activeTab(s.route, s.stack, s.fromToday)}
      onSelect={(l) => {
        if (l === "Today") s.exitToday();
        if (l === "Explore") s.tab("explore");
        if (l === "Contribute") s.tab("contribute");
        if (l === "Events") s.tab("events");
        if (l === "My River") s.tab("myriver");
      }}
    />
  );
}

/** Screens without bottom navigation (flows) do not show the watershed selector. */
const NavCtx = createContext(true);

/** Navigation / Back lives in the top-left corner on every screen. Top-right is for contextual actions only. */
export function Header({ title, eyebrow, onBack, onBackClick, right }: { title: string; eyebrow?: ReactNode; onBack?: boolean; onBackClick?: () => void; right?: ReactNode }) {
  const s = useStore();
  const showRiver = useContext(NavCtx);
  const back = (
    <button className="x-circle x-back" aria-label="Back" onClick={onBackClick ?? s.back}>
      <Icon name="back" />
    </button>
  );
  return (
    <>
      {showRiver && (
        // Top row: back anchored left, river selector centered on the screen, empty right slot for balance.
        <div className="x-topbar">
          {onBack && back}
          <WatershedSelector river={s.river} open={s.switcherOpen} onOpen={s.openSwitcher} />
        </div>
      )}
      {!showRiver && onBack && <div className="x-topbar">{back}</div>}
      <header className="x-header">
        <div className="x-header-text">
          {eyebrow && <p className="x-eyebrow">{eyebrow}</p>}
          <h1>{title}</h1>
        </div>
        {right}
      </header>
    </>
  );
}

export function Note({ tone = "info", children, icon }: { tone?: "info" | "warn" | "error"; children: ReactNode; icon?: string }) {
  return (
    <div className={`x-note x-note-${tone}`} role={tone === "error" ? "alert" : "note"}>
      <Icon name={icon ?? (tone === "info" ? "info" : "alert")} size={20} />
      <div>{children}</div>
    </div>
  );
}

export function Disclosure({ summary, children, open }: { summary: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="x-disclosure" open={open}>
      <summary>
        <span>{summary}</span>
        <Icon name="down" size={20} />
      </summary>
      <div className="x-disclosure-body">{children}</div>
    </details>
  );
}

const scrollMemory = new Map<string, number>();

export function Screen({ children, nav = true }: { children: ReactNode; nav?: boolean }) {
  const s = useStore();
  const ref = useRef<HTMLDivElement>(null);
  const key = `${s.route.name}:${s.route.id ?? ""}:${s.stack.length}`;
  // Restore scroll when returning via Back; the saved position is used once.
  useLayoutEffect(() => {
    const el = ref.current;
    const saved = scrollMemory.get(key);
    if (el && saved !== undefined) el.scrollTop = saved;
    scrollMemory.delete(key);
    return () => {
      if (el) scrollMemory.set(key, el.scrollTop);
    };
  }, [key]);
  return (
    <div className={`x-app ${nav ? "x-has-nav" : ""}`}>
      <div className="x-scroll" ref={ref}>
        <div className="x-page"><NavCtx.Provider value={nav}>{children}</NavCtx.Provider></div>
      </div>
      {nav && <TabBar />}
    </div>
  );
}

/** Action / Contextual Map Link. Tertiary: use only when the content belongs to a real place. */
export type MapLinkVariant = "station" | "observation" | "project" | "map";
const mapLinkLabel: Record<MapLinkVariant, string> = { station: "View station on map", observation: "View observation on map", project: "View project on map", map: "View on map" };
export function MapLink({ variant = "map", onClick }: { variant?: MapLinkVariant; onClick: () => void }) {
  return (
    <button className="td-link ctx-map-link" onClick={onClick}>
      <Icon name="map" size={16} />
      <span>{mapLinkLabel[variant]}</span>
      <span aria-hidden="true">→</span>
    </button>
  );
}
