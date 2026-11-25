import { useState } from "react";
import { Disclosure, EmptyState, Header, Icon, Note, SampleBadge, Screen, StateChip, useStore } from "./core";
import { FlowResult, PhotoPlaceholder, ProtoStates, useFlowSubmit } from "./flow";
import { spots } from "./data";

export function ContributeHub() {
  const s = useStore();
  const savedCount = s.observations.filter((o) => o.status === "Saved on device").length;
  const options: { icon: string; title: string; copy: string; to: string; tag?: string }[] = [
    { icon: "list", title: "Community Missions", copy: "Help collect information the watershed needs. Start with a 5-minute observation.", to: "missions" },
    { icon: "camera", title: "Repeat Photo", copy: "Photograph the same view over time to help document visible change.", to: "repeat" },
    { icon: "alert", title: "Report a river concern", copy: "Tell us about something you noticed. This is not an emergency line.", to: "concern" },
    { icon: "leaf", title: "RiverWatch monitoring", copy: "For trained participants using the RiverWatch monitoring process.", to: "riverwatch", tag: "Training required" },
  ];
  return (
    <Screen>
      <Header title="Contribute" eyebrow="HOW CAN I HELP?" />
      <p className="x-lead">Community contributions are not official monitoring data.</p>
      <SampleBadge />
      {savedCount > 0 && (
        <button className="x-row x-row-card" onClick={() => s.tab("myriver")}><span><strong>Saved on device</strong><span className="x-muted">{savedCount} {savedCount === 1 ? "contribution" : "contributions"} waiting to submit</span></span><Icon name="chevron" size={20} /></button>
      )}
      <ul className="x-cards">
        {options.map((o) => (
          <li key={o.to} className="x-card">
            <p className="x-eyebrow x-cat"><Icon name={o.icon} size={18} /> {o.tag ?? "Open to everyone"}</p>
            <h2>{o.title}</h2>
            <p>{o.copy}</p>
            <button className={`x-btn ${o.to === "missions" ? "x-btn-primary" : ""}`} onClick={() => s.push({ name: o.to })}>Open <span aria-hidden="true">→</span></button>
          </li>
        ))}
      </ul>
    </Screen>
  );
}

/* ---------- Repeat Photo ---------- */
const repeatSites = [
  { id: "rp-bridge", name: "Riverbend bridge view", where: "Position approximate", last: "Sample date · last photo", variant: "before" as const },
  { id: "rp-bank", name: "Topsfield riverbank view", where: "Position approximate", last: "Sample date · last photo", variant: "river" as const },
];

