import { Disclosure } from "./core";
import { aggregationFor, fmtDate, rangeText, type Period, REF } from "./period";
import { GW_LAST_OBS, RANGE_DEEP, RANGE_SHALLOW } from "./period";
import type { Layer } from "./data";
import { measurementFor, fmtDay, updatedText, sourceLine } from "../data/conditions";
import { REF_WATERSHED } from "./period";

export type EvidenceRow = [label: string, value: string];
const ND = "Not defined in current prototype";

/** One evidence structure for every analytical page. Unknowns are stated, never filled in. */
export function EvidencePanel({ rows, gaps, method, open, k }: { rows: EvidenceRow[]; gaps: string[]; method?: string; open?: boolean; k?: number }) {
  return (
    <Disclosure key={k} summary="Evidence & methodology" open={open}>
      {method && <p>{method}</p>}
      <dl className="x-facts">
        {rows.map(([l, v]) => (<div key={l}><dt>{l}</dt><dd>{v}</dd></div>))}
      </dl>
      {gaps.length > 0 && <><h3 className="x-subhead">Data gaps</h3>
      <ul className="x-bullets">{gaps.map((g) => <li key={g}>{g}</li>)}</ul></>}
      <p className="x-muted">Source links are not connected in this prototype.</p>
    </Disclosure>
  );
}

export function evidenceFor(layer: Layer, p: Period, opts: { method?: string; unavailable?: boolean; groundHasGap?: boolean } = {}): { rows: EvidenceRow[]; gaps: string[] } {
  const agg = { single: "Latest observation", daily: "Daily values", weekly: "Weekly averages", monthly: "Monthly averages" }[aggregationFor(p)];
  const period: EvidenceRow[] = [["Selected analysis period", `${rangeText(p)} (not the historical baseline)`], ["Aggregation", agg]];
  const sample = "This prototype uses sample values.";
  const real = layer === "quality" ? null : measurementFor(REF_WATERSHED, layer);
  if (layer === "ground" && real)
    return {
      rows: [
        ["Calculation", real.method],
        ["Historical record", `USGS period of record for ${real.station.place}`],
        ["Limitations", "One monitoring well represents one location, not groundwater everywhere in the watershed"],
        ["Missing-data behavior", "Days without an observation are gaps and “—”, never zero"],
        ["Downloadable data", "CSV from Groundwater over time, for the selected period"],
      ],
      gaps: [
        ...(opts.unavailable ? ["No current groundwater reading is available for this location."] : []),
        ...(opts.groundHasGap ? ["No observations were available during part of the selected period."] : []),
      ],
    };
  if (layer === "quality")
    return {
      rows: [
        ["Source", "None connected"],
        ["Monitoring location", ND],
        ["Measurement type", "Parameter-specific (temperature, dissolved oxygen, conductivity, turbidity, pH). Not defined which are measured"],
        ["Unit", "Depends on the parameter"],
        ["Last update", "Unavailable"],
        ["Data type", "None. No reading is connected"],
        ...period,
        ["Historical baseline", ND],
        ["Limitations", "Water quality varies by location and by what is measured. One reading never describes the whole watershed"],
        ["Missing-data behavior", "Missing readings are shown as unavailable, never as zero or as good quality"],
        ["Downloadable data", "None available"],
      ],
      gaps: ["No water-quality source is connected for this watershed.", "No readings are shown, so no condition is stated."],
    };
  const name = layer === "river" ? "river flow" : "rainfall";
  const r = real!;
  return {
    rows: [
      ["Measurement type", name === "rainfall" ? "Rainfall total over the last 30 days (daily precipitation, NOAA GHCN-Daily)" : "Streamflow (discharge) at a stream gage"],
      ["Calculation", r.method],
      ["Limitations", layer === "river" ? "Provisional data can be revised. A gage describes one location" : "A rainfall station describes one location, and the latest daily report can lag by several days"],
      ["Missing-data behavior", "Missing values are gaps, never zero"],
      ["Downloadable data", "CSV on the analysis screens, for the selected period"],
    ],
    gaps: [`Source line: ${sourceLine(r)}.`],
  };
}
