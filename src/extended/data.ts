import { stations, type Station } from "../data/conditions";
export type Kind = "irwa" | "usgs" | "noaa" | "obs" | "need" | "project" | "place";
export type Mode = "Conditions" | "Monitoring" | "Issues" | "Projects" | "Places" | "Missions";
export const modes: Mode[] = ["Conditions", "Monitoring", "Issues", "Projects", "Places", "Missions"];

export const kindsByMode: Record<Mode, Kind[]> = {
  Conditions: ["irwa", "usgs"],
  Monitoring: ["irwa", "usgs"],
  Issues: ["obs"],
  Projects: ["project"],
  Places: ["place"],
  Missions: ["need"],
};

export const kindMeta: Record<Kind, { label: string; shape: string; color: string; marker: "gauge" | "well" | "sample" | "issue" | "project" | "place" }> = {
  irwa: { label: "IRWA monitoring", shape: "Purple circle (gauge)", color: "#6B3FA0", marker: "gauge" },
  noaa: { label: "NOAA / NWS station", shape: "Blue hexagon (rain gauge)", color: "#6BB6E3", marker: "gauge" },
  usgs: { label: "USGS monitoring", shape: "Ochre square (well)", color: "#E3A94F", marker: "well" },
  obs: { label: "Community observation", shape: "Terracotta triangle (issue)", color: "#C9772E", marker: "issue" },
  need: { label: "Community mission need", shape: "Teal circle (sample)", color: "#123F4A", marker: "sample" },
  project: { label: "Project", shape: "Diamond, with an icon for the kind of project", color: "#6B7A2A", marker: "project" },
  place: { label: "Place to visit", shape: "Blue diamond", color: "#1B5E86", marker: "place" },
};

export type Evidence = { label: string; kind: string; source: string; note: string };

export type Layer = "rain" | "river" | "ground" | "quality";

export const layerInfo: Record<Layer, { label: string; period: string; caption: string }> = {
  rain: { label: "Rainfall", period: "last 30 days", caption: "of typical rainfall" },
  river: { label: "River flow", period: "current", caption: "of typical river flow" },
  ground: { label: "Groundwater", period: "current", caption: "of typical groundwater level" },
  quality: { label: "Water quality", period: "current", caption: "No current connected reading" },
};

export type Spot = {
  layers?: Layer[];
  /** Watershed this item belongs to. */
  river?: "Ipswich" | "Parker";
  /** Real monitoring station (see data/conditions.ts). Spots without one are illustrative. */
  stationId?: string;
  info?: Record<string, string>;
  id: string;
  name: string;
  context: string;
  kind: Kind;
  lat: number;
  lon: number;
  description: string;
  evidence: Evidence[];
  why?: string;
  time?: string;
  need?: string;
  /** Community observations are accepted at this monitoring location. */
  acceptsObs?: boolean;
  /** Mission id supported at this location (e.g. via a QR code). */
  mission?: string;
};

const noLive: Evidence = {
  label: "Live reading",
  kind: "Unavailable",
  source: "Not connected in this prototype",
  note: "Unknown is not the same as healthy. No current measurement is shown.",
};

// Marker positions are approximate town-level references for the prototype.
// They are NOT verified station, access, or observation coordinates.
const stationSpot = (st: Station): Spot => ({
  id: `st-${st.code}`, layers: [st.kind], river: st.watershed, stationId: st.id, name: st.name, context: st.place,
  kind: st.source === "USGS" ? "usgs" : "noaa", lat: st.lat, lon: st.lon, evidence: [],
  description: st.kind === "river" ? "USGS stream gage. Reports discharge (streamflow) in cubic feet per second."
    : st.kind === "ground" ? "USGS groundwater monitoring well. Reports depth to water in feet below land surface."
    : "NOAA / NWS cooperative observer station. Reports daily precipitation in inches.",
});

