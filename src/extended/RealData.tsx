import { Disclosure, Icon, useStore } from "./core";
import { DataSourceCompact } from "../design-system/DataSource";
import { bandOf, dataStatusLabel, fmtDay, fmtShortDate, fmtValue, measureName, retrievedText, sourceShort, updatedText, type DataStatus, type Measurement } from "../data/conditions";
import "./realData.css";

/** One status label for every real-data view. Terms are fixed: Live, Real data snapshot, Illustrative. */
export function DataStatusLabel({ status, extra }: { status: DataStatus; extra?: string }) {
  return <span className={`rd-status rd-${status}`}><Icon name={status === "illustrative" ? "info" : "check"} size={16} />{dataStatusLabel[status]}{extra ? ` · ${extra}` : ""}</span>;
}

/** Missing readings are stated, never shown as zero and never read as normal. */
export function NoReading({ last }: { last?: string }) {
  return (
    <div className="rd-none" role="status">
      <p><strong>No current reading available</strong></p>
      {last && <p className="x-muted">Last available reading: {last}</p>}
      <p className="x-muted">A missing reading does not mean conditions are normal.</p>
    </div>
  );
}

export const TYPICAL_HELP = "Typical compares the current measurement with historical conditions for a similar time of year.";

const measuredLabel = (m: Measurement) => m.condition === "rain" ? "Rainfall, last 30 days" : m.condition === "river" ? "Current river flow" : "Current groundwater level";

/** Technical Details block. Order: current measurement, comparison, station, source, updated, about the comparison. */
export function RealDataPanel({ m }: { m: Measurement }) {
  const pct = m.percentOfTypical;
  const band = bandOf(pct);
  const hasReading = Number.isFinite(m.current);
  return (
    <section className="rd-panel" aria-label={`${measureName[m.condition]} measurement`}>
      <p className="rd-top">
        <DataStatusLabel status={m.status} />
        {m.provisional && <span className="rd-prov">Provisional data</span>}
      </p>

      {hasReading ? (
        <>
          <div className="rd-block">
            <p className="rd-label">Measured · {measuredLabel(m)}</p>
            <p className="rd-big">{fmtValue(m)}</p>
            <p className="x-muted">Typical for {m.condition === "rain" ? "this 30-day period" : "this date"}: <strong>{fmtValue(m, m.typical)}</strong></p>
          </div>
          <div className="rd-block">
            <p className="rd-label">Uater comparison</p>
            <p className="rd-compare"><strong>{pct}% of typical</strong><span className={`x-chip ${band === "Below typical" ? "x-chip-warn" : "x-chip-ok"}`}>{band}</span></p>
            {m.condition === "ground" && <p className="x-muted">Depth is measured below the ground, so a larger number means lower groundwater.</p>}
          </div>
        </>
      ) : <NoReading />}

      <dl className="x-facts rd-facts">
        <div><dt>Station</dt><dd>{m.station.name}<br /><span className="x-muted">{m.station.id} · {m.station.place}</span>{m.station.nearby && <><br /><span className="x-chip x-chip-quiet">Nearby rainfall station</span></>}</dd></div>
        <div><dt>Source</dt><dd>{m.source}</dd></div>
        <div><dt>Updated</dt><dd>{updatedText(m)}<br /><span className="x-muted">Snapshot retrieved {retrievedText(m)}</span></dd></div>
      </dl>

      <Disclosure summary="About this comparison">
        <p>{m.method}</p>
        <p className="x-muted">Typical: {m.typicalNote}</p>
        {m.window && <p className="x-muted">{m.window.reported} of {m.window.days} days reported in this window. Missing days are not counted as zero.</p>}
        {m.station.nearby && <p className="x-muted">This station is near, not inside, the watershed, so it does not describe rainfall everywhere in it.</p>}
        <p className="x-muted">This is a snapshot, not a live feed.</p>
      </Disclosure>
      <Disclosure summary="What does typical mean?">
        <p>{TYPICAL_HELP}</p>
        <p className="x-muted">{m.typicalNote}</p>
      </Disclosure>
    </section>
  );
}

const measuredCaption = (m: Measurement) => (m.condition === "rain" ? "Rainfall, last 30 days" : m.condition === "river" ? "Current river flow" : "Current groundwater level");

