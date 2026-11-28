# Technical Details: content inventory and refinement report

Scope: River flow, Rainfall and Groundwater Technical Details, in single-series state and in comparison state (River flow + Rainfall / Groundwater / Water use / multiple).
Rule followed: no content, data, control or interaction was removed, shortened or replaced in this pass. Items that were already absent from a state before this pass are listed at the end.

## 1. The five groups, and where every existing element lives

**Group A. Context**
Back button (top-left) · river/watershed selector · "TECHNICAL DETAILS" label (River flow, Rainfall, Groundwater) · page title.

**Group B. Time controls**
"Viewing period" label · period selector (period name, chevron) · exact date range · observation frequency (for example "Daily observations") · compact sticky period bar that appears when the main selector scrolls away · period menu (including custom range).

**Group C. Visualization**
Chart subtitle (scale and unit statement) · "Compared with typical | Actual values" control · "Compare with" chips (Rainfall, Groundwater, Water use as relevant) · chart title (dynamic in comparison state) · plot: series lines or bars, Y-axis ticks, X-axis labels, direct series labels, Typical marker and dashed 100% line (Compared with typical), typical line label (Actual values), selected-date line, selected markers, yellow date pill · drag/touch guidance line.

**Group D. Selected-date results**
Selected date heading · value cards (one per active series, value plus unit or "of typical") · status pill (below / typical / above) in single-series state · "No observation" and "No rainfall recorded" notes where they apply.

**Group E. Interpretation and evidence**
Chart takeaway or period pattern (for example "30-day pattern") · cause-and-effect caveat · View data table · Download CSV · data table and its caption · "Includes the conditions currently shown in the chart" (comparison state) · Why it matters (and the one-well limitation on Groundwater) · River life card · "What can affect river flow?" and its caveat (River flow) · Water Journey link · Typical seasonal pattern graphic and its note · How groundwater depth is measured (Groundwater) · Open detailed comparison · How this comparison works · Evidence & methodology · Data source (heading, source pill with date, map button, station name, real-data status, retrieval line, illustrative-trend line, window/nearby-station notes where they apply) · Prototype state (testing only, `?dev`).

## 2. What this pass changed

**Visually refined (no content change)**
- Value cards: they share one row when they fit (three 96 px cards fit a 360 px phone) and wrap as a group when more series are active, with labels wrapping instead of truncating. Values and units are unchanged.
- Sticky period bar: it now has a near-solid backdrop that also covers the status-bar area, so titles and chart controls scrolling underneath no longer show through it. Behavior (appears when the main selector leaves view, opens the same menu) is unchanged.
- Earlier in this session, and still in place: shared 24 / 16 px rhythm on `.td`, divider sections instead of boxes for takeaway, why it matters and data source, one shared 56 px chart gutter in both modes so switching modes does not move the plot.

**Regrouped**
- Nothing was regrouped in this pass. The existing order already follows A to E.

**Moved**
- Nothing was moved in this pass.

**Interaction or scrolling issue corrected**
- Sticky period bar showing content through it (see above).
- Page content is not hidden by the bottom navigation: `.x-has-nav .x-page` already pads the bottom by the navigation height plus 32 px. No change needed.

## 3. Verification

Checked: type check and production build pass.
Not checked: any of the five target widths (360, 375, 390, 393, 430 px) in a running browser, the sticky bar over real scrolling content, or the wrapped value cards with four or more series. These need a browser pass.

## 4. Items that need your decision

1. **Stable chart title.** You asked to keep the main chart title stable. The app currently changes it with the active series ("River flow + Rainfall"), which an earlier request asked for. I did not change it. Options: keep the dynamic title, or keep "River flow over time" and rely on the chips, direct labels and value cards to name the added series.
2. **Content present only in single-series state.** When a comparison chip is on, the chart block is replaced by the comparison view, so these appear only in single-series state: the Groundwater typical-range band and its legend, the period-specific pattern titles and takeaways, the "Chart options" series toggles on the rainfall response and municipal use screens, and the ecological reference line. I did not alter this behavior. If every one of those must stay visible during comparison, that needs design and engineering work and your sign-off.
3. **Water use and Water quality.** Water use has no Technical Details screen of its own (it exists only as a comparison series and as the river flow and municipal use screen). Water quality has no connected data, so it has no chart.

## 5. Update: reorganization approved (values above chart)

Approved by request. Applied to every Technical Details chart screen and comparison state (Today untouched):

- **Moved:** selected-date values (date, value cards, status pill, notes) now sit above the plot, directly under the controls. They still update as you drag, because they read the same selected date as the chart.
- **Title:** stable per screen ("River flow over time", "Rainfall over time", "Groundwater depth over time"). Added series are no longer appended; they are identified by the chips, the direct line labels and the colored value cards.
- **Subtitles:** the unit and scale statement is preserved word for word, now behind a small info button beside the title (accessible name "About this chart: units and scale"). Screens with no chart title keep it inline.
- **Grouping:** viewing period, scale mode and condition chips are tighter (8 px between the period block and the chart controls, 12 px inside the chart block).
- **Chart height:** about 15 to 20 percent shorter (for example River flow plot 304 to 252 px, Groundwater 386 to 330 px). All axes, units, labels, series, markers and interactions are unchanged; separate scales in Actual values stay separate.
- **Sticky period bar:** appears only while the main selector is out of view and the chart is on screen, so it no longer sits over headings further down.
- **Bottom navigation:** content padding already reserves the navigation height plus 32 px.

Not verified in a browser at 360, 375, 390, 393 and 430 px. Heights were reduced by constants, so check axis labels and the Groundwater "Land surface" tag on short plots.

## 6. Consolidation of detailed comparison screens

- **Chart layout:** with two compatible conditions selected, a Separate charts | Combined chart control appears under Compare with. Separate is the default and the choice persists across mode, period and selected-date changes. Combined is offered only for river flow + rainfall, river flow + groundwater, river flow + water use, and rainfall + groundwater. Three or more conditions always use separate synchronized charts.
- **Compared with typical:** separate = one plot per condition on its own percent scale with its own Typical marker; combined = one shared percent axis.
- **Actual values:** separate = one plot per condition with its own unit; combined = shared axis when units match (river flow + water use) or two labelled axes otherwise, with the note that crossing lines do not mean equal values. Rainfall stays bars, groundwater depth stays inverted.
- **Moved from "How does the river respond to rainfall?":** the ecological reference flow (25 cfs) is now a Chart option on river flow charts (Actual values only, off by default; stated as contextual, not a measured series, not a universal threshold, not in the table or CSV). "Why the delay?" is now part of Rainfall's "Why it matters", with a statement that the chart trends are illustrative and show no measured delay.
- **Removed:** the "Open detailed comparison" link on River flow, Rainfall and Groundwater. The dedicated screens (rain response, groundwater and river flow, river flow and water use, Compare signals) are no longer linked from Technical Details; their code is still in the app and has not been deleted.
- **Export:** the comparison CSV now has a `data_status` column set to `illustrative_trend`, and the caption under the buttons says historical values are illustrative and only the latest value is a real snapshot.
- **Not done:** the dedicated screens' series show/hide toggles are not replicated beyond the Compare with chips; the river flow single-series screen's eco line is shown only in Actual values.