export const spots: Spot[] = [
  ...stations.map(stationSpot),
  {
    id: "quality-wilmington",
    river: "Ipswich",
    layers: ["quality"],
    name: "Example water-quality site",
    context: "Wilmington, MA · illustrative",
    kind: "irwa",
    lat: 42.5565,
    lon: -71.1337,
    description:
      "Placeholder for a water-quality sampling location. Which parameters are measured, and by whom, is not defined in this prototype.",
    evidence: [
      { label: "Water-quality reading", kind: "Unavailable", source: "Not connected in this prototype", note: "No reading is shown. Unknown is not the same as good quality." },
    ],
  },
  {
    id: "quality-ipswich",
    river: "Ipswich",
    layers: ["quality"],
    name: "Example water-quality site",
    context: "Ipswich, MA · illustrative",
    kind: "usgs",
    lat: 42.6692,
    lon: -70.8612,
    description: "Placeholder for a water-quality monitoring location near the lower watershed.",
    evidence: [
      { label: "Water-quality reading", kind: "Unavailable", source: "Not connected in this prototype", note: "No reading is shown for this location." },
    ],
  },
  {
    id: "obs-danvers",
    river: "Ipswich",
    name: "Example community observation",
    context: "Danvers, MA · illustrative",
    kind: "obs",
    lat: 42.5754,
    lon: -70.93,
    info: { observed: "Water level looks lower than usual; some exposed rocks near the bank.", date: "Illustrative · sample date", source: "Community observation", status: "Received" },
    description:
      "An illustrative resident observation: water level looks lower than usual. Community observations are not verified monitoring data.",
    evidence: [
      {
        label: "Water level look",
        kind: "Community observation",
        source: "Illustrative example",
        note: "Not verified monitoring data. Awaiting organization review.",
      },
    ],
  },
  {
    id: "place-riverbend",
    river: "Ipswich",
    name: "Riverbend",
    context: "Ipswich River watershed · position approximate",
    kind: "place",
    lat: 42.6376,
    lon: -70.9494,
    description:
      "A place to experience the river on foot. Details here are illustrative; confirm access and conditions with IRWA before you go.",
    evidence: [
      {
        label: "Access information",
        kind: "Unavailable",
        source: "Not verified",
        note: "Parking, trails and hours are not confirmed in this prototype.",
      },
    ],
  },
  {
    id: "need-wilmington",
    river: "Ipswich",
    name: "Observation need · upper river",
    context: "Wilmington, MA · illustrative",
    kind: "need",
    lat: 42.5465,
    lon: -71.12,
    description: "Illustrative location where a fresh water-level observation would help.",
    why: "Few recent observations exist here in this example, so a new photo and answer would fill a gap.",
    time: "About 5 minutes",
    need: "Water level compared with usual, plus a river photo",
    evidence: [],
  },
  {
    id: "need-reading",
    river: "Ipswich",
    name: "Observation need · Reading",
    context: "Reading, MA · illustrative",
    kind: "need",
    lat: 42.532,
    lon: -71.07,
    description: "Illustrative location where a fresh water-level observation would help.",
    why: "It sits between two example monitoring sites, so an observation could show whether conditions look similar.",
    time: "About 5 minutes",
    need: "Water level compared with usual, plus a river photo",
    evidence: [],
  },
  {
    id: "need-middleton",
    river: "Ipswich",
    name: "Observation need · Middleton",
    context: "Middleton, MA · illustrative",
    kind: "need",
    lat: 42.605,
    lon: -71.0,
    description: "Illustrative location where a fresh water-level observation would help.",
    why: "Observations here could be compared with the nearby example gage.",
    time: "About 5 minutes",
    need: "Water level compared with usual, plus a river photo",
    evidence: [],
  },
  {
    id: "need-topsfield",
    river: "Ipswich",
    name: "Observation need · Topsfield",
    context: "Topsfield, MA · illustrative",
    kind: "need",
    lat: 42.62,
    lon: -70.97,
    description: "Illustrative location where a fresh water-level observation would help.",
    why: "The lower river is a place where low flow can be easy to see from a safe viewpoint.",
    time: "About 5 minutes",
    need: "Water level compared with usual, plus a river photo",
    evidence: [],
  },
];

export const mapCenter = { lat: 42.59, lon: -71.02, z: 11 };

