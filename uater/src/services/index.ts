/**
 * Live data service layer (not wired into the UI by default).
 *
 * The app renders the REAL DATA SNAPSHOT in src/data/realSnapshot.ts, which scripts/fetch-real-data.mjs refreshes.
 * To go live, call these functions where src/data/conditions.ts builds its measurements and mark the result status "live".
 * Live API responses (LiveReading) and fallback snapshot data are separate types on purpose.
 */
export { fetchStreamflow, fetchGroundwaterDepth, fetchDailyStats } from "./usgs";
export { fetchRainfallTotal } from "./weather";
export type { LiveReading } from "./config";
