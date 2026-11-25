import { useState, type KeyboardEvent } from "react";
import otterBadge from "../assets/otter.png";
import ploverBadge from "../assets/plover.png";
import waterTexture from "../assets/water-gray.jpg";
import { wordmarkPath } from "./uaterWordmark";
import { Icon } from "../design-system/icons";
import "./onboarding.css";

export type River = "Ipswich" | "Parker";

/** River identity: Ipswich River = otter, Parker River = piping plover. The badge art already includes its ring. */
export function RiverAvatar({ river, size = 64 }: { river: string; size?: number }) {
  return (
    <span className="river-avatar" style={{ width: size, height: size, flexBasis: size }} aria-hidden="true">
      <img src={river === "Parker" ? ploverBadge : otterBadge} alt="" width={size - 4} height={size - 4} />
    </span>
  );
}
export const rivers: { id: River; name: string; sub: string; mascot: string }[] = [
  { id: "Ipswich", name: "Ipswich River", sub: "Ipswich River watershed", mascot: "Otter" },
  { id: "Parker", name: "Parker River", sub: "Parker River watershed", mascot: "Piping plover" },
];

/** Wave band: 120-unit wavelength, 2760 wide, so a 240-unit drift loops seamlessly. */
const wave = (y: number, amp: number, bottom?: number) => `M0 ${y} q60 ${-amp} 120 0${" t120 0".repeat(22)}${bottom === undefined ? "" : ` V${bottom} H0Z`}`;
const markT = "translate(40 85) scale(0.4941)";

/** Animated Uater wordmark on a 920 x 400 canvas (spray wordmark). Water rises from the lower left on a tilted surface,
 *  levels out, then the sprayed tops fade to vapor. 13.5 seconds per loop. */
function Logo() {
  return (
    <svg className="uw" viewBox="0 0 920 400" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <clipPath id="uwClip"><path d={wordmarkPath} transform={markT} clipRule="evenodd" /></clipPath>
        <linearGradient id="uwFade" gradientUnits="userSpaceOnUse" x1="0" y1="40" x2="0" y2="207">
          <stop offset="0" stopColor="#000" stopOpacity=".55" />
          <stop offset=".27" stopColor="#000" stopOpacity=".55" />
          <stop offset=".63" stopColor="#000" stopOpacity=".25" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <mask id="uwMask" maskUnits="userSpaceOnUse" x="0" y="0" width="920" height="400">
          <rect width="920" height="400" fill="#fff" />
          <rect className="uw-vapor" x="0" y="40" width="920" height="167" fill="url(#uwFade)" />
        </mask>
      </defs>
      <g mask="url(#uwMask)">
        <path d={wordmarkPath} transform={markT} fill="#4A90C2" opacity=".2" fillRule="evenodd" />
        <g clipPath="url(#uwClip)">
          <g className="uw-rise">
            <g transform="translate(0 -18)"><g className="uw-back"><path d={wave(12, 14, 26)} fill="#7FB4DA" /></g></g>
            <rect x="-300" y="6" width="2760" height="900" fill="#4A90C2" />
            <g transform="translate(0 -18)">
              <g className="uw-front">
                <path d={wave(20, 12, 34)} fill="#4A90C2" />
                <path d={wave(20, 12, 34)} fill="#5B9BC5" opacity=".6" transform="translate(0 -1)" />
                <path d={wave(38, 10).replace("M0", "M0")} fill="none" stroke="#CFE6F5" strokeWidth="4" strokeLinecap="round" opacity=".85" />
                <path d={wave(54, 10).replace("M0", "M40")} fill="none" stroke="#CFE6F5" strokeWidth="3" strokeLinecap="round" opacity=".7" />
              </g>
            </g>
            <image href={waterTexture} x="-300" y="8" width="2760" height="900" preserveAspectRatio="none" opacity=".3" style={{ mixBlendMode: "soft-light" }} />
          </g>
        </g>
      </g>
    </svg>
  );
}

function Check({ on }: { on: boolean }) {
  return (
    <span className={`onb-check ${on ? "on" : ""}`} aria-hidden="true">
      {on && <Icon name="check" size={18} tone="inverse" />}
    </span>
  );
}

export default function Onboarding({ initial, onContinue, showNote = true }: { initial: River | null; onContinue: (r: River) => void; showNote?: boolean }) {
  const [river, setRiver] = useState<River | null>(initial);
  const [error, setError] = useState(false);
  const choose = (r: River) => { setRiver(r); setError(false); };
  const onKey = (e: KeyboardEvent) => {
    if (!["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"].includes(e.key)) return;
    e.preventDefault();
    const i = river ? rivers.findIndex((x) => x.id === river) : -1;
    const dir = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
    const next = rivers[(i + dir + rivers.length) % rivers.length];
    choose(next.id);
    (e.currentTarget.querySelector(`[data-river="${next.id}"]`) as HTMLElement | null)?.focus();
  };

  return (
    <main className="onb">
      <div className="onb-content">
        <div className="onb-logo" role="img" aria-label="Uater">
          <Logo />
        </div>

        <header className="onb-heading">
          <span className="onb-tag">Welcome</span>
          <h1 className="onb-title">Choose your river</h1>
          <p className="onb-body">Select the river closest to you. We’ll use it to show local rainfall, river flow, and groundwater conditions.</p>
        </header>

        <div className="onb-options" role="radiogroup" aria-label="Choose your river" onKeyDown={onKey}>
          {rivers.map((r, i) => {
            const on = river === r.id;
            return (
              <button key={r.id} data-river={r.id} role="radio" aria-checked={on} tabIndex={on || (!river && i === 0) ? 0 : -1}
                className={`onb-card ${on ? "selected" : ""}`} aria-label={`${r.name}, ${r.sub}, ${on ? "selected" : "not selected"}`}
                onClick={() => choose(r.id)}>
                <RiverAvatar river={r.id} />
                <span className="onb-card-text"><span className="onb-card-name">{r.name}</span><span className="onb-card-sub">{r.sub}</span></span>
                <Check on={on} />
              </button>
            );
          })}
        </div>

        <div className="onb-actions">
          <button className={`onb-continue ${river ? "chosen" : ""}`} aria-disabled={!river} aria-describedby={error ? "onb-error" : undefined}
            onClick={() => (river ? onContinue(river) : setError(true))}>
            {river ? "Continue →" : "Continue"}
          </button>
          {error && !river && <p id="onb-error" className="onb-error" role="alert">Choose Ipswich River or Parker River to continue.</p>}
          <p className="onb-helper">You can change your river anytime in My River.</p>
          {showNote && <p className="onb-note">Prototype: rainfall, river flow and groundwater use a real data snapshot for both rivers. Everything else is illustrative.</p>}
        </div>
      </div>
    </main>
  );
}
