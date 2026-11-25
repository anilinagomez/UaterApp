import { useState } from "react";
import { Header, Icon, Note, Screen, StatusBadge, useStore, type ObsStatus } from "./core";
import { spots } from "./data";

export function StaffCreate() {
  const s = useStore();
  const needs = spots.filter((p) => p.kind === "need");
  const [f, setF] = useState({ title: "", question: "", fields: ["Water level look", "Photo"], locs: [] as string[], start: "", end: "", priority: "Medium", mins: "5", target: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [state, setState] = useState<"edit" | "preview" | "draft" | "published">("edit");
  const tog = (k: "fields" | "locs", v: string) => setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));
  const validate = () => {
    const e: Record<string, string> = {};
    if (!f.title.trim()) e.title = "Add a mission title.";
    if (!f.question.trim()) e.question = "Describe the question this mission will answer.";
    if (!f.fields.length) e.fields = "Choose at least one required observation field.";
    if (!f.locs.length) e.locs = "Select at least one verified location.";
    if (!f.start || !f.end) e.dates = "Set both a start and an end date.";
    else if (f.end < f.start) e.dates = "The end date must be after the start date.";
    if (!f.target || Number(f.target) < 1) e.target = "Enter a participation target of 1 or more.";
    setErrs(e);
    return !Object.keys(e).length;
  };
  const Err = ({ k }: { k: string }) => (errs[k] ? <small className="x-err" id={`err-${k}`}>{errs[k]}</small> : null);

  if (state === "published" || state === "draft")
    return (
      <Screen nav={false}>
        <Header title={state === "draft" ? "Draft saved" : "Publish requested"} />
        <Note icon="check">{state === "draft" ? "Draft kept in this prototype session only." : "Not actually published. Publishing needs an integrated backend and staff approval. Nothing was sent to the public app."}</Note>
        <div className="x-actions">
          <button className="x-btn x-btn-primary" onClick={() => s.push({ name: "staff-dash" })}>Go to Mission Dashboard</button>
          <button className="x-btn" onClick={() => setState("edit")}>Back to editing</button>
        </div>
      </Screen>
    );

  return (
    <Screen nav={false}>
      <Header title="Create Community Mission" eyebrow="STAFF PREVIEW" onBack />
      <Note>Staff interface concept. No authentication or backend is connected.</Note>
      {state === "preview" ? (
        <section className="x-card" aria-label="Mission preview">
          <h2>{f.title}</h2><p>{f.question}</p>
          <dl className="x-facts"><div><dt>Time</dt><dd>About {f.mins} minutes</dd></div><div><dt>Locations</dt><dd>{f.locs.length} selected</dd></div><div><dt>Collects</dt><dd>{f.fields.join(", ")}</dd></div><div><dt>Dates</dt><dd>{f.start} to {f.end}</dd></div></dl>
          <button className="x-btn" onClick={() => setState("edit")}>Back to editing</button>
        </section>
      ) : (
        <form className="x-form" noValidate onSubmit={(e) => e.preventDefault()}>
          <fieldset className="x-fieldset"><legend>1. Question and description</legend>
            <label className="x-field">Mission title<input value={f.title} aria-invalid={!!errs.title} onChange={(e) => setF({ ...f, title: e.target.value })} /><Err k="title" /></label>
            <label className="x-field">Question<textarea rows={3} value={f.question} aria-invalid={!!errs.question} onChange={(e) => setF({ ...f, question: e.target.value })} /><Err k="question" /></label>
          </fieldset>
          <fieldset className="x-fieldset"><legend>2. Required observation fields</legend>
            {["Water level look", "Photo", "Optional observations", "Notes"].map((x) => (<label key={x} className="x-check"><input type="checkbox" checked={f.fields.includes(x)} onChange={() => tog("fields", x)} /> {x}</label>))}<Err k="fields" />
          </fieldset>
          <fieldset className="x-fieldset"><legend>3. Verified locations</legend>
            <p className="x-muted">Example list. Staff would pick only verified, safe, public viewpoints.</p>
            {needs.map((p) => (<label key={p.id} className="x-check"><input type="checkbox" checked={f.locs.includes(p.id)} onChange={() => tog("locs", p.id)} /> {p.name}</label>))}<Err k="locs" />
          </fieldset>
          <fieldset className="x-fieldset"><legend>4. Dates and participation period</legend>
            <label className="x-field">Start<input type="date" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></label>
            <label className="x-field">End<input type="date" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></label><Err k="dates" />
          </fieldset>
          <fieldset className="x-fieldset"><legend>5. Priority and estimated time</legend>
            <label className="x-field">Priority<select value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}><option>Low</option><option>Medium</option><option>High</option></select></label>
            <label className="x-field">Estimated minutes<input type="number" min={1} value={f.mins} onChange={(e) => setF({ ...f, mins: e.target.value })} /></label>
          </fieldset>
          <fieldset className="x-fieldset"><legend>6. Participation target</legend>
            <label className="x-field">Target observations<input type="number" min={1} value={f.target} aria-invalid={!!errs.target} onChange={(e) => setF({ ...f, target: e.target.value })} /><Err k="target" /></label>
          </fieldset>
        </form>
      )}
      {Object.keys(errs).length > 0 && state === "edit" && <Note tone="error">Please fix {Object.keys(errs).length} item(s) marked above before continuing.</Note>}
      <div className="x-actions x-sticky">
        <div className="x-row-btns">
          <button className="x-btn" onClick={() => setState("draft")}>Save Draft</button>
          <button className="x-btn" onClick={() => validate() && setState("preview")}>Preview</button>
        </div>
        <button className="x-btn x-btn-primary" onClick={() => { if (validate()) setState("published"); }}>Publish</button>
      </div>
    </Screen>
  );
}

