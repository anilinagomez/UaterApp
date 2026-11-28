# Real data in the Uater prototype

Status of every number: **REAL DATA SNAPSHOT**. Values were copied from USGS and NOAA at a recorded time by `scripts/fetch-real-data.mjs` into `src/data/realSnapshot.ts`. The app does not call an API, so nothing is labelled Live.

Run `node scripts/fetch-real-data.mjs` to refresh the snapshot.

## Status labels (use only these)
- **Live**: the app is calling a data service right now. Not used yet.
- **Real data snapshot**: copied from a real source at a recorded time.
- **Illustrative**: placeholders, trend shapes between real points, places, events, missions.

## Sources
| Watershed | Condition | Station | Source | Raw unit |
|---|---|---|---|---|
| Ipswich | River flow | USGS 01101500 Ipswich River at South Middleton (second gauge: USGS 01102000 Ipswich River near Ipswich, Explore only) | USGS streamflow (00060) | ft³/s |
| Ipswich | Groundwater | MA-XMW 78, Wilmington (USGS 423401071093801) | USGS depth to water (72019) | ft below land surface |
| Ipswich | Rainfall | Middleton, MA (NOAA GHCN-Daily USC00194744, NWS Cooperative Observer) | NOAA NCEI daily summaries (PRCP) | inches, last 30 days |
| Parker | River flow | USGS 01101000 Parker River at Byfield | USGS | ft³/s |
| Parker | Groundwater | MA-NIW 27, Newbury (USGS 424520070562401) | USGS | ft below land surface |
| Parker | Rainfall | Newburyport, MA (NOAA GHCN-Daily USC00195285). Labelled Nearby rainfall station | NOAA NCEI | inches, last 30 days |

A river gauge is never presented as a rainfall measurement.

## Derived Uater percentage (not a source field)
- **River flow** = current streamflow / median streamflow for the same calendar date over the gauge's period of record x 100.
- **Rainfall** = last-30-day total / average total for the same 30-day window, 1991-2020 x 100. Missing days are not counted as zero; the days reported are shown.
- **Groundwater**: depth below land surface grows as groundwater falls, so the index runs from the deepest level on record for the date (0%) to the typical (median) level (100%). It is not computed backwards: a deeper level gives a lower percentage.
- Bands: below 95% = Below typical, 95-125% = Typical, above 125% = Above typical.

## Where it appears
One model in `src/data/conditions.ts` (`measurementFor(watershed, condition)`) feeds Today, Explore station sheets, Technical Details (`RealData.tsx` panel), What changed, and the evidence panels. Switching river switches stations, values, markers and metadata. Today's chip shows the status, source, station and date.

## What is still illustrative
- Trend chart shapes in Technical Details (anchored to the real current and typical values; labelled Illustrative).
- Water-quality sites, municipal water use, community observations, missions, events, projects, places.
- Water Journey does not display measurements.

## Missing data
`NoReading` shows "No current reading available" with the last available reading and never shows zero or implies normal.

## Wording
Relationships use careful language ("may mean", "moving in the same direction"), never "caused".
