import { useEffect, useRef, useState } from "react";
import { EmptyState, Header, Icon, Note, Rail, Screen, useStore } from "./core";
import { MiniMap, WatershedMap } from "./MapView";
import { projects, projectById, type Project } from "./projectsData";
import { ProjectCard, ProjectMarker, ProjectScopeChip, ProjectStatusChip, ProjectTypeChip, projectTypeIds, projectTypes, scopeIds, scopes, statusFilters, type ScopeId } from "../design-system/projects";

const ariaFor = (p: Project) => `${p.name}, ${projectTypes[p.type].label.toLowerCase()} project, ${scopes[p.scope].label}, ${p.statusLabel.toLowerCase()}`;

/** Filtering. "mine" prioritizes the current river and keeps regional work visible. */
function useFiltered() {
  const s = useStore();
  const f = s.projFilter;
  const mine = s.river === "Parker" ? "parker" : "ipswich";
  const base = projects.filter((p) => {
    if (f.scope === "mine" ? !(p.scope === mine || p.scope === "regional") : f.scope !== "all" && p.scope !== f.scope) return false;
    if (f.types.length && !f.types.includes(p.type)) return false;
    if (f.status !== "all" && p.status !== f.status) return false;
    return true;
  });
  return { base, mine: mine as ScopeId, f };
}

function FilterSheet({ onClose }: { onClose: () => void }) {
  const s = useStore();
  const f = s.projFilter;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const toggle = (t: (typeof projectTypeIds)[number]) => s.setProjFilter({ types: f.types.includes(t) ? f.types.filter((x) => x !== t) : [...f.types, t] });
  return (
    <div className="x-modal" role="presentation" onClick={onClose}>
      <div className="x-modal-sheet" role="dialog" aria-modal="true" aria-label="Filter projects" ref={ref} onClick={(e) => e.stopPropagation()}>
        <div className="x-sheet-handle" aria-hidden="true" />
        <h2>Filter projects</h2>
        <fieldset className="x-fieldset"><legend>Project type</legend>
          <div className="pj-filter-chips">
            {projectTypeIds.map((t) => (<button key={t} className="x-chip pj-fchip" aria-pressed={f.types.includes(t)} onClick={() => toggle(t)}>{projectTypes[t].label}</button>))}
          </div>
        </fieldset>
        <fieldset className="x-fieldset"><legend>Status</legend>
          <div className="pj-filter-chips">
            {statusFilters.map((o) => (<button key={o.id} className="x-chip pj-fchip" aria-pressed={f.status === o.id} onClick={() => s.setProjFilter({ status: o.id })}>{o.label}</button>))}
          </div>
        </fieldset>
        <div className="x-row-btns">
          <button className="x-btn" onClick={() => s.setProjFilter({ types: [], status: "all", scope: "mine" })}>Clear</button>
          <button className="x-btn x-btn-primary" onClick={onClose}>Show projects</button>
        </div>
      </div>
    </div>
  );
}

function ProjectSheet({ p }: { p: Project }) {
  const s = useStore();
  return (
    <section className="x-sheet" role="dialog" aria-label={`Selected project: ${p.name}`} key={p.id}>
      <div className="x-sheet-handle" aria-hidden="true" />
      <div className="x-sheet-head">
        <span className="x-sheet-icon"><ProjectMarker type={p.type} status={p.status} size={28} /></span>
        <div><h2>{p.name}</h2><ProjectScopeChip scope={p.scope} /></div>
        <button className="x-circle" aria-label="Close project preview" onClick={() => s.setSelected(null)}><Icon name="close" /></button>
      </div>
      <p className="pj-chips"><ProjectTypeChip type={p.type} /><ProjectStatusChip kind={p.status} label={p.statusLabel} /></p>
      <p>{p.summary ?? projectTypes[p.type].summary}</p>
      <p className="x-muted">Approximate location</p>
      <div className="x-actions"><button className="x-btn x-btn-primary" onClick={() => s.push({ name: "project", id: p.id })}>View project</button></div>
    </section>
  );
}