export function Repeat() {
  const s = useStore();
  const [step, setStep] = useState(0);
  const [site, setSite] = useState(repeatSites[0]);
  const [overlay, setOverlay] = useState(true);
  const [taken, setTaken] = useState(false);
  const [diff, setDiff] = useState("");
  const [err, setErr] = useState("");
  const [slider, setSlider] = useState(50);
  const f = useFlowSubmit((status) => ({
    id: `obs-${Date.now()}`, placeId: site.id, placeName: site.name, when: "Just now (prototype)", level: "", flags: [], notes: "", photo: true, status,
    kind: "repeat", mission: "Repeat Photo", extra: [["Type", "Repeat photo"], ["Noticeably different", diff || "Not answered"], ["Reference photo", site.last]],
  }), "Ready for review");
  const result = FlowResult({ f, doneTitle: "Comparison received", doneCopy: "Thank you. Your photo can help document visible change over time.", kindLabel: "Community contribution · Repeat Photo",
    actions: (<><button className="x-btn x-btn-primary" onClick={() => s.push({ name: "obs", id: f.done!.id })}>View my contribution</button><button className="x-btn" onClick={() => s.tab("contribute")}>Back to Contribute</button><button className="x-btn" onClick={() => s.push({ name: "impact" })}>See Your Impact</button></>) });
  if (result) return result;
  if (s.river !== "Ipswich")
    return (<Screen><Header title="Repeat a river photo" onBack /><EmptyState title="No repeat-photo locations are available for this river in the prototype." /></Screen>);

  return (
    <Screen nav={false}>
      <Header title="Repeat a river photo" eyebrow={`STEP ${step + 1} OF 4`} onBack />
      <SampleBadge />
      {step === 0 && (
        <section className="x-block">
          <p className="x-lead">Photograph the same view over time to help document visible change.</p>
          <ul className="x-list">
            {repeatSites.map((r) => (
              <li key={r.id}><button className="x-row x-row-card" onClick={() => { setSite(r); setStep(1); }}>
                <span className="x-thumb"><PhotoPlaceholder variant={r.variant} label={`Reference photo, ${r.name}`} /></span>
                <span><strong>{r.name}</strong><span className="x-muted">{r.where}</span><span className="x-muted">{r.last}</span></span><Icon name="chevron" size={20} />
              </button></li>
            ))}
          </ul>
        </section>
      )}
      {step === 1 && (
        <section className="x-block">
          <h2>Previous reference photo</h2>
          <figure className="x-compare" style={{ gridTemplateColumns: "1fr" }}><PhotoPlaceholder variant={site.variant} label="Previous reference photo" /><figcaption>{site.name} · {site.last}</figcaption></figure>
          <p>Stand where the previous photo was taken, from a safe location. Do not enter the river or climb banks.</p>
          <button className="x-btn x-btn-primary" onClick={() => setStep(2)}>Align the camera</button>
        </section>
      )}
      {step === 2 && (
        <section className="x-block">
          <h2>Align the camera</h2>
          <div className="x-align" aria-label="Camera placeholder with the previous photo as an optional overlay">
            <PhotoPlaceholder variant="after" label="Camera view placeholder" />
            {overlay && <div className="x-align-overlay" aria-hidden="true"><PhotoPlaceholder variant={site.variant} /></div>}
          </div>
          <label className="x-check"><input type="checkbox" checked={overlay} onChange={(e) => setOverlay(e.target.checked)} /> Show alignment overlay</label>
          <p>Match the riverbank and horizon as closely as you safely can. Perfect alignment is not required.</p>
          <button className="x-btn x-btn-primary" onClick={() => { setTaken(true); setStep(3); }}>Take photo</button>
        </section>
      )}
      {step === 3 && taken && (
        <section className="x-block">
          <h2>Previous and today</h2>
          <div className="x-slider-compare" aria-label="Comparison of previous and today photos">
            <PhotoPlaceholder variant="after" label="Today" />
            <div className="x-slider-prev" style={{ clipPath: `inset(0 ${100 - slider}% 0 0)` }}><PhotoPlaceholder variant={site.variant} label="Previous" /></div>
            <span className="x-slider-line" style={{ left: `${slider}%` }} aria-hidden="true" />
          </div>
          <label className="x-field">Compare: previous (left) and today (right)<input type="range" min={0} max={100} value={slider} onChange={(e) => setSlider(Number(e.target.value))} /></label>
          <div className="x-compare"><figure><PhotoPlaceholder variant={site.variant} label="Previous" /><figcaption>Previous</figcaption></figure><figure><PhotoPlaceholder variant="after" label="Today" /><figcaption>Today</figcaption></figure></div>
          <fieldset className="x-fieldset"><legend>Does the scene look noticeably different?</legend>
            {["Yes", "No", "Not sure"].map((o) => (<label key={o} className="x-check"><input type="radio" name="diff" checked={diff === o} onChange={() => { setDiff(o); setErr(""); }} /> {o}</label>))}
          </fieldset>
          {err && <Note tone="error">{err}</Note>}
          <Note>Community photos are not official monitoring data, and are not automatically verified.</Note>
          <div className="x-actions">
            <button className="x-btn x-btn-primary" onClick={() => (diff ? f.submit() : setErr("Choose Yes, No or Not sure to continue."))}>{s.net === "offline" ? "Save on device" : "Submit comparison"}</button>
            <button className="x-btn" onClick={f.saveLater}>Save and submit later</button>
          </div>
        </section>
      )}
      <ProtoStates camera={false} />
      {step > 0 && <div className="x-actions"><button className="x-btn" onClick={() => setStep(step - 1)}>Previous step</button></div>}
    </Screen>
  );
}