/** Compact data header for Technical Details: large measurement first, context second, metadata quiet. Each fact appears once. */
export function MeasureHeader({ m, pct }: { m: Measurement; pct?: number }) {
  const value = pct ?? m.percentOfTypical;
  const band = bandOf(value);
  const hasReading = Number.isFinite(m.current);
  return (
    <header className="td-head" aria-label={`${measureName[m.condition]} measurement`}>
      {hasReading ? (
        <>
          <p className="td-label">{measuredCaption(m)}</p>
          <p className="td-big" style={{ color: m.condition === "ground" ? "var(--ground)" : m.condition === "rain" ? "var(--rain)" : "var(--river)" }}>{fmtValue(m)}</p>
          <p className="td-pct"><strong>{value}% of typical</strong><span className={`x-chip ${band === "Below typical" ? "x-chip-warn" : "x-chip-ok"}`}>{band}</span></p>
          <DataSourceCompact source={sourceShort(m)} stationId={m.station.code} date={fmtShortDate(m.measuredAt)} />
          <p className="td-meta">{m.station.name}{m.station.nearby ? " · Nearby rainfall station" : ""}</p>
          <p className="td-meta">Typical for {m.condition === "rain" ? "this 30-day period" : "this date"}: <strong>{fmtValue(m, m.typical)}</strong></p>
          <p className="td-meta"><DataStatusLabel status={m.status} />{m.provisional ? " · Provisional data" : ""}</p>
        </>
      ) : <NoReading />}
    </header>
  );
}

/** Supporting metadata that sits below a chart: source pill, station, data status. Exact values live in the selected summary, never here. */
export function SourceMeta({ m }: { m: Measurement }) {
  if (!Number.isFinite(m.current)) return <NoReading />;
  return (
    <div className="td-src">
      <DataSourceCompact source={sourceShort(m)} stationId={m.station.code} date={fmtShortDate(m.measuredAt)} />
      <p className="td-meta">{m.station.name}{m.station.nearby ? " · Nearby rainfall station" : ""}</p>
      <p className="td-meta"><DataStatusLabel status={m.status} />{m.provisional ? " · Provisional" : ""}</p>
    </div>
  );
}

/** Data source: provenance, status and the illustrative-trend limitation, grouped once at the end of the screen. */
export function DataSourceSection({ m, trend = true }: { m: Measurement; trend?: boolean }) {
  const s = useStore();
  if (!Number.isFinite(m.current)) return <NoReading />;
  // Contextual action: show this specific station on the Explore map, selected and framed.
  const showOnMap = () => {
    s.setMode("Monitoring");
    s.setFocusMon(false);
    s.setView({ lat: m.station.lat, lon: m.station.lon, z: 13 });
    s.setSelected(`st-${m.station.code}`);
    s.push({ name: "explore" });
  };
  return (
    <section className="td-source" aria-label="Data source">
      <h2>Data source</h2>
      <div className="td-source-row">
        <DataSourceCompact source={sourceShort(m)} stationId={m.station.code} date={fmtShortDate(m.measuredAt)} />
        <button className="ctx-src-map" aria-label="View data source on map" onClick={showOnMap}><Icon name="map" size={18} /></button>
      </div>
      <p className="td-meta">{m.station.name}{m.station.nearby ? " · Nearby rainfall station" : ""}</p>
      <p className="td-meta"><DataStatusLabel status={m.status} />{m.provisional ? " · Provisional" : ""}</p>
      <p className="td-meta td-limit"><Icon name="info" size={14} /><span>Snapshot retrieved {retrievedText(m)}. Not a live feed.</span></p>
      {trend && <p className="td-meta td-limit"><span>Only the {fmtShortDate(m.measuredAt)} value is a real snapshot; the historical trend shown in this prototype is illustrative.</span></p>}
      {(m.window || m.station.nearby) && <p className="td-meta td-limit"><span>{m.window ? `${m.window.reported} of ${m.window.days} days reported in this window. Missing days are not counted as zero.` : ""}{m.station.nearby ? " This station is near, not inside, the watershed, so it does not describe rainfall everywhere in it." : ""}</span></p>}
    </section>
  );
}

/** One collapsed section for the methodology and the meaning of "typical". Replaces two separate expanded blocks. */
export function ComparisonHelp({ m, scale }: { m: Measurement; scale?: string }) {
  const what = m.condition === "rain" ? "rainfall" : m.condition === "river" ? "river flow" : "groundwater";
  return (
    <Disclosure summary="How this comparison works">
      {scale && <p>{scale}</p>}
      <p>100% represents the typical {what} condition for this time of year. Values are compared with the historical record for this {m.condition === "river" ? "gauge" : m.condition === "rain" ? "station" : "monitoring well"}.</p>
      <p>{m.typicalNote}</p>
    </Disclosure>
  );
}
