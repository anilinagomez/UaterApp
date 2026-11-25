import { useEffect, useRef, useState } from "react";
import { Disclosure, EmptyState, Header, Icon, Note, SampleBadge, Screen, StateChip, StatusBadge, statusHelp, useStore, type ObsStatus } from "./core";
import { FlowResult, PhotoPlaceholder, ProtoStates, useFlowSubmit } from "./flow";
import { lengths, missions, spots } from "./data";
import { ObservationHistory, WhyHere } from "./Features";
import { EvidenceStatus } from "./summary";
import { LookFor, RiverLife, TodayWildlife } from "./Wildlife";

export function MissionList() {
  const s = useStore();
  return (
    <Screen>
      <Header title="Community Missions" eyebrow="CONTRIBUTE" onBack={s.stack.length > 1} />
      <p className="x-lead">Help collect information the watershed needs right now.</p>
      <Note>Missions on this screen are <strong>illustrative examples</strong>, not active IRWA campaigns.</Note>
      <button className="x-btn" onClick={() => { s.setMode("Missions"); s.tab("explore"); }}><Icon name="map" size={18} /> See observation needs on the map</button>
      {s.river !== "Ipswich" ? <EmptyState title="No active observation needs right now." /> : (
      <ul className="x-cards">
        {missions.map((m) => (
          <li key={m.id} className="x-card">
            <div className="x-card-top">
              <h2>{m.title}</h2>
              <span className="x-chip x-chip-quiet">Illustrative</span>
            </div>
            <p>{m.blurb}</p>
            <p className="x-chip-line"><span className="x-chip">{m.category}</span><span className="x-chip x-chip-quiet">{m.difficulty}</span></p>
            <dl className="x-facts">
              <div><dt>Time</dt><dd>{m.time}</dd></div>
              <div><dt>Area</dt><dd>{m.area}</dd></div>
              <div><dt>Need</dt><dd>{m.need}</dd></div>
            </dl>
            <button className={`x-btn ${m.open ? "x-btn-primary" : ""}`} onClick={() => s.push({ name: "mission", id: m.id })}>
              {m.open ? "Participate" : "Read details"}
            </button>
          </li>
        ))}
      </ul>
      )}
    </Screen>
  );
}

export function MissionDetail({ id }: { id: string }) {
  const s = useStore();
  const m = missions.find((x) => x.id === id) ?? missions[0];
  return (
    <Screen>
      <Header title={m.title} eyebrow="MISSION DETAIL" onBack />
      <Note>Illustrative mission, not an active IRWA campaign.</Note>
      <p className="x-chip-line"><span className="x-chip">{m.category}</span><span className="x-chip x-chip-quiet">{m.difficulty}</span></p>
      {id === "river-insects" && <p className="ev-line"><EvidenceStatus kind="community-pending" text="Community observation · not an official water-quality test" /></p>}
      <WhyHere missionId={id} />
      <section className="x-block"><h2>The question</h2><p>{m.question}</p></section>
      <section className="x-block"><h2>Why information is needed</h2><p>{m.whyNeeded}</p></section>
      <section className="x-block">
        <h2>What you will do</h2>
        <ol className="x-steps">{m.steps.map((t) => <li key={t}>{t}</li>)}</ol>
        <p className="x-muted"><Icon name="clock" size={16} /> About {m.time}</p>
      </section>
      <LookFor missionId={id} />
      {id === "river-insects" && <TodayWildlife place="insects" />}
      {(id === "low-flow" || id === "river-insects") && <RiverLife kind={id === "low-flow" ? "lowflow" : "river"} />}
      <Disclosure summary="How observations are reviewed"><p>{m.review}</p></Disclosure>
      <Disclosure summary="How contributions may be used"><p>{m.use}</p></Disclosure>
      <Note tone="warn">Community observations are <strong>not verified monitoring data</strong>. Never enter water or unsafe banks to take a photo.</Note>
      <div className="x-actions">
        <button className="x-btn x-btn-primary" disabled={!m.open} onClick={() => s.push(id === "river-insects" ? { name: "insects" } : { name: "length", id })}>Participate</button>
        {!m.open && <p className="x-muted">This illustrative mission is not open for participation in the prototype.</p>}
        <button className="x-btn" onClick={() => s.push({ name: "offline-info" })}>Download for offline use</button>
      </div>
    </Screen>
  );
}