type Rec = { id: string; place: string; level: string; status: ObsStatus; reason?: string };
const initial: Rec[] = [
  { id: "r1", place: "Observation need · upper river", level: "Slightly lower", status: "Ready for review" },
  { id: "r2", place: "Observation need · Middleton", level: "Much lower than usual", status: "Ready for review" },
  { id: "r3", place: "Observation need · Topsfield", level: "About normal", status: "Reviewed" },
  { id: "r4", place: "Observation need · Reading", level: "Not sure", status: "Needs more information", reason: "Photo did not show the water surface." },
];

export function StaffDash() {
  const s = useStore();
  const [recs, setRecs] = useState(initial);
  const [filter, setFilter] = useState("All");
  const [open, setOpen] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [summary, setSummary] = useState(false);
  const [reasonErr, setReasonErr] = useState("");
  const shown = recs.filter((r) => filter === "All" || (filter === "Ready for Review" ? r.status === "Ready for review" : filter === "Reviewed" ? r.status === "Reviewed" : r.status === "Needs more information"));
  const decide = (id: string, status: ObsStatus) => {
    if (status !== "Reviewed" && !reason.trim()) return setReasonErr("Add a reason so the decision can be explained and corrected later.");
    setReasonErr("");
    setRecs((r) => r.map((x) => (x.id === id ? { ...x, status, reason: status === "Reviewed" ? undefined : reason } : x)));
    setOpen(null); setReason("");
  };
  const n = (st: ObsStatus) => recs.filter((r) => r.status === st).length;
  return (
    <Screen nav={false}>
      <Header title="Mission Dashboard" eyebrow="STAFF PREVIEW" onBack />
      <Note>All figures are <strong>illustrative sample data</strong>. Decisions here are not saved or applied; verification is a human review step, never automatic.</Note>
      <dl className="x-stats">
        <div><dt>Active</dt><dd>1</dd></div><div><dt>Draft</dt><dd>1</dd></div>
        <div><dt>Received</dt><dd>{recs.length}</dd></div><div><dt>To review</dt><dd>{n("Ready for review")}</dd></div>
        <div><dt>Reviewed</dt><dd>{n("Reviewed")}</dd></div><div><dt>Locations covered</dt><dd>3 of 5</dd></div>
      </dl>
      <p className="x-muted">Locations still needing information: Wilmington, Reading (sample).</p>
      <button className="x-btn" onClick={() => s.push({ name: "staff-create" })}><Icon name="plus" size={18} /> Create mission</button>
      <div role="group" aria-label="Filter records" className="x-modes">
        {["All", "Ready for Review", "Reviewed", "Needs Review"].map((x) => (<button key={x} aria-pressed={filter === x} className={filter === x ? "on" : ""} onClick={() => setFilter(x)}>{x}</button>))}
      </div>
      <ul className="x-list">
        {shown.map((r) => (
          <li key={r.id} className="x-card">
            <strong>{r.place}</strong><span className="x-muted">Water level look: {r.level}</span><StatusBadge status={r.status} />
            {r.reason && <p className="x-muted">Reason: {r.reason}</p>}
            {open === r.id ? (
              <div className="x-form">
                <label className="x-field">Reason (required unless marking reviewed)<textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />{reasonErr && <small className="x-err">{reasonErr}</small>}</label>
                <div className="x-row-btns">
                  <button className="x-btn x-btn-primary" onClick={() => decide(r.id, "Reviewed")}>Mark reviewed</button>
                  <button className="x-btn" onClick={() => decide(r.id, "Needs more information")}>Needs info</button>
                  <button className="x-btn" onClick={() => decide(r.id, "Under review")}>Under review</button>
                </div>
              </div>
            ) : (
              <button className="x-btn" onClick={() => setOpen(r.id)}>{r.status === "Ready for review" ? "Review" : "Correct decision"}</button>
            )}
          </li>
        ))}
        {shown.length === 0 && <li className="x-muted">No records in this filter.</li>}
      </ul>
      <button className="x-btn x-btn-primary" onClick={() => setSummary(true)}>Prepare summary</button>
      {summary && (
        <section className="x-card">
          <h2>Mission summary draft</h2>
          <label className="x-field">Summary text<textarea rows={4} defaultValue={`Reviewed ${n("Reviewed")} of ${recs.length} observations. Community observations are not verified monitoring data.`} /></label>
          <p className="x-muted">Sample draft. Publishing a summary needs a backend and staff approval.</p>
        </section>
      )}
    </Screen>
  );
}
