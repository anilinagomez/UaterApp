import type { CSSProperties, ReactNode } from "react";

/* =====================================================================
   Uater Icon System. One concept = one icon = one component.
   Every screen imports <Icon name=... /> or <Marker kind=... />. Nothing is redrawn per screen.
   Grid 24px, 2.5px stroke, round caps and joins. Colour comes from currentColor, set by `tone`.
   Allowed sizes: 16, 20, 24, 32, 40.
   ===================================================================== */
export const ICON_SIZES = [16, 20, 24, 32, 40] as const;
export type IconTone = "default" | "active" | "inverse" | "disabled";

const waves = (
  <>
    <path d="M3 8c2.2 0 2.2-1.5 4.5-1.5S9.8 8 12 8s2.2-1.5 4.5-1.5S18.8 8 21 8" />
    <path d="M3 12c2.2 0 2.2-1.5 4.5-1.5S9.8 12 12 12s2.2-1.5 4.5-1.5S18.8 12 21 12" />
    <path d="M3 16c2.2 0 2.2-1.5 4.5-1.5S9.8 16 12 16s2.2-1.5 4.5-1.5S18.8 16 21 16" />
  </>
);
const bars = (<><path d="M4 20h16" /><path d="M7 20v-6M12 20V6M17 20v-9" /></>);
const person = (<><circle cx="12" cy="8" r="3.2" /><path d="M5.5 20c.7-4.2 3-6 6.5-6s5.8 1.8 6.5 6" /></>);
const drop = <path d="M12 2.5c-1.7 2.2-2.6 3.5-2.6 4.6a2.6 2.6 0 0 0 5.2 0c0-1.1-.9-2.4-2.6-4.6Z" />;

