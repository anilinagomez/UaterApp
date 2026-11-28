import type { ReactNode } from "react";
import "./projects.css";

/* ---------- One project taxonomy for the whole app ---------- */
export type ProjectTypeId = "connectivity" | "coastal" | "conservation" | "quality" | "habitat" | "research";
export type ScopeId = "ipswich" | "parker" | "essex" | "greatmarsh" | "regional";
export type StatusKind = "completed" | "ongoing" | "active" | "unknown";

const ico = (d: ReactNode) => d;
export const projectTypes: Record<ProjectTypeId, { label: string; color: string; icon: ReactNode; summary: string; problem: string; why: string; issue: string }> = {
  connectivity: {
    label: "River connectivity", color: "#2878b3",
    icon: ico(<><path d="M2 5v6M14 5v6" /><path d="M5 8h6" strokeDasharray="1.5 2" /></>),
    summary: "Work to improve river connectivity.",
    problem: "Dams and undersized crossings can interrupt river flow and make it harder for fish and other aquatic species to move through the watershed.",
    why: "Restoring river continuity can improve aquatic habitat and help water move more naturally through the watershed.",
    issue: "Fish passage",
  },
  coastal: {
    label: "Salt marsh & coastal", color: "#1b7f86",
    icon: ico(<><path d="M2 11c2-3 3-3 5 0s3 3 5 0M4 8V5M8 8V3M12 8V5" /></>),
    summary: "Restoration or assessment work in salt marsh and coastal habitat.",
    problem: "Barriers to tidal flow, invasive plants and degraded habitat can reduce the health of salt marshes and coastal waters.",
    why: "Healthy marshes and coastal habitats support wildlife and help the coast absorb tides and storms.",
    issue: "Tidal restriction",
  },
  conservation: {
    label: "Water conservation & resilience", color: "#2e7d4f",
    icon: ico(<><path d="M8 2s4 4.5 4 7.5a4 4 0 0 1-8 0C4 6.500 8 2 8 2Z" /></>),
    summary: "Work on water conservation and community resilience.",
    problem: "Water use, drought and shoreline change can put pressure on rivers and the communities that depend on them.",
    why: "Using water carefully and strengthening shorelines can leave more water for the river and reduce damage from storms.",
    issue: "Water conservation",
  },
  quality: {
    label: "Water quality & wastewater", color: "#4f7fa8",
    icon: ico(<><path d="M8 2s4 4.5 4 7.5a4 4 0 0 1-8 0C4 6.500 8 2 8 2Z" /><path d="m6 9.500 1.500 1.500L10 8" /></>),
    summary: "Work on water quality, wastewater or stormwater.",
    problem: "Stormwater and wastewater can carry pollutants to rivers and coastal waters.",
    why: "Managing stormwater and wastewater helps protect water quality for people and wildlife.",
    issue: "Water quality",
  },
  habitat: {
    label: "Habitat & stewardship", color: "#6b7a2a",
    icon: ico(<><path d="M3 13c0-6 4-9 10-10 0 6-4 10-10 10Z" /><path d="M3 13 9 7" /></>),
    summary: "Habitat protection and stewardship work.",
    problem: "Habitat loss and unmanaged growth can reduce the land and water that wildlife and rivers rely on.",
    why: "Protecting and caring for natural areas helps keep habitat connected and rivers healthy.",
    issue: "Habitat loss",
  },
  research: {
    label: "Research & monitoring", color: "#6f6a8f",
    icon: ico(<><circle cx="7" cy="7" r="4" /><path d="m10 10 3.500 3.500" /></>),
    summary: "Research and monitoring of river systems.",
    problem: "Rivers are complex, and decisions need good information about how they behave and change.",
    why: "Careful monitoring and research help show what is happening in the river and where to focus work.",
    issue: "Information gaps",
  },
};
export const projectTypeIds = Object.keys(projectTypes) as ProjectTypeId[];

export const scopes: Record<ScopeId, { label: string; area: string }> = {
  ipswich: { label: "Ipswich River", area: "Ipswich River watershed" },
  parker: { label: "Parker River", area: "Parker River watershed" },
  essex: { label: "Essex River", area: "Essex River watershed" },
  greatmarsh: { label: "Great Marsh / coastal", area: "Great Marsh / coastal" },
  regional: { label: "PIE-Rivers regional", area: "PIE-Rivers region" },
};
export const scopeIds = Object.keys(scopes) as ScopeId[];

export const statusFilters: { id: "all" | StatusKind; label: string }[] = [
  { id: "all", label: "All" }, { id: "ongoing", label: "Ongoing" }, { id: "active", label: "Active" }, { id: "completed", label: "Completed" }, { id: "unknown", label: "Date not provided" },
];

/* ---------- Map Marker / Project: the diamond always means "project"; the inner icon and accent say what kind ---------- */
export function ProjectMarker({ type, status = "unknown", selected, size = 30 }: { type: ProjectTypeId; status?: StatusKind; selected?: boolean; size?: number }) {
  const t = projectTypes[type];
  const s = selected ? size + 6 : size;
  return (
    <span className={`pj-marker ${selected ? "sel" : ""}`} aria-hidden="true">
      <svg width={s} height={s} viewBox="0 0 36 36">
        {selected && <path d="M18 .5 35.5 18 18 35.500.5 18Z" fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="2 3" />}
        <path d="M18 3 33 18 18 33 3 18Z" fill={t.color} stroke="var(--ink)" strokeWidth={selected ? 3.5 : 2.5} strokeLinejoin="round" strokeDasharray={status === "unknown" ? "4 3" : undefined} />
        <g transform="translate(10 10)" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{t.icon}</g>
      </svg>
    </span>
  );
}

export function ProjectTypeChip({ type }: { type: ProjectTypeId }) {
  const t = projectTypes[type];
  return (
    <span className="pj-chip" style={{ ["--c" as string]: t.color }}>
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{t.icon}</svg>
      {t.label}
    </span>
  );
}
export function ProjectStatusChip({ label, kind }: { label: string; kind: StatusKind }) {
  return <span className={`pj-chip pj-status pj-status-${kind}`}>{label}</span>;
}
export function ProjectScopeChip({ scope }: { scope: ScopeId }) {
  return <span className="pj-scope">{scopes[scope].area}</span>;
}

export function ProjectCard({ name, scope, type, status, statusLabel, summary, onOpen }: { name: string; scope: ScopeId; type: ProjectTypeId; status: StatusKind; statusLabel: string; summary: string; onOpen: () => void }) {
  return (
    <article className="pj-card">
      <h3>{name}</h3>
      <ProjectScopeChip scope={scope} />
      <p className="pj-chips"><ProjectTypeChip type={type} /><ProjectStatusChip kind={status} label={statusLabel} /></p>
      <p className="pj-summary">{summary}</p>
      <button className="pj-link" onClick={onOpen} aria-label={`View project: ${name}`}>View project <span aria-hidden="true">→</span></button>
    </article>
  );
}