/* ---------- Report a concern ---------- */
const concerns = ["Erosion", "Debris / trash", "Unusual water appearance", "Possible pollution", "Blocked access", "Habitat concern", "Other"];

export function Concern() {
  const s = useStore();
  const [step, setStep] = useState(0);
  const [cat, setCat] = useState("");
  const [mode, setMode] = useState<"" | "gps" | "manual" | "map">("");
  const [place, setPlace] = useState("");
  const [photo, setPhoto] = useState(false);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const sites = spots.filter((p) => p.kind === "obs" || p.kind === "need").filter(() => s.river === "Ipswich");
  const placeName = mode === "gps" ? "Current location (illustrative)" : mode === "manual" ? place || "Manual location" : sites.find((x) => x.id === place)?.name ?? "";
  const f = useFlowSubmit((status) => ({
    id: `obs-${Date.now()}`, placeId: place, placeName: placeName || "Reported location", when: "Just now (prototype)", level: "", flags: [], notes: text, photo, status,
    kind: "concern", mission: "River concern", extra: [["Type", "River concern"], ["Concern", cat], ["What was noticed", text || "No description"]],
  }), "Received");
  const result = FlowResult({ f, doneTitle: "Report received", doneCopy: "Thank you. Your report was received. This does not confirm an issue.", kindLabel: "Community report · not a confirmed issue",
    actions: (<><button className="x-btn x-btn-primary" onClick={() => s.push({ name: "obs", id: f.done!.id })}>View my report</button><button className="x-btn" onClick={() => s.tab("contribute")}>Back to Contribute</button></>) });
  if (result) return result;
  const names = ["Choose concern", "Location", "Photo", "Description", "Review"];
  const next = () => {
    setErr("");
    if (step === 0 && !cat) return setErr("Choose the kind of concern.");
    if (step === 1 && !mode) return setErr("Choose how to set the location.");
    if (step === 1 && mode === "manual" && !place.trim()) return setErr("Describe the place, for example a street or landmark near the river.");
    if (step === 1 && mode === "map" && !place) return setErr("Choose a location from the list.");
    setStep(step + 1);
  };
  return (
    <Screen nav={false}>
      <Header title="Report a river concern" eyebrow={`${step + 1} OF 5 · ${names[step].toUpperCase()}`} onBack />
      <ol className="x-progress" aria-label="Progress">{names.map((n, i) => (<li key={n} className={i < step ? "done" : i === step ? "now" : ""}><span className="x-sr">{n}</span></li>))}</ol>
      <Note tone="warn">For immediate danger or emergencies, contact the appropriate local authority.</Note>
      {step === 0 && (
        <div role="radiogroup" aria-label="Concern type" className="x-options">
          {concerns.map((c) => (<button key={c} role="radio" aria-checked={cat === c} className={`x-option ${cat === c ? "on" : ""}`} onClick={() => { setCat(c); setErr(""); }}><span className="x-radio" aria-hidden="true" /><strong>{c}</strong></button>))}
        </div>
      )}
      {step === 1 && (
        <section className="x-block"><h2>Where did you notice it?</h2>
          <div role="radiogroup" aria-label="Location method" className="x-options">
            {([["gps", "Use current location"], ["map", "Choose on map"], ["manual", "Enter place manually"]] as const).map(([k, l]) => (
              <button key={k} role="radio" aria-checked={mode === k} className={`x-option ${mode === k ? "on" : ""}`} onClick={() => { setMode(k); setPlace(""); setErr(""); }}><span className="x-radio" aria-hidden="true" /><strong>{l}</strong></button>))}
          </div>
          {mode === "map" && (sites.length ? (<div role="radiogroup" aria-label="Locations" className="x-options">{sites.map((x) => (<button key={x.id} role="radio" aria-checked={place === x.id} className={`x-option ${place === x.id ? "on" : ""}`} onClick={() => setPlace(x.id)}><span className="x-radio" aria-hidden="true" /><span><strong>{x.name}</strong><span className="x-muted">{x.context}</span></span></button>))}</div>) : <EmptyState title="No map locations are available for this river in the prototype. Enter a place manually." />)}
          {mode === "manual" && <label className="x-field">Place<input value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Street or landmark near the river" /></label>}
          <p className="x-muted">Location is used only to place this report in the watershed. Stay in a safe, public place.</p>
        </section>
      )}
      {step === 2 && (
        <section className="x-block"><h2>Add a photo (optional)</h2>
          <div className={`x-photo ${photo ? "has" : ""}`}>{photo ? <><PhotoPlaceholder /><span>Illustrative photo placeholder</span></> : <><Icon name="camera" size={36} /><span>No photo</span></>}</div>
          <div className="x-actions">
            {s.cam === "allowed" && <button className="x-btn x-btn-primary" onClick={() => setPhoto(true)}>{photo ? "Retake photo" : "Take photo"}</button>}
            <button className="x-btn" onClick={() => setPhoto(true)}>Choose existing photo</button>
            {photo && <button className="x-btn" onClick={() => setPhoto(false)}>Remove photo</button>}
          </div>
          {s.cam === "denied" && <Note tone="error">Camera access is off. Choose an existing photo, or continue without one.</Note>}
          <p className="x-muted">Avoid identifiable people. A photo is optional.</p>
        </section>
      )}
      {step === 3 && (
        <label className="x-field">What did you notice?<textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} /><small>Optional, but useful: what you saw, roughly where, and when.</small></label>
      )}
      {step === 4 && (
        <section className="x-block"><h2>Review your report</h2>
          <dl className="x-review"><div><dt>Concern</dt><dd>{cat}</dd></div><div><dt>Location</dt><dd>{placeName}</dd></div><div><dt>Photo</dt><dd>{photo ? "Attached (placeholder)" : "None"}</dd></div><div><dt>Description</dt><dd>{text || "None"}</dd></div></dl>
          <Note>This is a community report. It does not confirm an issue and is not official monitoring data.</Note>
        </section>
      )}
      {err && <Note tone="error">{err}</Note>}
      <div className="x-actions x-sticky">
        {step < 4 ? <button className="x-btn x-btn-primary" onClick={next}>Continue</button> : <button className="x-btn x-btn-primary" onClick={f.submit}>{s.net === "offline" ? "Save on device" : "Submit report"}</button>}
        {step >= 1 && <button className="x-btn" onClick={() => setStep(step - 1)}>Previous step</button>}
        {step >= 1 && <button className="x-btn" onClick={f.saveLater}>Save and submit later</button>}
      </div>
      <ProtoStates />
    </Screen>
  );
}