export function ProjectsPanel({ asList }: { asList: boolean }) {
  const s = useStore();
  const { base, mine, f } = useFiltered();
  const [sheet, setSheet] = useState(false);
  const filterCount = f.types.length + (f.status !== "all" ? 1 : 0);
  const scopeItems = [{ id: "mine", label: `${scopes[mine].label} + regional` }, { id: "all", label: "All" }, ...scopeIds.map((id) => ({ id, label: scopes[id].label }))];
  const mapped = base.filter((p) => p.loc);
  const unmapped = base.length - mapped.length;
  const selected = base.find((p) => p.id === s.selected);
  const clear = () => s.setProjFilter({ scope: "mine", types: [], status: "all" });
  const open = (p: Project) => s.push({ name: "project", id: p.id });
  const groups: [string, Project[]][] = f.scope === "mine"
    ? [["Relevant to your river", base.filter((p) => p.scope === mine)], ["Regional projects", base.filter((p) => p.scope === "regional")]]
    : [["", base]];

  return (
    <>
      <Rail label="Project scope" items={scopeItems} value={f.scope} onChange={(id) => s.setProjFilter({ scope: id as never })} />
      <div className="pj-bar">
        <button className="x-btn pj-filter-btn" aria-haspopup="dialog" onClick={() => setSheet(true)}>Filters{filterCount ? ` (${filterCount})` : ""}</button>
        <p className="pj-count" aria-live="polite">{base.length} {base.length === 1 ? "project" : "projects"}</p>
      </div>

      {base.length === 0 ? (
        <div className="x-empty" role="status">
          <h2>No projects match these filters</h2>
          <p>Try another watershed, project type, or status.</p>
          <button className="x-btn" onClick={clear}>Clear filters</button>
        </div>
      ) : asList ? (
        <div className="pj-list">
          {groups.map(([title, list]) => list.length > 0 && (
            <section key={title || "all"} className="x-block">
              {title && <h2>{title}</h2>}
              {list.map((p) => (
                <ProjectCard key={p.id} name={p.name} scope={p.scope} type={p.type} status={p.status} statusLabel={p.statusLabel} summary={p.summary ?? projectTypes[p.type].summary} onOpen={() => open(p)} />
              ))}
            </section>
          ))}
        </div>
      ) : (
        <>
          <div className="x-map-wrap">
            <WatershedMap items={mapped.map((p) => ({ id: p.id, name: p.name, lat: p.loc!.lat, lon: p.loc!.lon }))}
              labelFor={(pt) => ariaFor(projectById(pt.id)!)}
              renderMarker={(pt, sel) => { const p = projectById(pt.id)!; return <ProjectMarker type={p.type} status={p.status} selected={sel} />; }} />
            {mapped.length === 0 && <div className="x-map-empty"><EmptyState title="None of these projects has a single map location. Switch to List to see them." /></div>}
            {selected && selected.loc && <ProjectSheet p={selected} />}
          </div>
          {unmapped > 0 && mapped.length > 0 && <p className="x-muted">{unmapped} {unmapped === 1 ? "project has" : "projects have"} no single map location (regional or location not provided). Switch to List to see {unmapped === 1 ? "it" : "them"}.</p>}
        </>
      )}
      {sheet && <FilterSheet onClose={() => setSheet(false)} />}
    </>
  );
}

/** Project detail: what is it, where, what kind, what status, why it matters. */
export function ProjectDetail({ id }: { id: string }) {
  const s = useStore();
  const p = projectById(id);
  const [note, setNote] = useState(false);
  if (!p) return null;
  const t = projectTypes[p.type];
  const following = s.followed.includes(p.id);
  const where = [p.municipality, scopes[p.scope].area].filter(Boolean).join(" · ");
  return (
    <Screen>
      <Header title={p.name} eyebrow="PROJECT" onBack />
      <p className="x-muted">{where}{!p.municipality ? " · Municipality not provided" : ""}</p>
      <p className="pj-chips"><ProjectTypeChip type={p.type} /><ProjectStatusChip kind={p.status} label={p.statusLabel} /></p>
      <p className="ch-helper">Prototype: the descriptions below are general. Only the name, scope and any listed status come from the PIE-Rivers inventory. Locations are approximate.</p>

      <section className="x-block"><h2>What problem does this address?</h2><p>{t.problem}</p></section>
      <section className="x-block"><h2>What changed?</h2><p>{p.changed ?? "Project details are limited in the current source."}</p></section>
      <section className="x-card"><h2>Why it matters to the river</h2><p>{t.why}</p></section>

      <section className="x-block">
        <h2>Where is it?</h2>
        <dl className="x-facts">
          <div><dt>Municipality</dt><dd>{p.municipality ?? "Not provided"}</dd></div>
          <div><dt>Scope</dt><dd>{scopes[p.scope].area}</dd></div>
        </dl>
        {p.loc ? <MiniMap lat={p.loc.lat} lon={p.loc.lon} /> : <p className="x-muted">{p.scope === "regional" ? "This project spans the PIE-Rivers region and has no single location." : "Location not provided."}</p>}
      </section>

      <section className="x-block">
        <h2>Related issue</h2>
        <button className="x-row x-row-card" onClick={() => { s.setMode("Issues"); s.tab("explore"); }}><span><strong>{t.issue}</strong><span className="x-muted">See related issues in Explore</span></span><Icon name="chevron" size={20} /></button>
      </section>

      <section className="x-block">
        <h2>Source</h2>
        <p><strong>PIE-Rivers Restoration Partnership</strong></p>
        <button className="x-btn" onClick={() => setNote(true)}>Learn more</button>
        {note && <p className="ch-helper" role="status">The external link is not connected in this prototype.</p>}
      </section>

      <div className="x-actions">
        {p.loc && <button className="x-btn x-btn-primary" onClick={() => { s.setMode("Projects"); s.setProjFilter({ scope: "all", types: [], status: "all" }); s.setSelected(p.id); s.tab("explore"); }}><Icon name="map" size={18} /> View on map</button>}
        <button className="x-btn" aria-pressed={following} onClick={() => s.toggleFollow(p.id)}>{following ? "Following ✓" : "Follow project"}</button>
      </div>
    </Screen>
  );
}