const line: Record<string, ReactNode> = {
  /* Conditions (what is measured) */
  rain: (<><path d="M7 15h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.2 8.5 3.5 3.5 0 0 0 7 15Z" /><path d="m8 18-1 2m5-2-1 2m5-2-1 2" /></>),
  river: waves,
  quality: (<><path d="M10 3h4M11 3v6l-4.6 8.2A1.6 1.6 0 0 0 7.8 19.6h8.4a1.6 1.6 0 0 0 1.4-2.4L13 9V3" /><path d="M8.6 15h6.8" /></>),
  /* Explore modes */
  conditions: waves,
  monitoring: bars,
  community: person,
  /* Monitoring site: a well (where it is measured) */
  well: (<><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M9 7v6M15 7v6M7 17c1.7-1.2 3.3-1.2 5 0s3.3 1.2 5 0" /></>),
  /* Utility */
  back: <path d="m15 18-6-6 6-6" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  zoomin: <path d="M12 5v14M5 12h14" />,
  zoomout: <path d="M5 12h14" />,
  search: (<><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>),
  filter: (<><path d="M4 7h5M15 7h5M4 17h9M19 17h1" /><circle cx="12" cy="7" r="2.2" /><circle cx="16" cy="17" r="2.2" /></>),
  locate: (<><circle cx="12" cy="12" r="6.5" /><circle cx="12" cy="12" r="1.8" fill="currentColor" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></>),
  map: (<><path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2Z" /><path d="M9 4v14M15 6v14" /></>),
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  bookmark: <path d="M7 4h10v16l-5-3.5L7 20Z" />,
  info: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5M12 8h.01" /></>),
  alert: (<><path d="M12 4 3 19h18Z" /><path d="M12 10v4M12 17h.01" /></>),
  offline: (<><path d="M3 3l18 18" /><path d="M8.5 16.5a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 4-2.4M19 12.5a10 10 0 0 0-5.5-2.9M12 20h.01" /></>),
  clock: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3 2" /></>),
  calendar: (<><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3v4M16 3v4" /></>),
  settings: (<><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" /></>),
  camera: (<><path d="M4 8h3l1.5-2h7L17 8h3v11H4Z" /><circle cx="12" cy="13" r="3.5" /></>),
  leaf: (<><path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14Z" /><path d="M5 19 13 11" /></>),
  staff: (<><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M8 9h8M8 13h8M8 17h4" /></>),
  pin: (<><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.400-6.500 11-6.500 11Z" /><circle cx="12" cy="10" r="2.3" /></>),
  refresh: (<><path d="M19 7v5h-5M5 17v-5h5" /><path d="M7.1 8.2A7 7 0 0 1 18.5 11M5.5 13A7 7 0 0 0 17 15.8" /></>),
  /* Actions and learning: open hand supporting a water drop */
  help: (<>{drop}<path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17" /><path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9" /><path d="m2 16 6 6" /></>),
  /* Bottom navigation */
  today: (<><path d="M5 18V8l7-4 7 4v10" /><path d="M9 18v-5h6v5M3 20h18" /></>),
  explore: (<><circle cx="12" cy="12" r="8" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></>),
  contribute: (<><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" /><path d="M12 9v6M9 12h6" /></>),
  events: (<><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3v4M16 3v4" /></>),
  myriver: (<><path d="M12 2.5c-1.5 2-2.3 3.1-2.3 4.1a2.3 2.3 0 0 0 4.6 0c0-1-.8-2.1-2.3-4.1Z" /><path d="M3 13c2.2 0 2.2-1.5 4.5-1.5S9.8 13 12 13s2.2-1.5 4.5-1.5S18.8 13 21 13" /><path d="M3 18c2.2 0 2.2-1.5 4.5-1.5S9.8 18 12 18s2.2-1.5 4.5-1.5S18.8 18 21 18" /></>),
};
// Older names kept so every call site resolves to the same master drawing.
const alias: Record<string, string> = { sliders: "filter", person: "community", chart: "monitoring", ground_well: "well" };
export type IconName = keyof typeof line | "ground" | "sliders" | "person" | "chart";

/** Groundwater condition: two brown ground layers over a blue groundwater layer, ink outline. */
const groundIcon = (
  <g strokeWidth="2" strokeLinejoin="round">
    <rect x="3.5" y="4" width="17" height="5.2" rx="1.6" fill="var(--terracotta)" />
    <rect x="3.5" y="9.2" width="17" height="5.2" fill="var(--soil)" />
    <rect x="3.5" y="14.4" width="17" height="5.6" rx="1.6" fill="#4A90C2" />
  </g>
);

const toneStyle: Record<IconTone, CSSProperties> = {
  default: {},
  active: { color: "var(--river)" },
  inverse: { color: "#fff" },
  disabled: { opacity: 0.45 },
};

export function Icon({ name, size = 24, tone = "default" }: { name: IconName | string; size?: number; tone?: IconTone }) {
  const key = alias[name] ?? name;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={toneStyle[tone]}>
      {key === "ground" ? groundIcon : line[key]}
    </svg>
  );
}

/* =====================================================================
   Markers. One drawing per kind. State only changes halo, scale and emphasis, never the glyph.
   ===================================================================== */
export type MarkerKind = "river" | "rain" | "ground" | "quality" | "observation" | "need" | "project" | "place";
export type MarkerState = "default" | "selected" | "disabled" | "legend";

const ring = { stroke: "var(--ink)", strokeWidth: 3, strokeLinejoin: "round" as const };
const glyph = { stroke: "#fff", strokeWidth: 2, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export function Marker({ kind, size = 28, state = "default" }: { kind: MarkerKind; size?: number; state?: MarkerState }) {
  const pad = size * (3 / 26); // room for the halo, outside the layout box
  const full = size + pad * 2;
  const selected = state === "selected";
  return (
    <span className="ds-marker" aria-hidden="true" style={{ position: "relative", width: size, height: size, transform: selected ? "scale(1.2)" : undefined, opacity: state === "disabled" ? 0.4 : undefined, filter: state === "disabled" ? "grayscale(1)" : undefined }}>
      <svg width={full} height={full} viewBox="-3 -3 32 32" style={{ position: "absolute", left: -pad, top: -pad, overflow: "visible" }}>
        {selected && <circle cx="13" cy="13" r="15" fill="#fff" stroke="var(--ink)" strokeWidth="1.6" />}
        {kind === "river" && <><circle cx="13" cy="13" r="10.5" fill="var(--cond-river)" {...ring} /><path d="M7 11.5c2-2 4-2 6 0s4 2 6 0M7 16c2-2 4-2 6 0s4 2 6 0" {...glyph} /></>}
        {kind === "rain" && <><path d="M13 2 22.5 7.5v11L13 24 3.5 18.5v-11Z" fill="var(--cond-rain)" {...ring} /><path d="M13 8c-2.2 3-3 4.2-3 5.6a3 3 0 0 0 6 0C16 12.2 15.2 11 13 8Z" {...glyph} /></>}
        {kind === "ground" && <><rect x="3" y="3" width="20" height="20" rx="3" fill="var(--cond-ground)" {...ring} /><path d="M9 7v7M17 7v7M7 17c2-1.4 4-1.4 6 0s4 1.4 6 0" {...glyph} /></>}
        {kind === "quality" && <><path d="M2 4h22L13 23Z" fill="var(--marker-gauge)" {...ring} /><path d="M11 6.5h4M12 6.5V10l-3 5.5h8L14 10V6.5" {...glyph} transform="translate(0 -1)" /></>}
        {kind === "observation" && <path d="M13 2.5 24 23H2Z" fill="var(--terracotta)" {...ring} />}
        {kind === "need" && <circle cx="13" cy="13" r="10.5" fill="var(--teal)" {...ring} />}
        {kind === "project" && <path d="M13 1.5 24.5 13 13 24.5 1.5 13Z" fill="var(--marker-project)" {...ring} />}
        {kind === "place" && <path d="M13 1.5 24.5 13 13 24.5 1.5 13Z" fill="var(--river)" {...ring} />}
      </svg>
    </span>
  );
}
