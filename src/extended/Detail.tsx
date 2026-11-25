import { Header, Icon, Note, SampleBadge, Screen, StateChip, StatusBadge, useStore } from "./core";
import { EvidencePanel, evidenceFor } from "./Evidence";
import { PhotoPlaceholder } from "./flow";
import { kindMeta, layerInfo, spots, type Layer } from "./data";
import { periodFor } from "./period";
import { StationDetail } from "./Features";
import { projectById } from "./projectsData";

/** One detail pattern for monitoring sites, issues and projects:
 *  category, title, context, disclosure, summary, why it matters, type-specific details, related, primary action, map action. */
export function Detail({ id }: { id: string }) {
  const s = useStore();
  const spot = spots.find((x) => x.id === id);
  if (!spot) return null;
  const monitoring = spot.kind === "irwa" || spot.kind === "usgs";
  if (monitoring && spot.layers) return <StationDetail spot={spot} />;
  const issue = spot.kind === "obs";
  const layer = (spot.layers?.[0] ?? "river") as Layer;
  const relatedProject = issue ? projectById("ipswich-resiliency") : undefined;
  const mode = monitoring ? "Monitoring" : "Issues";
  const ev = monitoring ? evidenceFor(layer, periodFor("30d")) : null;
  const toMap = () => { s.setMode(mode); s.setSelected(spot.id); s.tab("explore"); };
  const org = spot.kind === "irwa" ? "IRWA" : spot.kind === "usgs" ? "USGS" : "";

  return (
    <Screen>
      <Header title={spot.name} eyebrow={kindMeta[spot.kind].label.toUpperCase()} onBack />
      <p className="x-muted">{spot.context}</p>
      <SampleBadge />

      <section className="x-block">
        <h2>Summary</h2>
        <p>{spot.description}</p>
        {monitoring && <p className="x-chip-line"><span className="x-chip">Source: {org}</span><StateChip kind="unavailable" /><StateChip kind="sample" /></p>}
        {issue && <p className="x-chip-line"><StateChip kind="community" />{spot.info?.status === "Received" && <StatusBadge status="Received" />}</p>}
      </section>

      <section className="x-card">
        <h2>Why it matters</h2>
        <p>{monitoring ? "Monitoring sites show conditions at one place over time, which helps compare what is happening across the watershed."
          : issue ? "Resident observations can point to places where more information may be useful. They are leads, not findings."
          : ""}</p>
        {monitoring && <p className="x-muted">One site does not describe the whole watershed.</p>}
      </section>

      {monitoring && (
        <section className="x-block">
          <h2>Site details</h2>
          <dl className="x-facts">
            <div><dt>Organization</dt><dd>{org} <span className="x-muted">The organization is the source. It is not a reliability rating.</span></dd></div>
            <div><dt>Location</dt><dd>{spot.context}</dd></div>
            <div><dt>What is measured</dt><dd>{spot.layers?.map((l) => layerInfo[l].label).join(", ") ?? "Not defined in current prototype"}</dd></div>
            <div><dt>Latest update</dt><dd>Unavailable</dd></div>
            <div><dt>Data state</dt><dd>Unavailable · Sample data (separate from the organization)</dd></div>
            <div><dt>Available measurements</dt><dd>None connected in this prototype</dd></div>
            <div><dt>Source</dt><dd>{spot.evidence[0]?.source ?? "Not connected"}</dd></div>
          </dl>
        </section>
      )}

      {issue && (
        <section className="x-block">
          <h2>What was observed</h2>
          <dl className="x-facts">
            <div><dt>Observed</dt><dd>{spot.info?.observed}</dd></div>
            <div><dt>Date</dt><dd>{spot.info?.date}</dd></div>
            <div><dt>Source type</dt><dd>{spot.info?.source}</dd></div>
            <div><dt>Location</dt><dd>{spot.context}</dd></div>
          </dl>
          <PhotoPlaceholder />
          <Note>A <strong>community observation</strong>, not an official finding. It has not been verified.</Note>
        </section>
      )}

      {ev && <EvidencePanel rows={ev.rows} gaps={[...ev.gaps, "Latest update for this site is unavailable."]} method="Site-level methods are not connected in this prototype." />}

      {relatedProject && (
        <section className="x-block">
          <h2>Related</h2>
          <button className="x-row x-row-card" onClick={() => s.push({ name: "project", id: relatedProject.id })}><span><strong>{relatedProject.name}</strong><span className="x-muted">Related project</span></span><Icon name="chevron" size={20} /></button>
        </section>
      )}

      <div className="x-actions">
        {monitoring && <button className="x-btn x-btn-primary" onClick={() => { s.setLayer(layer); s.push({ name: "tech", id: layer }); }}>View technical data</button>}
        {issue && <button className="x-btn x-btn-primary" onClick={() => s.push({ name: "missions" })}>See missions that need observations</button>}
        <button className="x-btn" onClick={toMap}><Icon name="map" size={18} /> {monitoring ? "View station on map" : "View observation on map"}</button>
      </div>
    </Screen>
  );
}