export const missions = [
  {
    id: "low-flow",
    category: "Community observation",
    difficulty: "Beginner friendly",
    title: "Low-Flow Watch",
    blurb: "Help us see where the river looks lower than usual.",
    time: "5 minutes",
    area: "Upper and middle watershed (illustrative)",
    need: "Water level look + one river photo",
    open: true,
    question: "Where along the river does water level look lower than usual right now?",
    whyNeeded:
      "Monitoring sites are far apart. Resident observations can show where conditions may differ between them, as a lead for further work.",
    steps: [
      "Go to a safe viewpoint near the river.",
      "Take a photo showing the riverbank and water surface.",
      "Say how the water level looks compared with usual.",
      "Add anything unusual you notice, if you like.",
    ],
    review:
      "Observations are reviewed by IRWA staff before they are used. Review can take time, and some may be marked as needing more information.",
    use: "Reviewed observations may be summarized in a mission summary and compared with existing monitoring information. They are not official monitoring data.",
  },
  {
    id: "river-insects",
    category: "Community observation",
    difficulty: "Beginner friendly",
    title: "Look for river insects",
    blurb: "Note which kinds of river insects you notice at the water’s edge.",
    time: "10–15 min",
    area: "Upper and middle watershed (illustrative)",
    need: "Which insect groups you notice, plus an optional photo",
    open: true,
    question: "Which groups of river insects can people notice at the water’s edge right now?",
    whyNeeded: "Some aquatic insects are more sensitive to changing water conditions than others. Seeing which groups are present can provide useful community observations about river habitat.",
    steps: [
      "Go to a safe viewpoint near the water’s edge.",
      "Look around shallow areas, rocks, and vegetation.",
      "Choose which insect groups you noticed, or say you are not sure.",
      "Add a photo if you like.",
    ],
    review: "Observations are reviewed by IRWA staff before they are used. Review can take time, and some may be marked as needing more information.",
    use: "Reviewed observations may be summarized as community information about river habitat. They are not an official water-quality test or a scientific assessment.",
  },
  {
    id: "bank-check",
    category: "Community observation",
    difficulty: "Beginner friendly",
    title: "Riverbank Check",
    blurb: "Note erosion or debris along the banks.",
    time: "10 minutes",
    area: "Lower watershed (illustrative)",
    need: "Erosion and debris notes",
    open: false,
    question: "Where are banks showing visible erosion or debris?",
    whyNeeded: "Illustrative mission to show how other mission types would be listed.",
    steps: ["Illustrative steps would appear here."],
    review: "Illustrative: staff review would be described here.",
    use: "Illustrative: how contributions are used would be described here.",
  },
  {
    id: "wildlife",
    category: "Community observation",
    difficulty: "Beginner friendly",
    title: "Shoreline Wildlife Notes",
    blurb: "Record what you see along the water.",
    time: "15 minutes",
    area: "Any safe public viewpoint (illustrative)",
    need: "Wildlife sightings",
    open: false,
    question: "Which wildlife are residents seeing along the river?",
    whyNeeded: "Illustrative mission to show how other mission types would be listed.",
    steps: ["Illustrative steps would appear here."],
    review: "Illustrative: staff review would be described here.",
    use: "Illustrative: how contributions are used would be described here.",
  },
];

export const lengths = [
  { id: "quick", title: "5-minute quick observation", note: "One photo and one question.", avail: true },
  { id: "walk", title: "30-minute river walk", note: "Several stops along a safe route.", avail: false },
  { id: "guided", title: "1-hour guided monitoring", note: "With IRWA staff or trained volunteers.", avail: false },
  { id: "event", title: "2-hour volunteer event", note: "A group work session.", avail: false },
];

export type EventItem = {
  id: string;
  title: string;
  when: string;
  where: string;
  type: "Walk" | "Learning" | "Volunteer" | "Training";
  beginner: boolean;
  reg: string;
  state: "open" | "full" | "error" | "closed" | "past";
  blurb: string;
  placeId?: string;
};

