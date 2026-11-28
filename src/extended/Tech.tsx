import "./techDetails.css";
import { useState } from "react";
import { Disclosure, Header, Icon, MapLink, Note, Rail, Screen, StateChip, useStore } from "./core";
import { DemandPreview } from "./Demand";
import { RainRiverTech } from "./OverTime";
import { ChartShell, ViewingPeriod } from "../design-system/charts";
import { RainPreview, rainAggLabel } from "./RainResponse";
import { layerInfo, tech, waterQualityParams, type Layer } from "./data";
import { GroundwaterTech } from "./Groundwater";
import { ReferenceBand } from "./Features";
import { EvidencePanel, evidenceFor } from "./Evidence";
import { PeriodMenu, PeriodSelector, StickyPeriod } from "./PeriodControl";
import { REF, gwPoints, aggregationFor, rainFlowPoints, aggregationLabel, buildPoints, fmtDate, meanOf, periodContext, periodFor, periodLabel, rangeText, trendOf } from "./period";

export function Tech() {
  const s = useStore();
  const layer = (s.route.id as Layer) || s.layer;
  return layer === "quality" ? <QualityTech /> : layer === "ground" ? <GroundwaterTech /> : <RainRiverTech kind={layer === "rain" ? "rain" : "flow"} />;
}

function QualityTech() {
  const s = useStore();
  const [menu, setMenu] = useState(false);
  const [param, setParam] = useState("temp");
  const p = s.period;
  const cur = waterQualityParams.find((x) => x.id === param)!;
  const ev = evidenceFor("quality", p);
  return (
    <Screen>
      <StickyPeriod period={p} onOpen={() => setMenu(true)} target="period-main" />
      <Header title="Water quality" eyebrow="Technical details" onBack />
      <p className="x-lead">Water quality describes what is in the river and how it is changing. It varies by location and by what is being measured.</p>
      <p className="x-chip-line">
        <StateChip kind="unavailable" />
      </p>
      <PeriodSelector id="period-main" period={p} onOpen={() => setMenu(true)} />
      <Note>No water-quality source is connected in this prototype, so <strong>no reading or condition is shown</strong>. Unknown is not the same as good quality, and no single reading describes the whole watershed.</Note>

      <section className="x-block">
        <h2>Parameter</h2>
        <Rail kind="tabs" label="Water-quality parameter" items={waterQualityParams.map((x) => ({ id: x.id, label: x.label }))} value={param} onChange={setParam} />
        <dl className="x-facts" aria-live="polite">
          <div><dt>Parameter</dt><dd>{cur.label}</dd></div>
          <div><dt>Unit</dt><dd>{cur.unit}</dd></div>
          <div><dt>Latest observation</dt><dd>No current connected reading <StateChip kind="unavailable" /></dd></div>
          <div><dt>Monitoring location</dt><dd>Not connected. Example sites are on the map</dd></div>
          <div><dt>Source</dt><dd>None connected</dd></div>
          <div><dt>Observation time</dt><dd>Unavailable</dd></div>
          <div><dt>Typical context</dt><dd>Not defined in current prototype</dd></div>
          <div><dt>Selected period</dt><dd>{periodContext(p)}. No chart: no data is connected for this parameter.</dd></div>
        </dl>
      </section>

      <ChartShell title={`${cur.label} over time`} titleAs="h2" state="nodata" period={<ViewingPeriod label={periodLabel(p)} range={rangeText(p)} />}
        emptyTitle="No data available" emptyBody={<p>No water-quality source is connected, so there is nothing to plot for {cur.label.toLowerCase()}. Missing readings are never shown as zero.</p>} />

      <section className="x-block">
        <h2>Interpretation</h2>
        <p>{cur.why} Without a connected reading, this page makes no statement about conditions.</p>
        <p className="x-muted">Each parameter is shown on its own. Different parameters use different units and are not combined on one chart.</p>
      </section>

      <div className="td-acc">
      <Disclosure summary="Prototype: how reference bands will look">
        <p className="x-muted">Layout preview only. This is not a reading or a conclusion.</p>
        <ReferenceBand parameter="Dissolved oxygen" value={7.2} unit="mg/L" band={[6, 9]} bandType="Ecological reference" status="Layout example only" min={0} max={12} evidence={<p className="x-muted">Each band names what it means: regulatory limit, public-health guideline, ecological reference, typical range or organization target. A band is never labeled simply “safe”.</p>} />
      </Disclosure>

      <EvidencePanel rows={ev.rows} gaps={ev.gaps} method="Water-quality parameters are measured in the field or in a lab and compared with official criteria. No method is connected in this prototype." />
      </div>

      <div className="td-end"><MapLink onClick={() => { s.setLayer("quality"); s.setMode("Conditions"); s.push({ name: "explore" }); }} /></div>
      {menu && <PeriodMenu period={p} onSelect={s.setPeriod} onClose={() => setMenu(false)} />}
    </Screen>
  );
}
