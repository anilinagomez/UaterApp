import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import painting from "../assets/wj-painting.jpg";
import { arrowData, hintDots, hitPaths } from "./wjData";
import "./waterJourney.css";

/** Water Journey: the rain-free painting is the interface. Tap a part and only that connection lights up. */
export type JourneyState = "none" | "rain" | "runoff" | "soil" | "ground" | "river" | "estuary" | "evap";
type Part = Exclude<JourneyState, "none">;

const region: Record<Part, { id: keyof typeof hitPaths; label: string; stroke?: number }> = {
  rain: { id: "hit-rain", label: "Rainfall" },
  runoff: { id: "hit-runoff", label: "Runoff", stroke: 110 },
  soil: { id: "hit-soil", label: "Soil" },
  ground: { id: "hit-groundwater", label: "Groundwater" },
  river: { id: "hit-river", label: "River flow" },
  estuary: { id: "hit-estuary", label: "Estuary" },
  evap: { id: "hit-evap-trees", label: "Evapotranspiration" },
};
// Stack order, bottom to top, so small shapes stay tappable.
const stack: Part[] = ["soil", "ground", "river", "estuary", "runoff", "evap", "rain"];

const arrowsFor: Record<JourneyState, string[]> = {
  none: [],
  rain: ["arrow-rain-soil", "arrow-rain-runoff"],
  runoff: ["arrow-rain-runoff"],
  soil: ["arrow-rain-soil", "arrow-soil-groundwater"],
  ground: ["arrow-soil-groundwater", "arrow-groundwater-river"],
  river: ["arrow-rain-runoff", "arrow-groundwater-river", "arrow-river-estuary"],
  estuary: ["arrow-river-estuary"],
  evap: ["arrow-evap-left", "arrow-evap-right"],
};

const labelToState: Record<string, Part> = {
  Rainfall: "rain", Runoff: "runoff", Soil: "soil", Groundwater: "ground", "River flow": "river", Estuary: "estuary", Evapotranspiration: "evap",
};

const copy: Record<JourneyState, { dot: string; title: string; body: string; chains: string[][]; delay?: string }> = {
  none: { dot: "transparent", title: "One watershed, many parts", body: "Tap the rain, the soil, the layer underground, the river, the estuary, or the trees to see how they connect.", chains: [] },
  rain: { dot: "#9CC8E8", title: "Rainfall", body: "Rain is where the journey begins. Some of it soaks into the ground, and some runs off over the surface.", chains: [["Rainfall", "Soil"], ["Rainfall", "Runoff"]] },
  runoff: { dot: "#F2E3B8", title: "Runoff", body: "Water that can\u2019t soak in runs over the surface and reaches the river quickly.", chains: [["Rainfall", "Runoff", "River flow"]], delay: "Delay: minutes to hours." },
  soil: { dot: "#C9772E", title: "Soil", body: "Soil soaks up rain, holds some for plants, and passes the rest down toward groundwater.", chains: [["Rainfall", "Soil", "Groundwater"]], delay: "Delay: hours to days." },
  ground: { dot: "#7FB4DA", title: "Groundwater", body: "Water stored underground can slowly feed rivers between storms.", chains: [["Soil", "Groundwater", "River flow"]], delay: "Delay: weeks to months." },
  river: { dot: "#4A90C2", title: "River flow", body: "River flow adds up quick runoff and slow groundwater. After rain it rises fast, and groundwater keeps it going when the rain stops.", chains: [["Runoff", "River flow", "Estuary"], ["Groundwater", "River flow"]], delay: "Delay: hours after rain, longer from groundwater." },
  estuary: { dot: "#7FB4DA", title: "Estuary", body: "Where the river meets the sea, fresh and salt water mix. What the river carries ends up here.", chains: [["River flow", "Estuary"]] },
  evap: { dot: "#F59A23", title: "Evapotranspiration", body: "Plants and warm soil send water back into the air. It forms clouds, and later falls again as rain.", chains: [["Soil", "Evapotranspiration", "Rainfall"]] },
};
const tour: Part[] = ["rain", "soil", "ground", "river", "estuary", "evap"];