export function OfflineInfo() {
  const s = useStore();
  return (
    <Screen>
      <Header title="Offline use" onBack />
      <Note tone="warn" icon="offline">Offline download requires a native app with device storage and a backend. It is <strong>not supported in this prototype</strong>.</Note>
      <p>In a production app this would save the mission steps and map so you can capture an observation without a signal. Observations made offline would show <strong>Saved on device</strong> until you submit them.</p>
      <p>You can preview those states using the offline setting while capturing an observation.</p>
      <button className="x-btn x-btn-primary" onClick={s.back}>Back to mission</button>
    </Screen>
  );
}

export function Length({ id }: { id: string }) {
  const s = useStore();
  return (
    <Screen>
      <Header title="Choose participation length" onBack />
      <p className="x-lead">Any amount of time helps. A longer activity is not better, just different.</p>
      <div role="radiogroup" aria-label="Participation length" className="x-options">
        {lengths.map((l) => (
          <button key={l.id} role="radio" aria-checked={s.length === l.id} className={`x-option ${s.length === l.id ? "on" : ""}`} onClick={() => s.setLength(l.id)}>
            <span className="x-radio" aria-hidden="true" />
            <span>
              <strong>{l.title}</strong>
              <span className="x-muted">{l.note}</span>
              <span className={`x-chip ${l.avail ? "x-chip-ok" : "x-chip-quiet"}`}>{l.avail ? "Available in this prototype" : "Illustrative future opportunity"}</span>
            </span>
          </button>
        ))}
      </div>
      {!lengths.find((l) => l.id === s.length)?.avail && (
        <Note>This option is an illustration of a future opportunity and cannot be started. Choose the 5-minute observation to continue.</Note>
      )}
      <button className="x-btn x-btn-primary" disabled={!lengths.find((l) => l.id === s.length)?.avail} onClick={() => s.push({ name: "capture", id })}>
        Continue
      </button>
    </Screen>
  );
}

const levels = ["Much lower than usual", "A little lower than usual", "About usual", "Higher than usual", "Not sure"];
const flags = ["Exposed rocks or riverbed", "Very slow-moving water", "Dry edge areas", "Debris or blockage", "Erosion", "Nothing unusual", "Other"];
const stepNames = ["Safety and location", "Observation", "Photo", "Details", "Review"];

type Draft = { step: number; mode: "" | "gps" | "map" | "manual"; place: string; manual: string; safe: boolean; level: string; photo: boolean; quality: "" | "yes" | "no"; flags: string[]; notes: string };
const blank: Draft = { step: 0, mode: "", place: "", manual: "", safe: false, level: "", photo: false, quality: "", flags: [], notes: "" };

