import { useState } from "react";
import { Header, Icon, Note, Rail, Screen, useStore } from "./core";
import { FlowResult, PhotoPlaceholder, ProtoStates, useFlowSubmit } from "./flow";
import { EvidenceStatus } from "./summary";
import { WhyHere } from "./Features";
import { spots } from "./data";
import heronImg from "../assets/heron.png";
import otterImg from "../assets/otter.png";
import troutImg from "../assets/fish-1.png";
import ploverImg from "../assets/plover.png";

/* =====================================================================
   Wildlife illustrations. Dark-blue linework (--stroke-primary), muted natural fills,
   strong silhouettes, no faces or accessories. Birds, otter and fish reuse the existing painted mascot art.
   ===================================================================== */
export type SpeciesId = "heron" | "otter" | "trout" | "dragonfly" | "frog" | "plover" | "mayfly" | "stonefly" | "caddisfly";
export type Group = "Birds" | "Mammals" | "Fish" | "Amphibians" | "Insects";

export const species: Record<SpeciesId, { name: string; group: Group; line: string; img?: string }> = {
  heron: { name: "Great blue heron", group: "Birds", line: "Often stands still in shallow water waiting for fish.", img: heronImg },
  otter: { name: "River otter", group: "Mammals", line: "Look for ripples, tracks, slides, or movement near the bank.", img: otterImg },
  trout: { name: "Trout", group: "Fish", line: "May be easier to notice in clear, cooler stretches of water.", img: troutImg },
  dragonfly: { name: "Dragonfly", group: "Insects", line: "Often active near wetlands and slow-moving water." },
  frog: { name: "Frog", group: "Amphibians", line: "Listen and look near wetland edges and quiet pools." },
  plover: { name: "Plover", group: "Birds", line: "Runs in short bursts along sandy and muddy edges.", img: ploverImg },
  mayfly: { name: "Mayfly", group: "Insects", line: "Often hovers in small groups above the water near evening." },
  stonefly: { name: "Stonefly", group: "Insects", line: "Often found crawling on rocks at the water’s edge." },
  caddisfly: { name: "Caddisfly", group: "Insects", line: "Larvae may build small cases from stones, leaves, or twigs." },
};