export const events: EventItem[] = [
  { id: "ev-walk", title: "Riverbend river walk", when: "Sample date · Saturday, 9:30–11:00 am", where: "Riverbend (position approximate)", type: "Walk", beginner: true, reg: "Registration required · free (illustrative)", state: "open", blurb: "An easy guided walk to notice the river, its banks and wildlife.", placeId: "place-riverbend" },
  { id: "ev-learn", title: "Who lives in the river? Learning session", when: "Sample date · Sunday, 1:00–2:30 pm", where: "Learning location (to be confirmed)", type: "Learning", beginner: true, reg: "Registration required (illustrative)", state: "full", blurb: "A hands-on look at small river creatures and what they tell us." },
  { id: "ev-clean", title: "Volunteer shoreline cleanup", when: "Sample date · Saturday, 8:30–10:30 am", where: "Public river access (to be confirmed)", type: "Volunteer", beginner: true, reg: "Registration required (illustrative)", state: "error", blurb: "Join neighbors to pick up trash along an access point. Gloves provided in this example." },
  { id: "ev-train", title: "Low-flow observation training", when: "Sample date · Wednesday, 6:30–8:00 pm", where: "Online (illustrative)", type: "Training", beginner: false, reg: "Registration required (illustrative)", state: "open", blurb: "Practice describing river conditions before joining missions." },
];

events.push(
  { id: "ev-closed", title: "Evening river sounds walk", when: "Sample date · Friday, 6:00–7:30 pm", where: "Riverbend (position approximate)", type: "Walk", beginner: true, reg: "Registration closed (illustrative)", state: "closed", blurb: "A quiet evening walk. Registration has closed in this example.", placeId: "place-riverbend" },
  { id: "ev-past", title: "Spring river cleanup", when: "Sample date · earlier this year", where: "Public river access (to be confirmed)", type: "Volunteer", beginner: true, reg: "This event has ended (illustrative)", state: "past", blurb: "A past volunteer event shown to illustrate the Past event state." },
);

export const actionGroups: Record<string, { title: string; what: string; why: string; how: string; link?: string }[]> = {
  Today: [
    { title: "Water later in the day", what: "Move garden watering to the evening.", why: "Less water is lost to heat, leaving more for the river.", how: "Set a reminder for after sunset.", link: "low-flow" },
    { title: "Check the river", what: "Look at today's conditions before planning outdoor time.", why: "Conditions change with rain and season.", how: "Open Today and explore each measure." },
  ],
  "At home": [
    { title: "Run full loads", what: "Wait for a full dishwasher or laundry load.", why: "It reduces household water use.", how: "Start with your next load." },
    { title: "Fix a drip", what: "Check taps and toilets for leaks.", why: "Small leaks add up over weeks.", how: "Listen for running water; ask a plumber if unsure." },
  ],
  "In my yard": [
    { title: "Let the lawn rest", what: "Water less often but deeper, or let grass go dormant.", why: "Outdoor watering is a large share of summer demand.", how: "Try skipping one watering this week." },
    { title: "Catch rain", what: "Use a rain barrel where permitted.", why: "Captured rain can replace tap water for plants.", how: "Check local rules and barrel options." },
  ],
  "In my community": [
    { title: "Share the river", what: "Tell a neighbor what you learned about river flow.", why: "Shared awareness helps shared habits.", how: "Send a link or talk at your next walk." },
    { title: "Contribute an observation", what: "Join a Community Mission.", why: "Resident observations can point to places needing attention.", how: "Open Contribute and choose a mission.", link: "mission" },
  ],
  "With IRWA": [
    { title: "Join an event", what: "Browse walks, learning sessions and volunteer days.", why: "Time outside builds connection and local knowledge.", how: "Open Events.", link: "events" },
    { title: "Consider membership", what: "Learn how membership supports IRWA's work.", why: "Member support funds monitoring and education.", how: "See the membership card on Riverbend." },
  ],
};

export const topics = [
  { id: "watershed", title: "What is a watershed?", short: "All the land that drains to one river.", more: "Rain and snowmelt that land anywhere in the watershed flow, over ground or underground, toward the Ipswich River. What happens on land affects the river.", source: "IRWA educational summary (illustrative text for this prototype)" },
  { id: "lowflow", title: "Why does low river flow matter?", short: "Less water means less habitat and supply.", more: "When flow is low, fish and other river life have less space and warmer, slower water. Low flow also means less water for people. Flow is compared with typical values for the time of year.", source: "IRWA educational summary (illustrative). Check USGS for measured values." },
  { id: "quality", title: "How is water quality assessed?", short: "Samples are compared with official criteria.", more: "Water quality is judged by lab or field measurements checked against official standards. A photo or a look at the river cannot show whether water is safe. Follow official guidance before swimming, paddling, fishing or drinking.", source: "IRWA educational summary (illustrative). Official guidance comes from state and local agencies." },
  { id: "ground", title: "What is groundwater?", short: "Water stored underground that feeds rivers.", more: "Groundwater seeps into rivers between storms. When groundwater is low, rivers can drop faster in dry weather.", source: "IRWA educational summary (illustrative text for this prototype)" },
];

