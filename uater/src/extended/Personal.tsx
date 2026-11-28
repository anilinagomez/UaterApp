import { useState } from "react";
import { Disclosure, EmptyState, Header, Icon, Note, Rail, SampleBadge, Screen, StateChip, StatusBadge, useStore } from "./core";
import { RiverAvatar } from "../onboarding/Onboarding";
import { projects as projectList } from "./projectsData";
import { actionGroups, events, spots, topics, type EventItem } from "./data";
import { NotificationPrefs } from "./Features";
import { EventWildlife, RiverLife, TodayWildlife, WildlifeNearby } from "./Wildlife";
import { WhatChanged, EvidenceStatus } from "./summary";
import { useT } from "./shared";

export function MyRiver() {
  const s = useStore();
  const t = useT();
  const ipswich = s.river === "Ipswich";
  const savedSpots = spots.filter((p) => s.saved.includes(p.id) && (ipswich || false) && p.kind !== "irwa" && p.kind !== "usgs");
  const savedStations = spots.filter((p) => s.saved.includes(p.id) && ipswich && (p.kind === "irwa" || p.kind === "usgs"));
  const alertsOn = ["River conditions", "Rainfall", "Groundwater", "Community needs", "Saved events"].filter((k) => s.notify[k]).length;
  const myEvents = events.filter((e) => ipswich && (s.savedEvents.includes(e.id) || s.registered.includes(e.id)));
  const followedProjects = projectList.filter((p) => s.followed.includes(p.id));
  const draft = s.draft as { step: number } | null;
  const savedObs = s.observations.filter((o) => o.status === "Saved on device");
  const submitted = s.observations.filter((o) => o.status !== "Saved on device");
  const modeFor = (k: string) => (k === "place" ? "Places" : k === "need" ? "Missions" : k === "obs" ? "Issues" : k === "project" ? "Projects" : "Monitoring");
  return (
    <Screen>
      <Header title="My River" eyebrow="YOUR PARTICIPATION"
        right={<button className="x-circle" aria-label="Settings and About" onClick={() => s.push({ name: "settings" })}><Icon name="settings" /></button>} />
      <section className="x-card" aria-label="Your river">
        <p className="x-eyebrow">{t("Your river")}</p>
        <div className="x-river-id"><RiverAvatar river={s.river} size={56} /><p className="x-card-title">{s.river} River</p></div>
        <p className="x-muted">{s.river} River watershed</p>
        <button className="x-btn" onClick={s.openSwitcher}>{t("Change river")}</button>
      </section>
      <Note>You can explore without an account. Saved items stay in this prototype session only.</Note>

      <section className="x-block" aria-labelledby="mr-changed">
        <h2 id="mr-changed">{t("What changed")}</h2>
        <WhatChanged river={s.river} />
        <p className="x-muted">Alerts are on for {alertsOn} of 5 categories. <EvidenceStatus kind="prototype" quiet /></p>
      </section>

      <section className="x-block">
        <h2>{t("My observations")}</h2>
        {savedObs.length > 0 && (
          <div className="x-card" aria-label="Saved on device">
            <p className="x-eyebrow">Saved on device</p>
            <p>{savedObs.length} {savedObs.length === 1 ? "observation" : "observations"} waiting to submit</p>
            <p className="x-muted">Not submitted yet. These are kept separate from submitted contributions.</p>
            {savedObs.map((o) => (<button key={o.id} className="x-row x-row-card" onClick={() => s.push({ name: "obs", id: o.id })}><span><strong>{o.placeName}</strong><span className="x-muted">{o.mission ?? "Contribution"} · {o.when}</span></span><Icon name="chevron" size={20} /></button>))}
            <button className="x-btn x-btn-warm" onClick={() => s.push({ name: "obs", id: savedObs[0].id })}>Review saved observation</button>
          </div>
        )}
        {draft && (
          <button className="x-row x-row-card" onClick={() => s.push({ name: "capture" })}>
            <span><strong>Draft in progress</strong><span className="x-muted">Step {draft.step + 1} of 5 · not saved as a contribution</span></span><Icon name="chevron" size={20} />
          </button>
        )}
        {submitted.length === 0 && savedObs.length === 0 ? (
          <EmptyState title="No observations yet." action="Try a 5-minute mission" onAction={() => s.push({ name: "missions" })} />
        ) : (
          <ul className="x-list">
            {submitted.map((o) => (
              <li key={o.id}>
                <button className="x-row x-row-card" onClick={() => s.push({ name: "obs", id: o.id })}>
                  <span><strong>{o.placeName}</strong><span className="x-muted">{o.obsType ?? (o.kind === "mission" ? "Low-flow observation" : o.kind === "concern" ? "Water condition" : o.mission ?? "Mission response")} · {o.illustrative ? "Illustrative example" : o.when}</span><StatusBadge status={o.status} />{o.obsType && <EvidenceStatus kind={o.status === "Reviewed" || o.status === "Included in summary" ? "community-reviewed" : "community-pending"} />}</span>
                  <Icon name="chevron" size={20} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="x-block">
        <h2>{t("Community missions")}</h2>
        <button className="x-row x-row-card" onClick={() => s.tab("contribute")}>
          <span><strong>Contribute</strong><span className="x-muted">Missions, repeat photos, concerns</span></span><Icon name="chevron" size={20} />
        </button>
      </section>

      <section className="x-block" aria-labelledby="mr-places">
        <h2 id="mr-places">{t("My places")}</h2>
        {s.areas.length + savedSpots.length + savedStations.length === 0 ? <EmptyState title="No saved areas, places or stations yet." action="Explore monitoring" onAction={() => { s.setMode("Monitoring"); s.tab("explore"); }} /> : (
          <ul className="x-list">
            {s.areas.map((a) => (
              <li key={a.id}><button className="x-row x-row-card" onClick={() => { s.setView(a.view); s.setMode("Monitoring"); s.setSelected(null); s.tab("explore"); }}>
                <span><strong>{a.name}</strong><span className="x-chip x-chip-quiet">Monitoring area</span>{a.illustrative && <span className="x-muted">Illustrative</span>}</span><Icon name="chevron" size={20} /></button></li>
            ))}
            {savedSpots.map((p) => (
              <li key={p.id}><button className="x-row x-row-card" onClick={() => { s.setSelected(p.id); s.setMode(modeFor(p.kind)); s.tab("explore"); }}>
                <span><strong>{p.name}</strong><span className="x-chip x-chip-quiet">Saved place</span><span className="x-muted">{p.context}</span></span><Icon name="chevron" size={20} /></button></li>
            ))}
            {savedStations.map((p) => (
              <li key={p.id}><button className="x-row x-row-card" onClick={() => s.push({ name: "station", id: p.id })}>
                <span><strong>{p.name}</strong><span className="x-chip x-chip-quiet">Monitoring station</span><span className="x-muted">{p.context}</span></span><Icon name="chevron" size={20} /></button></li>
            ))}
          </ul>
        )}
        <button className="x-btn" onClick={() => { s.setMode("Monitoring"); s.tab("explore"); }}>Manage areas in Explore</button>
      </section>

      <section className="x-block">
        <h2>{t("Followed projects")}</h2>
        {followedProjects.length === 0 ? <EmptyState title="No followed projects yet." action="Explore projects" onAction={() => { s.setMode("Projects"); s.tab("explore"); }} /> : (
          <ul className="x-list">
            {followedProjects.map((p) => (<li key={p.id}><button className="x-row x-row-card" onClick={() => s.push({ name: "project", id: p.id })}><span><strong>{p.name}</strong><span className="x-muted">Following ✓</span></span><Icon name="chevron" size={20} /></button></li>))}
          </ul>
        )}
      </section>

      <section className="x-block">
        <h2>{t("Events and participation")}</h2>
        {myEvents.length === 0 ? <EmptyState title="No saved or registered events." action="Browse events" onAction={() => s.tab("events")} /> : (
          <ul className="x-list">
            {myEvents.map((e) => (
              <li key={e.id}><button className="x-row x-row-card" onClick={() => s.push({ name: "event", id: e.id })}>
                <span><strong>{e.title}</strong><span className="x-muted">{s.registered.includes(e.id) ? "Registered (prototype, not a booking)" : "Saved"} · {e.when}</span></span><Icon name="chevron" size={20} /></button></li>
            ))}
          </ul>
        )}
      </section>

      <section className="x-block" aria-labelledby="mr-notif">
        <h2 id="mr-notif">{t("Notifications")}</h2>
        <NotificationPrefs />
      </section>

      <section className="x-block">
        <h2>{t("Your Impact")}</h2>
        <button className="x-row x-row-card" onClick={() => s.push({ name: "impact" })}><span><strong>See your contribution</strong><span className="x-muted">Observations, missions and locations</span></span><Icon name="chevron" size={20} /></button>
      </section>

      <section className="x-block">
        <h2>{t("Membership")}</h2>
        {ipswich ? <p>Membership supports IRWA’s work in the Ipswich River watershed. Joining is not available in this prototype.</p> : <p>No membership content for {s.river} River in this prototype.</p>}
      </section>

    </Screen>
  );
}

export function Impact() {
  const s = useStore();
  const mine = s.observations.filter((o) => !o.illustrative && o.status !== "Saved on device");
  const waiting = s.observations.filter((o) => !o.illustrative && o.status === "Saved on device").length;
  const missions = new Set(mine.map((o) => o.mission)).size;
  const places = new Set(mine.map((o) => o.placeName)).size;
  const reviewed = mine.filter((o) => o.status === "Reviewed" || o.status === "Included in summary").length;
  const included = mine.filter((o) => o.status === "Included in summary").length;
  return (
    <Screen>
      <Header title="Your Impact" onBack />
      <Note>Numbers come from what you did in this session. Illustrative examples are labeled. There are no scores, streaks or rankings.</Note>

      <section className="x-block">
        <h2>Your contributions</h2>
        <dl className="x-stats">
          <div><dt>Observations</dt><dd>{mine.length}</dd></div>
          <div><dt>Missions</dt><dd>{missions}</dd></div>
          <div><dt>Locations</dt><dd>{places}</dd></div>
        </dl>
        {waiting > 0 && <p className="x-muted">Saved on device, not counted until submitted: {waiting}</p>}
        {mine.map((o) => (<button key={o.id} className="x-row x-row-card" onClick={() => s.push({ name: "obs", id: o.id })}><span><strong>{o.placeName}</strong><StatusBadge status={o.status} /></span><Icon name="chevron" size={20} /></button>))}
        {mine.length === 0 && <EmptyState title="No submitted observations yet." action="Try a 5-minute mission" onAction={() => s.push({ name: "missions" })} />}
      </section>

      <section className="x-block">
        <h2>How information was used</h2>
        <ul className="x-checklist">
          <li><strong>Reviewed by the organization</strong><span className="x-muted">{mine.length === 0 ? "Nothing submitted yet." : reviewed ? `${reviewed} reviewed` : "Not yet"}</span></li>
          <li><strong>Included in a mission summary</strong><span className="x-muted">{included ? `${included} included in a documented summary` : "Not documented yet. This only appears when a summary documents it."}</span></li>
          <li><strong>Compared with monitoring information</strong><span className="x-muted">Not documented yet.</span></li>
          <li><strong>Information gaps identified</strong><span className="x-muted">Not shown without supporting evidence.</span></li>
        </ul>
        <Disclosure summary="Illustrative example of a completed mission">
          <p><StateChip kind="illustrative" /></p>
          <p>“Low-Flow Watch summary: staff reviewed 24 observations (sample number) and compared them with nearby monitoring. Several locations lacked recent information.” This example does not describe real results or any change in river health.</p>
        </Disclosure>
      </section>

      <section className="x-block">
        <h2>What happens next</h2>
        <button className="x-row x-row-card" onClick={() => { s.setMode("Monitoring"); s.tab("explore"); }}><span><strong>Related monitoring work</strong><span className="x-muted">See monitoring locations on the map</span></span><Icon name="chevron" size={20} /></button>
        <button className="x-row x-row-card" onClick={() => s.tab("events")}><span><strong>Follow-up opportunities</strong><span className="x-muted">Events and trainings (illustrative)</span></span><Icon name="chevron" size={20} /></button>
        <button className="x-row x-row-card" onClick={() => s.push({ name: "learn", id: "lowflow" })}><span><strong>Learn about low river flow</strong><span className="x-muted">A short explanation</span></span><Icon name="chevron" size={20} /></button>
        <p className="x-muted">Results from completed missions will appear here when published.</p>
      </section>
    </Screen>
  );
}

const groups = Object.keys(actionGroups);

export function Learn({ id }: { id?: string }) {
  const s = useStore();
  const [g, setG] = useState("Today");
  return (
    <Screen>
      <Header title="Actions and learning" eyebrow="WHAT YOU CAN DO" onBack />
      <Rail kind="tabs" label="Action categories" items={groups.filter((x) => s.river === "Ipswich" || x !== "With IRWA").map((x) => ({ id: x, label: x }))} value={s.river !== "Ipswich" && g === "With IRWA" ? "Today" : g} onChange={setG} />
      <ul className="x-cards">
        {actionGroups[g].map((a) => (
          <li key={a.title} className="x-card">
            <h2>{a.title}</h2>
            <dl className="x-wwh">
              <div><dt>What to do</dt><dd>{a.what}</dd></div>
              <div><dt>Why it helps</dt><dd>{a.why}</dd></div>
              <div><dt>How to start</dt><dd>{a.how}</dd></div>
            </dl>
            {a.link === "mission" && <button className="x-btn" onClick={() => s.tab("contribute")}>Open missions</button>}
            {a.link === "events" && <button className="x-btn" onClick={() => s.tab("events")}>Browse events</button>}
            {a.link === "low-flow" && <button className="x-btn" onClick={() => s.push({ name: "learn", id: "lowflow" })}>Why low flow matters</button>}
          </li>
        ))}
      </ul>
      <h2>Short explainers</h2>
      {topics.map((t) => (
        <Disclosure key={t.id} summary={t.title} open={id === t.id}>
          <p><strong>{t.short}</strong></p>
          <p>{t.more}</p>
          <p className="x-muted">Source: {t.source}</p>
        </Disclosure>
      ))}
    </Screen>
  );
}

export function Place() {
  const s = useStore();
  const acts = events.filter((e) => e.placeId === "place-riverbend");
  return (
    <Screen>
      <Header title="Riverbend" eyebrow="PLACE" onBack />
      <p className="x-muted">Ipswich River watershed · position approximate</p>
      <Note>Details on this page are illustrative. Access information is <strong>not verified</strong>. Confirm hours, parking and trail conditions with IRWA before visiting.</Note>
      <section className="x-block"><h2>Main experiences</h2>
        <ul className="x-bullets"><li>Riverside walking</li><li>Watching for birds and river wildlife</li><li>Guided learning walks</li></ul></section>
      <WildlifeNearby />
      <TodayWildlife place="riverbend" />
      <section className="x-block"><h2>River context</h2>
        <p>Conditions vary with rain and season. No live measurement is connected here, and unknown is not the same as healthy.</p>
        <button className="x-btn" onClick={() => s.push({ name: "learn", id: "lowflow" })}>Why flow matters</button></section>
      <RiverLife kind="wetland" />
      <section className="x-block"><h2>Access information</h2><p><span className="x-chip x-chip-quiet">Not verified</span> No access points, routes or hours are claimed.</p></section>
      <section className="x-block"><h2>Related activities and events</h2>
        {acts.map((e) => (<button key={e.id} className="x-row x-row-card" onClick={() => s.push({ name: "event", id: e.id })}><span><strong>{e.title}</strong><span className="x-muted">{e.when}</span></span><Icon name="chevron" size={20} /></button>))}
        <button className="x-row x-row-card" onClick={() => s.push({ name: "mission", id: "low-flow" })}><span><strong>Low-Flow Watch</strong><span className="x-muted">Illustrative mission · 5 minutes</span></span><Icon name="chevron" size={20} /></button>
      </section>
      <section className="x-block"><h2>Membership and volunteering</h2>
        <p>IRWA members and volunteers support river education and monitoring. Joining is not available in this prototype.</p>
        <button className="x-btn" onClick={() => s.push({ name: "membership" })}>About membership</button></section>
      <button className="x-btn" aria-pressed={s.saved.includes("place-riverbend")} onClick={() => s.toggleSaved("place-riverbend")}><Icon name="bookmark" size={18} /> {s.saved.includes("place-riverbend") ? "Saved place" : "Save place"}</button>
    </Screen>
  );
}

export function Membership() {
  const s = useStore();
  return (
    <Screen>
      <Header title="Membership" onBack />
      <Note>Illustrative placeholder. Membership levels, pricing and sign-up require IRWA content and a backend.</Note>
      <p>Members help fund monitoring, education and events. Everyone can explore and join missions without an account.</p>
      <button className="x-btn x-btn-primary" onClick={() => s.tab("events")}>Browse events instead</button>
    </Screen>
  );
}

const filters = ["All", "Beginner friendly", "Walk", "Learning", "Volunteer", "Training"];
const stateLabel: Record<string, string> = { full: "Full", closed: "Registration closed", past: "Past event" };

export function Events() {
  const s = useStore();
  const f = s.eventFilter;
  const base = s.river === "Ipswich" ? events : [];
  const list = base.filter((e) => f === "All" || (f === "Beginner friendly" ? e.beginner : e.type === f));
  return (
    <Screen>
      <Header title="Events" eyebrow="EXPERIENCE THE RIVER" />
      <SampleBadge />
      <Rail label="Event filters" items={filters.map((x) => ({ id: x, label: x }))} value={f} onChange={s.setEventFilter} />
      {s.river !== "Ipswich" ? (
        <EmptyState title={`No events for ${s.river} River in this prototype.`} />
      ) : list.length === 0 ? (
        <EmptyState title="No upcoming events match these filters." action="Clear filters" onAction={() => s.setEventFilter("All")} />
      ) : (
        <ul className="x-cards" aria-live="polite">{list.map((e) => <EventCard key={e.id} e={e} />)}</ul>
      )}
    </Screen>
  );
}

function EventCard({ e }: { e: EventItem }) {
  const s = useStore();
  const saved = s.savedEvents.includes(e.id);
  const reg = s.registered.includes(e.id);
  return (
    <li className="x-card">
      <div className="x-card-top"><h2>{e.title}</h2>
        <button className="x-circle" aria-pressed={saved} aria-label={saved ? `Remove ${e.title} from saved` : `Save ${e.title}`} onClick={() => s.toggleEvent(e.id)}><Icon name="bookmark" size={20} /></button></div>
      <p className="x-chip-line"><span className="x-chip">{e.type}</span>{e.beginner && <span className="x-chip x-chip-ok">Beginner friendly</span>}
        {stateLabel[e.state] && <span className="x-chip x-chip-warn">{stateLabel[e.state]}</span>}{reg && <span className="x-chip x-chip-ok">Registered ✓</span>}{saved && <span className="x-chip">Saved ✓</span>}</p>
      <dl className="x-facts"><div><dt>When</dt><dd>{e.when}</dd></div><div><dt>Where</dt><dd>{e.where}</dd></div></dl>
      <button className="x-btn" onClick={() => s.push({ name: "event", id: e.id })}>View details</button>
    </li>
  );
}

export function EventDetail({ id }: { id: string }) {
  const s = useStore();
  const e = events.find((x) => x.id === id)!;
  const [stage, setStage] = useState<"view" | "form">("view");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [err, setErr] = useState<{ n?: string; e?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [cal, setCal] = useState(false);
  const reg = s.registered.includes(e.id);
  const saved = s.savedEvents.includes(e.id);
  const canRegister = e.state === "open" || e.state === "error";
  const submit = () => {
    const n = name.trim() ? undefined : "Enter your name so organizers know who to expect.";
    const m = /^\S+@\S+\.\S+$/.test(email) ? undefined : "Enter an email address like name@example.com.";
    if (n || m) return setErr({ n, e: m });
    setErr({}); setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      if (e.state === "error") setErr({ form: "Registration could not be completed. The service did not respond. Your details are still here; please try again." });
      else s.register(e.id);
    }, 900);
  };

  if (reg)
    return (
      <Screen>
        <Header title="Registration complete" onBack />
        <p className="x-chip-line"><span className="x-chip x-chip-ok">Registered ✓</span><StateChip kind="illustrative" /></p>
        <h2>{e.title}</h2>
        <p className="x-muted">{e.when} · {e.where}</p>
        <Note>Prototype only — this does not create a real booking. No confirmation was sent.</Note>
        <div className="x-actions">
          <button className="x-btn x-btn-primary" onClick={() => s.tab("myriver")}>View in My River</button>
          <button className="x-btn" onClick={() => setCal(true)}>Add to calendar</button>
          {cal && <p className="x-muted" role="status">Calendar export is not available in this prototype. The date shown is a sample.</p>}
          <button className="x-btn" onClick={() => s.tab("events")}>Back to events</button>
        </div>
      </Screen>
    );

  return (
    <Screen>
      <Header title={e.title} eyebrow="EVENT" onBack />
      <p className="x-chip-line">{stateLabel[e.state] && <span className="x-chip x-chip-warn">{stateLabel[e.state]}</span>}{saved && <span className="x-chip">Saved ✓</span>}<StateChip kind="illustrative" /></p>
      <p>{e.blurb}</p>
      <dl className="x-facts"><div><dt>When</dt><dd>{e.when}</dd></div><div><dt>Where</dt><dd>{e.where}</dd></div><div><dt>Type</dt><dd>{e.type}</dd></div><div><dt>Beginners</dt><dd>{e.beginner ? "Beginner friendly" : "Some experience helpful"}</dd></div><div><dt>Registration</dt><dd>{e.reg}</dd></div></dl>
      {e.placeId && <button className="x-btn" onClick={() => s.push({ name: "place", id: e.placeId })}>About Riverbend</button>}
      <EventWildlife type={e.type} />
      {e.state === "full" && <Note tone="warn"><strong>This event is full.</strong> You can save it and check for future dates.</Note>}
      {e.state === "closed" && <Note tone="warn"><strong>Registration is closed.</strong> You can save it to follow future dates.</Note>}
      {e.state === "past" && <Note>This event has already happened.</Note>}
      {canRegister && stage === "view" && <button className="x-btn x-btn-primary" onClick={() => setStage("form")}>Register</button>}
      {canRegister && stage === "form" && (
        <form className="x-form" onSubmit={(ev) => { ev.preventDefault(); submit(); }} noValidate>
          <h2>Registration</h2>
          <p className="x-muted">Prototype fields only. Nothing is booked.</p>
          {err.form && <Note tone="error">{err.form}</Note>}
          <label className="x-field">Name<input value={name} onChange={(x) => setName(x.target.value)} aria-invalid={!!err.n} aria-describedby={err.n ? "e-n" : undefined} />{err.n && <small id="e-n" className="x-err">{err.n}</small>}</label>
          <label className="x-field">Email<input type="email" value={email} onChange={(x) => setEmail(x.target.value)} aria-invalid={!!err.e} aria-describedby={err.e ? "e-e" : undefined} />{err.e && <small id="e-e" className="x-err">{err.e}</small>}</label>
          <button className="x-btn x-btn-primary" disabled={busy}>{busy ? "Registering…" : err.form ? "Try again" : "Register (prototype)"}</button>
        </form>
      )}
      <div className="x-actions">
        <button className="x-btn" aria-pressed={saved} onClick={() => s.toggleEvent(e.id)}><Icon name="bookmark" size={18} /> {saved ? "Saved ✓" : "Save event"}</button>
        {saved && <button className="x-btn" onClick={() => s.toggleEvent(e.id)}>Remove from saved</button>}
      </div>
    </Screen>
  );
}