const L = { stroke: "var(--stroke-primary)", strokeWidth: 2.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

function Drawing({ id }: { id: SpeciesId }) {
  switch (id) {
    case "frog":
      return (<g {...L}>
        <path d="M16 46Q7 50 11 56L23 54Q27 50 24 46Z" fill="#8fa66a" /><path d="M48 46Q57 50 53 56L41 54Q37 50 40 46Z" fill="#8fa66a" />
        <ellipse cx="32" cy="39" rx="17" ry="13" fill="#9bb07a" /><ellipse cx="32" cy="29" rx="14" ry="10" fill="#9bb07a" />
        <circle cx="24" cy="21" r="5.5" fill="#d6dfae" /><circle cx="40" cy="21" r="5.5" fill="#d6dfae" />
        <circle cx="24" cy="21" r="1.8" fill="var(--stroke-primary)" stroke="none" /><circle cx="40" cy="21" r="1.8" fill="var(--stroke-primary)" stroke="none" />
        <path d="M24 33Q32 37 40 33" fill="none" /></g>);
    case "dragonfly":
      return (<g {...L}>
        <ellipse cx="22" cy="20" rx="14" ry="5" transform="rotate(-18 22 20)" fill="#dceef8" opacity=".95" /><ellipse cx="42" cy="20" rx="14" ry="5" transform="rotate(18 42 20)" fill="#dceef8" opacity=".95" />
        <ellipse cx="23" cy="29" rx="13" ry="4.5" transform="rotate(-8 23 29)" fill="#cfe6f5" opacity=".95" /><ellipse cx="41" cy="29" rx="13" ry="4.5" transform="rotate(8 41 29)" fill="#cfe6f5" opacity=".95" />
        <rect x="29" y="14" width="6" height="40" rx="3" fill="#5f9ea0" /><circle cx="32" cy="12" r="5" fill="#5f9ea0" /></g>);
    case "mayfly":
      return (<g {...L}>
        <path d="M30 30 15 8Q27 5 30 30Z" fill="#dceef8" /><path d="M34 30 49 8Q37 5 34 30Z" fill="#dceef8" /><path d="M30 32 20 36 30 38Z" fill="#cfe6f5" /><path d="M34 32 44 36 34 38Z" fill="#cfe6f5" />
        <path d="M32 44 24 60M32 44 32 62M32 44 40 60" fill="none" />
        <ellipse cx="32" cy="35" rx="4.5" ry="10" fill="#d9b27a" /><circle cx="32" cy="24" r="3.5" fill="#d9b27a" /></g>);
    case "stonefly":
      return (<g {...L}>
        <path d="M30 14 23 4M34 14 41 4M32 50 26 61M32 50 38 61M26 28 19 26M26 35 18 36M26 42 19 46M38 28 45 26M38 35 46 36M38 42 45 46" fill="none" />
        <ellipse cx="32" cy="34" rx="6.5" ry="17" fill="#7b6f63" /><ellipse cx="29" cy="35" rx="3.2" ry="13" fill="#a89f92" /><ellipse cx="35" cy="35" rx="3.2" ry="13" fill="#a89f92" /><circle cx="32" cy="16" r="4.5" fill="#7b6f63" /></g>);
    case "caddisfly":
      return (<g {...L}>
        <path d="M14 36 9 43M19 39 17 47M21 31 15 27" fill="none" />
        <rect x="21" y="23" width="36" height="20" rx="10" fill="#b79f7e" /><circle cx="31" cy="30" r="2.6" fill="#8d7a5c" strokeWidth="1.5" /><circle cx="40" cy="36" r="3" fill="#8d7a5c" strokeWidth="1.5" /><circle cx="48" cy="29" r="2.4" fill="#8d7a5c" strokeWidth="1.5" /><circle cx="29" cy="38" r="2" fill="#8d7a5c" strokeWidth="1.5" />
        <circle cx="17" cy="33" r="5.5" fill="#6e8f5b" /></g>);
    default:
      return null;
  }
}

/** Circular avatar for any species. Text always accompanies it. */
export function WildlifeArt({ id, size = 52 }: { id: SpeciesId; size?: number }) {
  const sp = species[id];
  return (
    <span className="wl-art" style={{ width: size, height: size }} aria-hidden="true">
      {sp.img ? <img src={sp.img} alt="" draggable={false} /> : <svg viewBox="0 0 64 64" width={size} height={size}><Drawing id={id} /></svg>}
    </span>
  );
}

/* =====================================================================
   Places / Wildlife Nearby
   ===================================================================== */
const baseSet: SpeciesId[] = ["heron", "otter", "trout", "dragonfly", "frog"];
const moreSet: SpeciesId[] = [...baseSet, "plover", "mayfly", "caddisfly"]; // 8: expands inline, no new screen
const groups = ["All", "Birds", "Mammals", "Fish", "Amphibians", "Insects"];

export function WildlifeNearby() {
  const [more, setMore] = useState(false);
  const [grp, setGrp] = useState("All");
  const list = (more ? moreSet : baseSet).filter((id) => !more || grp === "All" || species[id].group === grp);
  return (
    <section className="x-block" aria-labelledby="wl-h">
      <h2 id="wl-h">Wildlife you may notice here</h2>
      {more && <Rail label="Wildlife groups" items={groups.map((g) => ({ id: g, label: g }))} value={grp} onChange={setGrp} />}
      {list.length === 0 ? <p className="x-muted">Nothing in this group is listed for this place yet.</p> : (
        <ul className="wl-list">
          {list.map((id) => (
            <li key={id} className="wl-row"><WildlifeArt id={id} /><span><strong>{species[id].name}</strong><span className="wl-line">{species[id].line}</span></span></li>
          ))}
        </ul>
      )}
      <button className="x-btn" aria-expanded={more} onClick={() => { setMore((v) => !v); setGrp("All"); }}>{more ? "Show fewer" : "See more river life →"}</button>
      <p className="ch-helper">General habitat information, not a record of what is here today.</p>
    </section>
  );
}

/** Map sheet: three small icons, no descriptions. */
export function YouMayNotice() {
  const ids: SpeciesId[] = ["heron", "dragonfly", "trout"];
  return (
    <section aria-label="You may notice" className="wl-notice">
      <p className="x-eyebrow">You may notice</p>
      <ul>{ids.map((id) => (<li key={id}><WildlifeArt id={id} size={40} /><span>{species[id].name.replace("Great blue ", "")}</span></li>))}</ul>
    </section>
  );
}

/* =====================================================================
   Places / Today Wildlife (habitat possibilities, never "seen today")
   ===================================================================== */
const possibilities = {
  riverbend: { title: "At Riverbend", items: ["Herons near shallow water", "Dragonflies around wetland edges", "Fish activity near calm pools", "Otters are possible but harder to spot"] },
  insects: { title: "At the water’s edge", items: ["Insects on rocks and plants at the water’s edge", "Small flying insects above calm water", "Case-building larvae in shallow, rocky areas"] },
} as const;
export function TodayWildlife({ place = "riverbend" }: { place?: keyof typeof possibilities }) {
  const p = possibilities[place];
  return (
    <section className="x-block" aria-labelledby={`twl-${place}`}>
      <h2 id={`twl-${place}`}>What might I see today?</h2>
      <p><strong>{p.title}</strong></p>
      <ul className="x-bullets">{p.items.map((i) => <li key={i}>{i}</li>)}</ul>
      <p className="ch-helper">Common possibilities for this habitat</p>
    </section>
  );
}

/** Events: only for nature walks and learning sessions. */
export function EventWildlife({ type }: { type: string }) {
  if (type !== "Walk" && type !== "Learning") return null;
  const items = type === "Walk" ? ["herons", "dragonflies", "frogs", "riverbank plants"] : ["aquatic insects", "fish", "frogs"];
  return (
    <section className="x-block" aria-labelledby="ev-notice">
      <h2 id="ev-notice">What you may notice</h2>
      <p className="x-muted">You may encounter:</p>
      <ul className="x-bullets">{items.map((i) => <li key={i}>{i}</li>)}</ul>
      <p className="ch-helper">Common possibilities for this habitat. Nothing is guaranteed.</p>
    </section>
  );
}

/* =====================================================================
   Ecology / River Life Context
   ===================================================================== */
export type LifeKind = "lowflow" | "groundwater" | "wetland" | "river";
const lifeText: Record<LifeKind, string> = {
  lowflow: "Shallow water can reduce available habitat for fish and aquatic insects.",
  groundwater: "Groundwater can help keep parts of the river flowing between rainfall events.",
  wetland: "Wetland edges provide habitat for frogs, dragonflies, birds, and other wildlife.",
  river: "Flowing water provides habitat for fish, insects, and other river life.",
};
const lifeArt: Record<LifeKind, SpeciesId> = { lowflow: "trout", groundwater: "trout", wetland: "frog", river: "dragonfly" };

/** Pure text version, safe on Today (no router). */
export function RiverLifeText({ kind }: { kind: LifeKind }) {
  return (
    <div className="rl">
      <WildlifeArt id={lifeArt[kind]} size={40} />
      <div><h3>River life</h3><p>{lifeText[kind]}</p></div>
    </div>
  );
}
export function RiverLife({ kind, link }: { kind: LifeKind; link?: boolean }) {
  const s = useStore();
  return (
    <section className="x-block rl-block" aria-label="River life">
      <RiverLifeText kind={kind} />
      {link && <button className="x-btn rl-link" onClick={() => s.push({ name: "learn", id: "lowflow" })}>Learn how flow affects habitat →</button>}
    </section>
  );
}

/* =====================================================================
   Mission / Look For
   ===================================================================== */
const lookFor: Record<string, [string, string][]> = {
  "low-flow": [["exposed riverbed", "map"], ["isolated shallow pools", "river"], ["visible algae", "leaf"], ["erosion", "alert"], ["fish activity", "eye"], ["insects near the water", "eye"], ["unusual odors or discoloration", "info"]],
  "river-insects": [["fish near calm pools", "eye"], ["frogs or dragonflies at wetland edges", "eye"], ["birds along the bank", "eye"], ["visible algae", "leaf"]],
};
export function LookFor({ missionId }: { missionId: string }) {
  const items = lookFor[missionId];
  if (!items) return null;
  return (
    <section className="lf" aria-labelledby="lf-h">
      <h2 id="lf-h">While you’re here, also look for</h2>
      <ul>{items.map(([t, ic]) => (<li key={t}><Icon name={ic} size={18} /> {t}</li>))}</ul>
      <p className="ch-helper">Optional. Nothing here is required to submit.</p>
    </section>
  );
}

/* =====================================================================
   Mission: Look for river insects
   ===================================================================== */
const groupsList: { id: SpeciesId; helper: string }[] = [
  { id: "mayfly", helper: "Usually has broad clear wings and long tail-like filaments." },
  { id: "stonefly", helper: "Often dark-colored with two tail-like projections." },
  { id: "caddisfly", helper: "Larvae may build small cases from stones, leaves, or twigs." },
];
const extras = ["Other insect", "I’m not sure", "None observed"];
const EVIDENCE = "Community observation · not an official water-quality test";
const stepNames = ["Choose location", "Look carefully", "Which did you notice?", "Optional evidence", "Review and submit"];

export function InsectMission() {
  const s = useStore();
  const needs = spots.filter((p) => p.kind === "need" && s.river === "Ipswich");
  const [step, setStep] = useState(0);
  const [place, setPlace] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [photo, setPhoto] = useState(false);
  const [err, setErr] = useState("");
  const placeName = needs.find((p) => p.id === place)?.name ?? "";
  const groupsText = picked.join(" + ");
  const f = useFlowSubmit((status) => ({
    id: `obs-${Date.now()}`, placeId: place, placeName, when: "Just now (prototype)", level: groupsText, flags: [], notes: "", photo, status,
    kind: "riverwatch", mission: "Look for river insects", obsType: "River insect observation",
    extra: [["Observed groups", groupsText], ["Photo", photo ? "Attached" : "None"]],
  }), "Ready for review");
  const result = FlowResult({
    f, doneTitle: "Observation received", doneCopy: "Thank you. Your observation adds community information about river habitat.", kindLabel: EVIDENCE,
    actions: (<>
      <button className="x-btn x-btn-primary" onClick={() => s.push({ name: "obs", id: f.done!.id })}>View my observation</button>
      <button className="x-btn" onClick={() => s.tab("contribute")}>Back to Community Missions</button>
      <button className="x-btn" onClick={() => s.tab("myriver")}>Go to My River</button>
    </>),
  });
  if (result) return result;

  const toggle = (x: string) => {
    setErr("");
    setPicked((cur) => {
      if (cur.includes(x)) return cur.filter((y) => y !== x);
      const exclusive = x === "I’m not sure" || x === "None observed";
      if (exclusive) return [x];
      return [...cur.filter((y) => y !== "I’m not sure" && y !== "None observed"), x];
    });
  };
  const next = () => {
    if (step === 0 && !place) return setErr("Choose a location from the list.");
    if (step === 2 && picked.length === 0) return setErr("Choose at least one option. “I’m not sure” and “None observed” are fine answers.");
    setErr(""); setStep(step + 1);
  };
  return (
    <Screen nav={false}>
      <Header title="Look for river insects" eyebrow={`${step + 1} OF 5 · ${stepNames[step].toUpperCase()}`}
        onBack />
      <ol className="x-progress" aria-label="Progress">
        {stepNames.map((n, i) => (<li key={n} className={i < step ? "done" : i === step ? "now" : ""} aria-current={i === step ? "step" : undefined}><span className="x-sr">{n}</span></li>))}
      </ol>
      <p className="ev-line"><EvidenceStatus kind="community-pending" text={EVIDENCE} /></p>

      {step === 0 && (
        <section className="x-block">
          <h2>Choose location</h2>
          <p>Some aquatic insects are more sensitive to changing water conditions than others. Seeing which groups are present can provide useful community observations about river habitat.</p>
          <div role="radiogroup" aria-label="Mission locations" className="x-options">
            {needs.map((p) => (<button key={p.id} role="radio" aria-checked={place === p.id} className={`x-option ${place === p.id ? "on" : ""}`} onClick={() => { setPlace(p.id); setErr(""); }}><span className="x-radio" aria-hidden="true" /><span><strong>{p.name}</strong><span className="x-muted">{p.context}</span></span></button>))}
          </div>
          {place && <WhyHere spotId={place} />}
          <p className="ch-helper">Illustrative mission locations.</p>
        </section>
      )}
      {step === 1 && (
        <section className="x-block">
          <h2>Look carefully</h2>
          <p>Look around the water’s edge, shallow areas, rocks, and vegetation. Do not enter unsafe water.</p>
          <ul className="x-bullets"><li>Stay on public or permitted access areas.</li><li>Do not climb unstable banks.</li><li>Take your time. Seeing nothing is a useful answer too.</li></ul>
        </section>
      )}
      {step === 2 && (
        <section className="x-block">
          <h2>Which did you notice?</h2>
          <p className="x-muted">Choose all that apply. You do not need to identify anything exactly.</p>
          <div role="group" aria-label="Insect groups" className="x-options">
            {groupsList.map((g) => { const nm = species[g.id].name; const on = picked.includes(nm); return (
              <button key={g.id} role="checkbox" aria-checked={on} className={`x-option ${on ? "on" : ""}`} onClick={() => toggle(nm)}>
                <span className="x-box" aria-hidden="true">{on ? "✓" : ""}</span><WildlifeArt id={g.id} size={48} /><span><strong>{nm}</strong><span className="x-muted">{g.helper}</span></span>
              </button>); })}
            {extras.map((x) => { const on = picked.includes(x); return (
              <button key={x} role="checkbox" aria-checked={on} className={`x-option ${on ? "on" : ""}`} onClick={() => toggle(x)}><span className="x-box" aria-hidden="true">{on ? "✓" : ""}</span><strong>{x}</strong></button>); })}
          </div>
        </section>
      )}
      {step === 3 && (
        <section className="x-block">
          <h2>Add a photo <span className="x-muted">(optional)</span></h2>
          <p>A clear photo can help reviewers understand the observation.</p>
          <div className={`x-photo ${photo ? "has" : ""}`}>{photo ? <><PhotoPlaceholder /><span>Illustrative photo placeholder</span></> : <><Icon name="camera" size={36} /><span>No photo yet</span></>}</div>
          <div className="x-actions">
            <button className="x-btn" onClick={() => setPhoto(!photo)}>{photo ? "Remove photo" : "Add a photo"}</button>
          </div>
        </section>
      )}
      {step === 4 && (
        <section className="x-block">
          <h2>Review your observation</h2>
          <dl className="x-review">
            <div><dt>Location</dt><dd>{placeName}</dd></div>
            <div><dt>Date</dt><dd>Just now (prototype)</dd></div>
            <div><dt>Observed groups</dt><dd>{groupsText}</dd></div>
            <div><dt>Photo</dt><dd>{photo ? "Attached" : "No photo"}</dd></div>
          </dl>
          <p className="ev-line"><EvidenceStatus kind="community-pending" /></p>
          <Note>This is a community observation. It is not a formal scientific assessment and does not say whether water is healthy or safe.</Note>
        </section>
      )}
      {err && <Note tone="error">{err}</Note>}
      <div className="x-actions x-sticky">
        {step < 4 ? <button className="x-btn x-btn-primary" onClick={next}>{step === 3 && !photo ? "Skip photo and continue" : "Continue"}</button> : <button className="x-btn x-btn-primary" onClick={f.submit}>Submit observation</button>}
        {step > 0 ? <button className="x-btn" onClick={() => setStep(step - 1)}>Back</button> : <button className="x-btn" onClick={s.back}>Cancel</button>}
      </div>
      <ProtoStates camera={false} />
    </Screen>
  );
}