export type TechRow = { label: string; value: string; kind?: string };
export const tech: Record<Exclude<Layer, "quality">, { title: string; intro: string; rows: TechRow[]; interpretation: string; method: string }> = {
  river: {
    title: "River flow",
    intro: "How much water is moving down the Ipswich River compared with what is typical for this time of year.",
    rows: [
      { label: "Latest value", value: "{pct}% of typical (Uater comparison, derived from the real measurement)", kind: "Real data snapshot" },
      { label: "Unit", value: "Percent of typical flow (cubic feet per second when connected)" },
      { label: "Comparison with typical", value: "Typical is shown as 100%" },
      { label: "Trend", value: "Not available in this prototype", kind: "Unavailable" },
      { label: "Monitoring station", value: "Shown in the measurement panel above and on the Explore map.", kind: "Real data snapshot" },
      { label: "Source", value: "USGS stream gage records (real data snapshot)", kind: "Real data snapshot" },
      { label: "Observation time", value: "Not available in this prototype", kind: "Unavailable" },
      { label: "Historical context", value: "Typical comes from historical records for this time of year", kind: "Historical" },
    ],
    interpretation: "Below typical flow means less water for river habitat and supply. It does not by itself say whether water is safe to use.",
    method: "Flow is estimated at a gage from river height and a rating curve, then compared with the long-term typical for the same date. Provisional data can be revised. Source details and dates will show here once data is connected.",
  },
  rain: {
    title: "Rainfall",
    intro: "How much rain fell over the reporting period compared with what is typical.",
    rows: [
      { label: "Rainfall total", value: "{pct}% of typical (derived from the real 30-day NOAA total)", kind: "Real data snapshot" },
      { label: "Reporting period", value: "Last 30 days" },
      { label: "Typical comparison", value: "Typical is shown as 100% of the 30-day normal" },
      { label: "Station / source", value: "Shown in the measurement panel above and on the Explore map.", kind: "Real data snapshot" },
      { label: "Update date", value: "Not available in this prototype", kind: "Unavailable" },
      { label: "Trend", value: "Not available in this prototype", kind: "Unavailable" },
      { label: "Historical comparison", value: "Compared with a multi-decade normal for the same period", kind: "Historical" },
      { label: "Relationship to river", value: "Less rain means less refilling of rivers and groundwater, with a delay", kind: "Modeled" },
    ],
    interpretation: "Below typical rainfall can lead to lower river flow and groundwater later. The effect depends on soil moisture, season and local use.",
    method: "Rainfall totals are summed from gauges or radar-based estimates and compared with the normal for the same 30-day window. Gauge and radar totals can differ. Source and date will show here once data is connected.",
  },
  ground: {
    title: "Groundwater",
    intro: "See how groundwater compares with what is typical for this time of year and how conditions have changed over time.",
    rows: [
      { label: "Latest observation", value: "{pct}% of typical (Uater comparison, derived from the real measurement)", kind: "Real data snapshot" },
      { label: "Depth / unit", value: "Depth to water in feet below land surface (when connected)" },
      { label: "Well / station", value: "Shown in the measurement panel above and on the Explore map.", kind: "Real data snapshot" },
      { label: "Seasonal comparison", value: "Typical is shown as 100% for the season" },
      { label: "Data status", value: "Real data snapshot. Values can be provisional or delayed.", kind: "Real data snapshot" },
      { label: "Source", value: "USGS groundwater monitoring well (real data snapshot)", kind: "Real data snapshot" },
      { label: "Observation date", value: "Not available in this prototype", kind: "Unavailable" },
    ],
    interpretation: "Low groundwater means less water seeps into rivers between storms and into local wells. Groundwater changes slowly.",
    method: "Groundwater level is read from a well and compared with the typical level for the same time of year. Some wells report with a delay of days or weeks, so the latest reading may not reflect today. Source and date will show here once data is connected.",
  },
};

