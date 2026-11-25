import { NCEI_BASE_URL, getJson, type LiveReading } from "./config";

type NceiRow = { DATE: string; PRCP?: string };

/** Total precipitation (inches) over the last `days` days for a NOAA GHCN-Daily station such as USC00195285. Missing days are not counted as zero. */
export async function fetchRainfallTotal(station: string, days = 30, signal?: AbortSignal): Promise<LiveReading & { reportedDays: number; windowDays: number; endDate: string }> {
  const end = new Date();
  const start = new Date(end.getTime() - (days + 5) * 86400000);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const url = `${NCEI_BASE_URL}?dataset=daily-summaries&stations=${station}&startDate=${iso(start)}&endDate=${iso(end)}&dataTypes=PRCP&format=json&units=standard`;
  const rows = (await getJson<NceiRow[]>(url, signal)).filter((r) => (r.PRCP ?? "").trim() !== "").sort((a, b) => a.DATE.localeCompare(b.DATE));
  if (!rows.length) throw new Error(`No precipitation reports for ${station}`);
  const endDate = rows.at(-1)!.DATE;
  const from = new Date(new Date(endDate + "T00:00:00Z").getTime() - (days - 1) * 86400000).toISOString().slice(0, 10);
  const window = rows.filter((r) => r.DATE >= from);
  return {
    stationId: station, value: Math.round(window.reduce((s, r) => s + parseFloat(r.PRCP!), 0) * 100) / 100, unit: "in", measuredAt: endDate,
    source: "NOAA / NWS", status: "live", reportedDays: window.length, windowDays: days, endDate,
  };
}
