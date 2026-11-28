/** Public data endpoints. None of these need an API key. Override in .env if you proxy them. */
export const USGS_BASE_URL = (import.meta.env.VITE_USGS_BASE_URL as string | undefined) ?? "https://waterservices.usgs.gov/nwis";
export const NCEI_BASE_URL = (import.meta.env.VITE_NCEI_BASE_URL as string | undefined) ?? "https://www.ncei.noaa.gov/access/services/data/v1";

/** A reading returned by a real API call. Fallback prototype data lives in src/data and is never mixed into this type. */
export type LiveReading = {
  stationId: string;
  value: number;
  unit: string;
  measuredAt: string;
  source: "USGS" | "NOAA / NWS";
  status: "live";
  provisional?: boolean;
};

export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Request failed (${res.status}): ${url}`);
  return (await res.json()) as T;
}