export function Capture({ editId, repeatOf }: { editId?: string; repeatOf?: string }) {
  const s = useStore();
  const rep = repeatOf ? s.observations.find((o) => o.id === repeatOf) : undefined;
  const editing = editId ? s.observations.find((o) => o.id === editId) : undefined;
  const saved = s.draft as Draft | null;
  const [d, setD] = useState<Draft>(rep ? { ...blank, mode: "map", place: rep.placeId } : editing ? { ...blank, step: 1, mode: "map", place: editing.placeId, safe: true, level: editing.level, photo: editing.photo, quality: editing.photo ? "yes" : "", flags: editing.flags, notes: editing.notes } : saved ?? blank);
  const [err, setErr] = useState("");
  const [loc, setLoc] = useState<"allowed" | "denied">("allowed");
  const head = useRef<HTMLHeadingElement>(null);
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const needs = spots.filter((p) => p.kind === "need" && s.river === "Ipswich");
  const placeName = d.mode === "gps" ? "Current location (illustrative)" : d.place === "manual" || d.mode === "manual" ? d.manual || "Manual location" : needs.find((p) => p.id === d.place)?.name ?? editing?.placeName ?? "";

  const f = useFlowSubmit((status) => ({
    id: `obs-${Date.now()}`, placeId: d.place, placeName, when: "Just now (prototype)", level: d.level, flags: d.flags, notes: d.notes, photo: d.photo, status, kind: "mission", mission: "Low-Flow Watch", repeatOf: rep?.id,
  }), "Ready for review", editId);
  useEffect(() => { head.current?.focus(); }, [d.step, f.phase]);

  const toggleFlag = (x: string) =>
    setD((p) => {
      if (p.flags.includes(x)) return { ...p, flags: p.flags.filter((y) => y !== x) };
      if (x === "Nothing unusual") return { ...p, flags: ["Nothing unusual"] };
      return { ...p, flags: [...p.flags.filter((y) => y !== "Nothing unusual"), x] };
    });

  const next = () => {
    setErr("");
    if (d.step === 0) {
      if (!d.safe) return setErr("Confirm that you can make this observation safely to continue.");
      if (rep) return set({ step: 1 });
      if (!d.mode) return setErr("Choose how to set your location.");
      if (d.mode === "map" && !d.place) return setErr("Choose a location from the list.");
      if (d.mode === "manual" && !d.manual.trim()) return setErr("Describe the place, for example a street or landmark near the river.");
    }
    if (d.step === 1 && !d.level) return setErr("Choose an answer. If you are unsure, choose Not sure.");
    if (d.step === 2 && d.photo && !d.quality) return setErr("Tell us whether you can see the river clearly in the photo.");
    set({ step: d.step + 1 });
  };
  const saveDraftExit = () => { s.setDraft(d); s.tab("myriver"); };

  const result = FlowResult({
    f, doneTitle: "Observation received", doneCopy: "Thank you. Your observation can help show where more information may be useful.", kindLabel: "Community observation · Low-Flow Watch (illustrative mission)",
    actions: (<>
      <button className="x-btn x-btn-primary" onClick={() => s.push({ name: "obs", id: f.done!.id })}>View my observation</button>
      <button className="x-btn" onClick={() => s.tab("contribute")}>Back to Community Missions</button>
      <button className="x-btn" onClick={() => s.push({ name: "impact" })}>See Your Impact</button>
      <button className="x-btn" onClick={() => s.tab("myriver")}>Go to My River</button>
    </>),
  });
  if (result) return result;

  return (
    <Screen nav={false}>
      <Header title={editing ? "Update observation" : rep ? "Repeat observation" : "Low-Flow Watch"} eyebrow={`${d.step + 1} OF 5 · ${stepNames[d.step].toUpperCase()}`}
        onBack onBackClick={saveDraftExit} />
      <ol className="x-progress" aria-label="Progress">
        {stepNames.map((n, i) => (<li key={n} className={i < d.step ? "done" : i === d.step ? "now" : ""} aria-current={i === d.step ? "step" : undefined}><span className="x-sr">{n}{i < d.step ? " (done)" : i === d.step ? " (current)" : ""}</span></li>))}
      </ol>
      <SampleBadge />
      {rep && <p className="x-chip-line"><span className="x-chip x-chip-ok">Same location · new observation</span></p>}

      {d.step === 0 && rep && (
        <section className="x-block">
          <h2 tabIndex={-1} ref={head}>Observe at the same location</h2>
          <dl className="x-facts">
            <div><dt>Location</dt><dd>{placeName}</dd></div>
            <div><dt>Mission</dt><dd>Low-Flow Watch (illustrative)</dd></div>
            <div><dt>Method</dt><dd>Water level look and one river photo</dd></div>
          </dl>
          <p className="x-muted">Location, mission and method are carried forward. Your earlier answer, photo and conditions are not, so make a fresh observation.</p>
          <h2>Stay safe</h2>
          <ul className="x-bullets">
            <li>Stay on public or permitted access areas.</li>
            <li>Do not enter the river.</li>
            <li>Do not climb unstable banks.</li>
          </ul>
          <label className="x-checkcard"><input type="checkbox" checked={d.safe} onChange={(e) => set({ safe: e.target.checked })} /><span><strong>I can make this observation safely</strong></span></label>
        </section>
      )}

      {d.step === 0 && !rep && (
        <section className="x-block">
          <h2 tabIndex={-1} ref={head}>Where are you observing?</h2>
          <div role="radiogroup" aria-label="Location method" className="x-options">
            <button role="radio" aria-checked={d.mode === "gps"} className={`x-option ${d.mode === "gps" ? "on" : ""}`} onClick={() => { if (loc === "denied") { set({ mode: "" }); setErr("Location is off. Choose a location on the map instead."); } else set({ mode: "gps", place: "" }); }}>
              <span className="x-radio" aria-hidden="true" /><strong>Use current location</strong></button>
            <button role="radio" aria-checked={d.mode === "map"} className={`x-option ${d.mode === "map" ? "on" : ""}`} onClick={() => set({ mode: "map" })}>
              <span className="x-radio" aria-hidden="true" /><strong>Choose on map</strong></button>
            <button role="radio" aria-checked={d.mode === "manual"} className={`x-option ${d.mode === "manual" ? "on" : ""}`} onClick={() => set({ mode: "manual", place: "manual" })}>
              <span className="x-radio" aria-hidden="true" /><strong>Enter place manually</strong></button>
          </div>
          <p className="x-muted">Location is used only to place this observation in the watershed.</p>
          {d.mode === "map" && (needs.length ? (
            <div role="radiogroup" aria-label="Observation locations (list of map locations)" className="x-options">
              {needs.map((p) => (<button key={p.id} role="radio" aria-checked={d.place === p.id} className={`x-option ${d.place === p.id ? "on" : ""}`} onClick={() => set({ place: p.id })}><span className="x-radio" aria-hidden="true" /><span><strong>{p.name}</strong><span className="x-muted">{p.context}</span></span></button>))}
            </div>
          ) : <EmptyState title="No observation locations are available for this river in the prototype. Enter a place manually instead." />)}
          {d.mode === "manual" && (
            <label className="x-field">Place<input value={d.manual} onChange={(e) => set({ manual: e.target.value })} placeholder="Street or landmark near the river" /><small>Choose a public, permitted viewpoint.</small></label>
          )}
          <h2>Stay safe</h2>
          <ul className="x-bullets">
            <li>Stay on public or permitted access areas.</li>
            <li>Do not enter the river.</li>
            <li>Do not climb unstable banks.</li>
            <li>Take observations from a safe location.</li>
          </ul>
          <label className="x-checkcard"><input type="checkbox" checked={d.safe} onChange={(e) => set({ safe: e.target.checked })} /><span><strong>I can make this observation safely</strong></span></label>
        </section>
      )}

      {d.step === 1 && (
        <section className="x-block">
          <h2 tabIndex={-1} ref={head}>How does the river look today?</h2>
          <p className="x-chip-line"><StateChip kind="community" /></p>
          <div role="radiogroup" aria-label="River level" className="x-options">
            {levels.map((l) => (<button key={l} role="radio" aria-checked={d.level === l} className={`x-option ${d.level === l ? "on" : ""}`} onClick={() => { set({ level: l }); setErr(""); }}><span className="x-radio" aria-hidden="true" /><strong>{l}</strong></button>))}
          </div>
          <p className="x-muted">Your impression is useful even if you are unsure. It is not an official measurement.</p>
        </section>
      )}

      {d.step === 2 && (
        <section className="x-block">
          <h2 tabIndex={-1} ref={head}>Add a river photo</h2>
          <p>Take a photo from a safe location that shows the river level clearly.</p>
          {s.cam === "denied" && <Note tone="error"><strong>Camera access is turned off.</strong> Turn it on in settings, or choose an existing photo.</Note>}
          <div className={`x-photo ${d.photo ? "has" : ""}`} aria-live="polite">
            {d.photo ? <><PhotoPlaceholder /><span>Illustrative photo placeholder</span></> : <><Icon name="camera" size={36} /><span>No photo yet</span></>}
          </div>
          <div className="x-actions">
            {s.cam === "allowed" && <button className="x-btn x-btn-primary" onClick={() => set({ photo: true, quality: "" })}>{d.photo ? "Retake photo" : "Take photo"}</button>}
            <button className="x-btn" onClick={() => set({ photo: true, quality: "" })}>Choose existing photo</button>
            {!d.photo && <button className="x-btn" onClick={() => set({ step: 3 })}>Skip photo</button>}
            {d.photo && <button className="x-btn" onClick={() => set({ photo: false, quality: "" })}>Remove photo</button>}
          </div>
          {d.photo && (
            <fieldset className="x-fieldset">
              <legend>Can you see the river clearly?</legend>
              <label className="x-check"><input type="radio" name="q" checked={d.quality === "yes"} onChange={() => set({ quality: "yes" })} /> Yes</label>
              <label className="x-check"><input type="radio" name="q" checked={d.quality === "no"} onChange={() => set({ quality: "no", photo: false })} /> No, retake</label>
              <small className="x-muted">Avoid including identifiable people when possible. This is your own check, not automatic verification.</small>
            </fieldset>
          )}
        </section>
      )}

      {d.step === 3 && (
        <section className="x-block">
          <h2 tabIndex={-1} ref={head}>What else do you notice?</h2>
          <div role="group" aria-label="Optional observations" className="x-options">
            {flags.map((x) => (<button key={x} role="checkbox" aria-checked={d.flags.includes(x)} className={`x-option ${d.flags.includes(x) ? "on" : ""}`} onClick={() => toggleFlag(x)}><span className="x-box" aria-hidden="true">{d.flags.includes(x) && <Icon name="check" size={16} />}</span><strong>{x}</strong></button>))}
          </div>
          <label className="x-field">Add a note<textarea rows={3} value={d.notes} onChange={(e) => set({ notes: e.target.value })} /></label>
        </section>
      )}

      {d.step === 4 && (
        <section className="x-block">
          <h2 tabIndex={-1} ref={head}>Review your observation</h2>
          <dl className="x-review">
            <div><dt>Mission</dt><dd>Low-Flow Watch (illustrative)</dd></div>
            <div><dt>Location</dt><dd>{placeName}</dd></div>
            <div><dt>Date / time</dt><dd>Just now (prototype)</dd></div>
            <div><dt>River level</dt><dd>{d.level}</dd></div>
            <div><dt>Photo</dt><dd>{d.photo ? <PhotoPlaceholder /> : "No photo"}</dd></div>
            <div><dt>Also noticed</dt><dd>{d.flags.length ? d.flags.join(", ") : "Nothing selected"}</dd></div>
            <div><dt>Note</dt><dd>{d.notes || "None"}</dd></div>
          </dl>
          <Note>Community observations are <strong>not official monitoring data</strong>.</Note>
          {s.net === "offline" && <Note tone="warn" icon="offline">You are offline. Submitting saves this on your device as <strong>Saved on device</strong>. It is not submitted until you submit it.</Note>}
        </section>
      )}

      {err && <Note tone="error">{err}</Note>}
      <div className="x-actions x-sticky">
        {d.step < 4 ? <button className="x-btn x-btn-primary" onClick={next}>Continue</button> : <button className="x-btn x-btn-primary" onClick={f.submit}>{s.net === "offline" ? "Save on device" : "Submit observation"}</button>}
        <div className="x-row-btns">
          {d.step > 0 ? <button className="x-btn" onClick={() => set({ step: d.step === 4 ? 1 : d.step - 1 })}>{d.step === 4 ? "Edit" : "Back"}</button> : <button className="x-btn" onClick={s.back}>Cancel</button>}
          {d.step >= 1 && d.step < 4 && (d.place || d.manual || d.mode === "gps") ? <button className="x-btn" onClick={f.saveLater}>Save and submit later</button> : d.step === 4 ? <button className="x-btn" onClick={f.saveLater}>Save and submit later</button> : <button className="x-btn" onClick={saveDraftExit}>Save draft</button>}
        </div>
      </div>
      <Disclosure summary="Prototype states (for testing)">
        <fieldset className="x-fieldset"><legend>Location permission</legend>
          {(["allowed", "denied"] as const).map((n) => (<label key={n} className="x-check"><input type="radio" name="loc" checked={loc === n} onChange={() => setLoc(n)} /> {n === "allowed" ? "Allowed" : "Denied"}</label>))}
        </fieldset>
      </Disclosure>
      <ProtoStates />
    </Screen>
  );
}