/** Rain streaks: 13 columns x 19px, rows 26.5px apart (x 2.413 to source px), odd rows offset, small deterministic jitter. */
function useStreaks() {
  return useMemo(() => {
    const k = 1 / 0.4144;
    const out: { x: number; y: number }[] = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
    for (let r = -1; r < 14; r++) for (let c = 0; c < 13; c++) {
      out.push({ x: (c * 19 + (r % 2 ? 9.5 : 0)) * k + 10 + rnd() * 5, y: 253 + r * 26.5 * k + rnd() * 5 });
    }
    return out;
  }, []);
}
const sparkles = Array.from({ length: 22 }, (_, i) => {
  const a = (i * 9301 + 49297) % 233280 / 233280, b = (i * 7919 + 1237) % 104729 / 104729;
  return { x: 30 + a * 580, y: 1030 + b * 140, r: 2.9 + ((i * 37) % 10) / 10 * 2.1, g: i % 2 };
});

export function WaterJourneyScene({ initial = "none", dark = false, className = "" }: { initial?: JourneyState; dark?: boolean; className?: string }) {
  const [sel, setSel] = useState<JourneyState>(initial);
  const [touched, setTouched] = useState(initial !== "none");
  const [touring, setTouring] = useState(false);
  const last = useRef<Part>("rain");
  if (sel !== "none") last.current = sel;
  const streaks = useStreaks();

  useEffect(() => {
    if (!touring) return;
    const id = window.setTimeout(() => {
      setSel((cur) => tour[(tour.indexOf(cur as Part) + 1) % tour.length]);
    }, 4800);
    return () => window.clearTimeout(id);
  }, [touring, sel]);

  const choose = (s: JourneyState) => { setTouring(false); setTouched(true); setSel(s); };
  const tap = (p: Part) => choose(sel === p ? "none" : p);
  const key = (p: Part) => (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(p); } };
  const shown = last.current;
  const sh = region[shown];
  const c = copy[sel];
  const isLine = !!sh.stroke;
  const hitD = hitPaths[sh.id];

  return (
    <section className={`wjs ${dark ? "wj-dark" : ""} ${className}`} aria-label="Water Journey">
      <div className="wjs-scene">
        <img src={painting} alt="" draggable={false} />
        <div className="wjs-fade" aria-hidden="true" />
        <svg viewBox="0 0 941 1300" role="group" aria-label="Watershed painting. Choose a part to see how water connects.">
          <defs>
            <clipPath id="wjRain"><path d={hitPaths["hit-rain"]} /></clipPath>
            <clipPath id="wjRiver"><path d={hitPaths["hit-river"]} /></clipPath>
            <clipPath id="wjEst"><path d={hitPaths["hit-estuary"]} /></clipPath>
            <clipPath id="wjGw"><path d={hitPaths["hit-groundwater"]} /></clipPath>
            <linearGradient id="wjRainFade" gradientUnits="userSpaceOnUse" x1="0" y1="331" x2="0" y2="640">
              <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".14" stopColor="#fff" /><stop offset=".82" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <mask id="wjRainMask" maskUnits="userSpaceOnUse" x="0" y="300" width="700" height="380"><rect x="0" y="331" width="700" height="309" fill="url(#wjRainFade)" /></mask>
            <linearGradient id="wjGlint" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".45" stopColor="#fff" stopOpacity=".7" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
            <mask id="wjVeilMask" maskUnits="userSpaceOnUse" x="0" y="0" width="941" height="1300">
              <rect width="941" height="1300" fill="#fff" />
              {isLine ? <path d={hitD} fill="none" stroke="#000" strokeWidth={sh.stroke} strokeLinecap="round" /> : <path d={hitD} fill="#000" />}
            </mask>
          </defs>

          {/* Ambient motion */}
          <g className="wj-amb" clipPath="url(#wjRain)">
            <g mask="url(#wjRainMask)"><g className="wj-rain">
              {streaks.map((s, i) => <line key={i} x1={s.x} y1={s.y} x2={s.x - 15} y2={s.y + 37.9} stroke="#3F86BE" strokeOpacity=".9" strokeWidth="5" strokeLinecap="round" />)}
            </g></g>
          </g>
          <g className="wj-amb" clipPath="url(#wjRiver)">
            <g className="wj-glint"><g transform="rotate(35)"><rect x="-24" y="-85" width="48" height="170" fill="url(#wjGlint)" /><rect x="-60" y="-85" width="22" height="170" fill="url(#wjGlint)" opacity=".6" /></g></g>
          </g>
          <g className="wj-amb" clipPath="url(#wjEst)">
            <g className="wj-waves" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="4.6" strokeLinecap="round">
              {[999, 1050, 1100, 1151].map((y) => <path key={y} d={`M560 ${y} q19.9 -10 39.8 0${" t39.8 0".repeat(10)}`} />)}
            </g>
          </g>
          <g className="wj-amb" clipPath="url(#wjGw)" fill="#fff">
            {sparkles.map((s, i) => <circle key={i} className={s.g ? "wj-spark wj-spark-b" : "wj-spark"} cx={s.x} cy={s.y} r={s.r} />)}
          </g>

          {/* State: veil, highlight, arrows. Never intercepts taps. */}
          <g pointerEvents="none">
            <rect className="wj-veil" width="941" height="1300" mask="url(#wjVeilMask)" style={{ opacity: sel === "none" ? 0 : 0.5 }} />
            {isLine
              ? <path className="wj-hl" d={hitD} fill="none" stroke="#fff" strokeWidth="63" strokeLinecap="round" style={{ opacity: sel === "none" ? 0 : 0.55 }} />
              : <path className="wj-hl" d={hitD} fill="none" stroke="#fff" strokeWidth="6" strokeDasharray="18 14" style={{ opacity: sel === "none" ? 0 : 1 }} />}
            {Object.entries(arrowData).map(([id, a]) => {
              const idx = arrowsFor[sel].indexOf(id);
              return (
                <g key={id} className="wj-arrow" style={{ opacity: idx >= 0 ? 1 : 0, transitionDelay: idx > 0 ? "250ms" : "0ms" }}>
                  <path d={a.d} fill="none" stroke="#fff" strokeWidth="17" strokeLinecap="round" />
                  <path d={a.d} fill="none" stroke={a.color} strokeWidth="9" strokeLinecap="round" />
                  <polygon points={a.pts} fill={a.color} stroke="#fff" strokeWidth="7" strokeLinejoin="round" paintOrder="stroke" />
                </g>
              );
            })}
          </g>

          {/* Tap hints, gone after the first tap */}
          {!touched && (
            <g pointerEvents="none">
              {hintDots.map(([id, x, y]) => (
                <g key={id} transform={`translate(${x} ${y})`}>
                  <circle className="wj-ring" r="26" fill="none" stroke="#fff" strokeWidth="5" />
                  <circle r="12" fill="#fff" stroke="#123F4A" strokeWidth="5" />
                </g>
              ))}
            </g>
          )}

          {/* Hotspots (1% fill so they register taps) */}
          {stack.map((p) => {
            const r = region[p];
            const common = { className: "wj-hit", role: "button", tabIndex: 0, "aria-label": r.label, "aria-pressed": sel === p, onClick: () => tap(p), onKeyDown: key(p) } as const;
            return r.stroke
              ? <path key={p} {...common} d={hitPaths[r.id]} fill="none" stroke="#fff" strokeOpacity=".01" strokeWidth={r.stroke} strokeLinecap="round" pointerEvents="stroke" />
              : <path key={p} {...common} d={hitPaths[r.id]} fill="#fff" fillOpacity=".01" />;
          })}
        </svg>
      </div>

      <div className="wjs-card" aria-live="polite">
        <div className="wjs-kicker">
          {sel !== "none" && <span className="wjs-dot" style={{ background: c.dot }} />}
          <span>{sel === "none" ? "Start here" : "You tapped"}</span>
        </div>
        <h2 className="wjs-title">{c.title}</h2>
        <p className="wjs-body">{c.body}</p>
        {c.chains.map((row, i) => (
          <div className="wjs-chain" key={i}>
            {row.map((label, j) => (
              <span key={label + j} className="wjs-chain-item">
                {j > 0 && <span className="wjs-arrow" aria-hidden="true">{"\u2192"}</span>}
                <button className={`wjs-chip ${labelToState[label] === sel ? "current" : ""}`} aria-current={labelToState[label] === sel ? "true" : undefined} onClick={() => choose(labelToState[label])}>{label}</button>
              </span>
            ))}
          </div>
        ))}
        {c.delay && <p className="wjs-delay">{c.delay}</p>}
        <div className="wjs-buttons">
          <button className="wjs-btn primary" onClick={() => { if (touring) { setTouring(false); } else { setTouched(true); setSel("rain"); setTouring(true); } }}>{touring ? "Pause" : "Follow the water"}</button>
          {sel !== "none" && <button className="wjs-btn" onClick={() => choose("none")}>Show whole watershed</button>}
        </div>
      </div>
    </section>
  );
}

export function WhyItMatters() {
  return (
    <section className="wjs-why">
      <h2>Why it matters</h2>
      <p>A change in one part of the watershed can show up in another, often with a delay. Rainfall, groundwater, and river flow are not three separate measurements. They are three views of the same water.</p>
      <p className="wjs-caution">Conditions occurring at the same time do not necessarily mean one caused the other.</p>
    </section>
  );
}