/* ---------- RiverWatch (trained monitoring) ---------- */
export function RiverWatch() {
  const s = useStore();
  const [form, setForm] = useState(false);
  const [trained, setTrained] = useState(false);
  const [v, setV] = useState({ site: "", when: "", type: "", value: "", unit: "", note: "", doc: false });
  const [err, setErr] = useState<Record<string, string>>({});
  const sites = spots.filter((p) => (p.kind === "irwa" || p.kind === "usgs") && s.river === "Ipswich");
  const f = useFlowSubmit((status) => ({
    id: `obs-${Date.now()}`, placeId: v.site, placeName: sites.find((x) => x.id === v.site)?.name ?? "Monitoring site", when: v.when || "Just now (prototype)", level: "", flags: [], notes: v.note, photo: v.doc, status,
    kind: "riverwatch", mission: "RiverWatch monitoring", extra: [["Type", "RiverWatch monitoring (trained, prototype)"], ["Measurement", `${v.type}: ${v.value} ${v.unit}`], ["Field note", v.note || "None"]],
  }), "Ready for review");
  const result = FlowResult({ f, doneTitle: "Monitoring entry received", doneCopy: "Your entry was received for review in this prototype.", kindLabel: "RiverWatch monitoring · prototype · separate from community observations",
    actions: (<><button className="x-btn x-btn-primary" onClick={() => s.push({ name: "obs", id: f.done!.id })}>View entry</button><button className="x-btn" onClick={() => s.tab("contribute")}>Back to Contribute</button></>) });
  if (result) return result;
  const submit = () => {
    const e: Record<string, string> = {};
    if (!v.site) e.site = "Choose a monitoring site.";
    if (!v.when) e.when = "Enter the date and time of the measurement.";
    if (!v.type) e.type = "Choose what you measured.";
    if (!v.value || Number.isNaN(Number(v.value))) e.value = "Enter the measured value as a number.";
    if (!v.unit.trim()) e.unit = "Enter the unit.";
    setErr(e);
    if (!Object.keys(e).length) f.submit();
  };
  const Err = ({ k }: { k: string }) => (err[k] ? <small className="x-err">{err[k]}</small> : null);
  return (
    <Screen>
      <Header title="RiverWatch monitoring" eyebrow="TRAINED PARTICIPANTS" onBack />
      <p className="x-chip-line"><span className="x-chip x-chip-warn">Training required</span><span className="x-chip x-chip-quiet">Prototype</span></p>
      <p className="x-lead">For trained participants using the RiverWatch monitoring process.</p>
      <Note>This is separate from casual community observations. Real RiverWatch fields and training are not defined in this prototype.</Note>
      {!form ? (
        <div className="x-actions">
          <Disclosure summary="Learn about RiverWatch"><p>RiverWatch is described here as a trained monitoring process. Its training, methods and required fields are not defined in this prototype, so none are invented.</p></Disclosure>
          <button className="x-btn x-btn-primary" onClick={() => setForm(true)}>Enter monitoring observation</button>
        </div>
      ) : s.river !== "Ipswich" ? (
        <EmptyState title="No monitoring sites are available for this river in the prototype." />
      ) : (
        <form className="x-form" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <h2>Example trained-monitoring structure</h2>
          <p className="x-muted">Fields are examples. The actual required fields are not defined in this prototype.</p>
          <label className="x-checkcard"><input type="checkbox" checked={trained} onChange={(e) => setTrained(e.target.checked)} /><span><strong>I have completed the required RiverWatch training</strong></span></label>
          <label className="x-field">Monitoring site<select value={v.site} onChange={(e) => setV({ ...v, site: e.target.value })} aria-invalid={!!err.site}><option value="">Choose a site</option>{sites.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.context}</option>)}</select><Err k="site" /></label>
          <label className="x-field">Date and time<input type="datetime-local" value={v.when} onChange={(e) => setV({ ...v, when: e.target.value })} aria-invalid={!!err.when} /><Err k="when" /></label>
          <label className="x-field">Measurement type<select value={v.type} onChange={(e) => setV({ ...v, type: e.target.value })} aria-invalid={!!err.type}><option value="">Choose</option>{["Water temperature", "Dissolved oxygen", "Conductivity", "Turbidity", "pH", "Other"].map((x) => <option key={x}>{x}</option>)}</select><Err k="type" /></label>
          <label className="x-field">Value<input inputMode="decimal" value={v.value} onChange={(e) => setV({ ...v, value: e.target.value })} aria-invalid={!!err.value} /><Err k="value" /></label>
          <label className="x-field">Unit<input value={v.unit} onChange={(e) => setV({ ...v, unit: e.target.value })} aria-invalid={!!err.unit} /><Err k="unit" /></label>
          <label className="x-field">Field note<textarea rows={3} value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} /></label>
          <label className="x-check"><input type="checkbox" checked={v.doc} onChange={(e) => setV({ ...v, doc: e.target.checked })} /> Attach photo or documentation (placeholder)</label>
          <div className="x-actions">
            <button className="x-btn x-btn-primary" disabled={!trained}>{s.net === "offline" ? "Save on device" : "Submit monitoring entry"}</button>
            {!trained && <p className="x-muted">Confirm training to enter an observation.</p>}
            <button type="button" className="x-btn" disabled={!trained} onClick={f.saveLater}>Save and submit later</button>
          </div>
        </form>
      )}
      <StateChip kind="illustrative" />
      <ProtoStates camera={false} />
    </Screen>
  );
}