const lifecycle: ObsStatus[] = ["Saved on device", "Ready for review", "Under review", "Reviewed", "Included in summary"];

export function ObsDetail({ id }: { id: string }) {
  const s = useStore();
  const o = s.observations.find((x) => x.id === id);
  const [busy, setBusy] = useState(false);
  if (!o) return null;
  const idx = lifecycle.indexOf(o.status);
  const needs = o.status === "Needs more information";
  const submitSaved = () => {
    if (s.net === "offline") return;
    setBusy(true);
    window.setTimeout(() => { s.setObs(o.id, { status: s.net === "fails" ? "Saved on device" : "Ready for review" }); setBusy(false); }, 900);
  };
  const answers: [string, string][] = o.kind === "mission" || !o.kind
    ? [["Mission", o.mission ?? "Low-Flow Watch"], ["River level", o.level], ["Also noticed", o.flags.join(", ") || "Nothing selected"], ["Photo", o.photo ? "Attached" : "None"], ...(o.notes ? [["Note", o.notes] as [string, string]] : [])]
    : o.extra ?? [];
  return (
    <Screen>
      <Header title={o.placeName} eyebrow={o.illustrative ? "ILLUSTRATIVE EXAMPLE" : "YOUR CONTRIBUTION"} onBack />
      <p className="x-chip-line"><StatusBadge status={o.status} /></p>
      <p className="ev-line"><EvidenceStatus kind={o.status === "Reviewed" || o.status === "Included in summary" ? "community-reviewed" : "community-pending"} /></p>
      <p>{statusHelp[o.status]}</p>
      {o.obsType?.includes("insect") && <p className="x-muted">Not an official water-quality test.</p>}
      {o.reason && <Note tone="warn"><strong>Review note:</strong> {o.reason}</Note>}
      <div className="x-actions">
        {o.status === "Saved on device" && (<>
          <button className="x-btn x-btn-primary" disabled={busy} onClick={submitSaved}>{busy ? "Submitting…" : "Submit saved observation"}</button>
          {s.net === "offline" && <p className="x-muted">Still offline. Change the connection in Prototype states to try again.</p>}
          {s.net === "fails" && <p className="x-muted">Submitting will fail in the current prototype state.</p>}
          {o.kind === "mission" && <button className="x-btn" onClick={() => s.push({ name: "capture-edit", id: o.id })}>Edit</button>}
        </>)}
        {needs && o.kind === "mission" && <button className="x-btn x-btn-primary" onClick={() => s.push({ name: "capture-edit", id: o.id })}>Update observation</button>}
      </div>
      <section className="x-block">
        <h2>Details</h2>
        <dl className="x-review">
          <div><dt>Location</dt><dd>{o.placeName}</dd></div>
          <div><dt>Date / time</dt><dd>{o.when}</dd></div>
          {answers.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
        </dl>
        {o.photo && <PhotoPlaceholder />}
      </section>
      {o.kind === "mission" && o.status !== "Saved on device" && <ObservationHistory placeId={o.placeId} currentId={o.id} />}
      <section className="x-block">
        <h2>Review status</h2>
        <ol className="x-timeline">
          {lifecycle.map((t, i) => (<li key={t} className={i <= idx ? "done" : ""}><span aria-hidden="true" />{t}{i === idx && <em> · current</em>}</li>))}
          {needs && <li className="done"><span aria-hidden="true" />Needs more information <em> · current</em></li>}
        </ol>
        <p className="x-muted">“Reviewed” means the organization looked at it. It does not mean verified, and it is not official monitoring data. “Included in summary” only appears when a summary documents it.</p>
      </section>
      <Disclosure summary="How this contribution may be used"><p>Reviewed contributions may be summarized in a mission summary and compared with existing monitoring information. Nothing is used until it has been reviewed.</p></Disclosure>
      <button className="x-btn" onClick={() => s.push({ name: "impact" })}>See Your Impact</button>
    </Screen>
  );
}
