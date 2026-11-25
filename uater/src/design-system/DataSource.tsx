import "./data-source.css";

/** Source Metadata Pill. One component for every attribution: USGS, NWS and any future source.
 *  Always one line: `SOURCE STATION · DATE`. Hugs its content and never wraps or splits the date. */
export function DataSourceCompact({ source, stationId, date, className = "" }: { source: string; stationId: string; date: string; className?: string }) {
  return (
    <p className={`ds-source ${className}`} aria-label={`Source ${source}, station ${stationId}, ${date}`}>
      <span>{source} {stationId}</span><span aria-hidden="true">·</span><span>{date}</span>
    </p>
  );
}