export const waterQualityParams = [
  { id: "temp", label: "Temperature", unit: "°C or °F (when connected)", why: "Warmer water holds less dissolved oxygen." },
  { id: "do", label: "Dissolved oxygen", unit: "mg/L (when connected)", why: "Fish and other river life need oxygen in the water." },
  { id: "cond", label: "Conductivity", unit: "µS/cm (when connected)", why: "Conductivity reflects dissolved salts and minerals." },
  { id: "turb", label: "Turbidity", unit: "NTU (when connected)", why: "Turbidity describes how cloudy the water is." },
  { id: "ph", label: "pH", unit: "pH units (when connected)", why: "pH describes how acidic or basic the water is." },
];

/* ---------- Monitoring categories (Explore → Monitoring filter) ---------- */
export type MonCat = "river" | "rain" | "ground" | "quality" | "community";
export const monFilters: { id: "all" | MonCat; label: string }[] = [
  { id: "all", label: "All" }, { id: "river", label: "River" }, { id: "rain", label: "Rain" },
  { id: "ground", label: "Groundwater" }, { id: "quality", label: "Water quality" }, { id: "community", label: "Community" },
];
export const monCatOf = (s: Spot): MonCat => (s.kind === "obs" || s.kind === "need" ? "community" : ((s.layers?.[0] ?? "river") as MonCat));
export const monCatLabel: Record<MonCat, string> = { river: "River gauge", rain: "Rain gauge", ground: "Groundwater well", quality: "Water-quality site", community: "Community observation" };
export const monCatShape: Record<MonCat, string> = { river: "Circle with wave", rain: "Hexagon with drop", ground: "Square with well", quality: "Inverted triangle with flask", community: "Pentagon with eye" };

/* ---------- Why here? (illustrative, never a claim of real scientific need) ---------- */
export const whyReasons = ["No recent observations", "Gap between monitoring locations", "Recent condition change", "Repeat observation requested", "Restoration project nearby", "Seasonal monitoring need"] as const;
export type WhyReason = (typeof whyReasons)[number];
export const whyText: Record<WhyReason, string> = {
  "No recent observations": "We have little recent information from this part of the watershed.",
  "Gap between monitoring locations": "This area sits between monitoring locations, so conditions here are hard to infer.",
  "Recent condition change": "Nearby conditions have moved recently and a fresh look would help.",
  "Repeat observation requested": "A fresh observation here would make earlier ones easier to compare.",
  "Restoration project nearby": "A restoration project is nearby, so conditions here are useful to follow over time.",
  "Seasonal monitoring need": "Late-season observations help show how conditions change through the year.",
};
export const whyHereBySpot: Record<string, WhyReason> = {
  "need-wilmington": "Gap between monitoring locations", "need-reading": "No recent observations", "need-middleton": "Seasonal monitoring need", "need-topsfield": "Repeat observation requested",
};
export const whyHereByMission: Record<string, WhyReason> = { "low-flow": "No recent observations", "river-insects": "No recent observations", "bank-check": "Seasonal monitoring need", wildlife: "Seasonal monitoring need" };

/* ---------- Alerts (illustrative copy) ---------- */
export const alertCategories: { key: string; examples: { title: string; body: string }[] }[] = [
  { key: "River conditions", examples: [{ title: "River condition changed", body: "Ipswich River flow moved from Typical to Below Typical." }] },
  { key: "Rainfall", examples: [{ title: "Rainfall is well below typical", body: "Rainfall over the past 30 days is substantially below typical." }] },
  { key: "Groundwater", examples: [{ title: "Groundwater condition changed", body: "Groundwater near Topsfield moved to Deeper than typical." }, { title: "New groundwater observation", body: "A new reading is available for the Topsfield groundwater well." }] },
  { key: "Community needs", examples: [{ title: "Observation needed near Topsfield", body: "A fresh water-level observation would help fill a recent information gap." }] },
  { key: "Saved events", examples: [{ title: "Event reminder", body: "Riverbend river walk is coming up on Saturday." }] },
];
