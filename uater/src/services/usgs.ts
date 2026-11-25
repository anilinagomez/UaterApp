import { USGS_BASE_URL, getJson, type LiveReading } from "./config";

type IvResponse = {
  value: { timeSeries: { values: { value: { value: string; dateTime: string; qualifiers?: string[] }[] }[] }[] };
};

async function latest(site: string, parameterCd: string, unit: string, signal?: AbortSignal): Promise<LiveReading> {
  const url = `${USGS_BASE_URL}/iv/?format=json&sites=${site}&parameterCd=${parameterCd}&siteStatus=all`;
  const data = await getJson<IvResponse>(url, signal);
  const last = data.value.timeSeries[0]?.values[0]?.value.at(-1);
  if (!last) throw new Error(`No current reading for USGS ${site}`);
  return { stationId: site, value: parseFloat(last.value), unit, measuredAt: last.dateTime, source: "USGS", status: "live", provisional: (last.qualifiers ?? []).includes("P") };
}

/** Latest streamflow (discharge, parameter 00060) in ft³/s. */
export const fetchStreamflow = (site: string, signal?: AbortSignal) => latest(site, "00060", "ft³/s", signal);
/** Latest depth to water (parameter 72019) in feet below land surface. */
export const fetchGroundwaterDepth = (site: string, signal?: AbortSignal) => latest(site, "72019", "ft below land surface", signal);

/** Daily statistics for the calendar date of `onDate` (median, record max/min, 25th and 75th percentile). */
export async function fetchDailyStats(site: string, parameterCd: "00060" | "72019", onDate: Date, signal?: AbortSignal) {
  const res = await fetch(`${USGS_BASE_URL}/stat/?format=rdb&sites=${site}&statReportType=daily&statTypeCd=all&parameterCd=${parameterCd}`, { signal });
  if (!res.ok) throw new Error(`USGS statistics request failed (${res.status})`);
  const rows = (await res.text()).split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split("\t"));
  const head = rows[0];
  const col = (r: string[], n: string) => parseFloat(r[head.indexOf(n)]);
  const row = rows.slice(2).find((r) => +r[head.indexOf("month_nu")] === onDate.getMonth() + 1 && +r[head.indexOf("day_nu")] === onDate.getDate());
  if (!row) throw new Error(`No statistics for USGS ${site}`);
  return { median: col(row, "p50_va"), p25: col(row, "p25_va"), p75: col(row, "p75_va"), recordMax: col(row, "max_va"), recordMin: col(row, "min_va") };
}
