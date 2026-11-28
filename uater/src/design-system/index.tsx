import { useT } from "../extended/shared";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import grainUrl from "../assets/grain.png";
import heronArt from "../assets/heron.png";
import fish1 from "../assets/fish-1.png";
import fish2 from "../assets/fish-2.png";
import fish3 from "../assets/fish-3.png";
import "./tokens.css";
import "./design-system.css";
export * from "./charts";
export * from "./projects";

/* ---------- Icons and markers come from the single icon system ---------- */
import { Icon, Marker, type MarkerKind } from "./icons";
export { Icon, Marker };
export type { MarkerKind, IconName, MarkerState } from "./icons";
export const DsIcon = Icon;

/* ---------- Components ---------- */
export function Button({ variant = "primary", className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "warm" | "quiet" }) {
  return <button className={`ds-btn ds-btn-${variant} ${className}`} {...p} />;
}
export function Chip({ selected, className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return <button className={`ds-chip ${selected ? "selected" : ""} ${className}`} aria-pressed={selected} {...p} />;
}
export function Toggle({ value, onChange, labels = ["Map", "List"] }: { value: 0 | 1; onChange: (v: 0 | 1) => void; labels?: [string, string] }) {
  return (
    <div className="ds-toggle" role="group">
      {labels.map((l, i) => (
        <button key={l} aria-pressed={value === i} onClick={() => onChange(i as 0 | 1)}>{l}</button>
      ))}
    </div>
  );
}
export function Card({ title, caption, children }: { title?: string; caption?: string; children?: ReactNode }) {
  return (
    <div className="ds-card">
      {title && <h3 className="t-title-md">{title}</h3>}
      {caption && <p className="t-caption">{caption}</p>}
      {children}
    </div>
  );
}
export function PercentNumber({ value, word, tone }: { value: number; word: string; tone: "rain" | "river" | "ground" }) {
  return (
    <div className="ds-percent">
      <div className="t-number-xl" style={{ color: `var(--${tone})` }}>{Math.round(value)}%</div>
      <div className="ds-percent-word">{word}</div>
    </div>
  );
}

export type StatusState = "below" | "typical";
const statusLabel: Record<StatusState, string> = { below: "Below typical", typical: "Typical" };
export function Status({ state, className = "" }: { state: StatusState; className?: string }) {
  return <span className={`ds-status ds-status-${state} ${className}`}>{statusLabel[state]}</span>;
}

export type MarkerType = "gauge" | "well" | "sample" | "issue" | "project" | "place";
const legacyMarker: Record<MarkerType, MarkerKind> = { gauge: "river", well: "ground", sample: "need", issue: "observation", project: "project", place: "place" };
export function MapMarker({ type, size = 26 }: { type: MarkerType; size?: number }) {
  return <Marker kind={legacyMarker[type]} size={size} />;
}

export type NavKey = "Today" | "Explore" | "Contribute" | "Events" | "My River";
const navItems: { label: NavKey; icon: string }[] = [
  { label: "Today", icon: "today" },
  { label: "Explore", icon: "explore" },
  { label: "Contribute", icon: "contribute" },
  { label: "Events", icon: "events" },
  { label: "My River", icon: "myriver" },
];
export function BottomNav({ active, onSelect }: { active?: NavKey; onSelect: (l: NavKey) => void }) {
  const t = useT();
  return (
    <nav className="ds-nav" aria-label="Main navigation">
      {navItems.map((i) => (
        <button key={i.label} className={`${active === i.label ? "active" : ""} ${i.label === "Contribute" ? "central" : ""}`} aria-current={active === i.label ? "page" : undefined} onClick={() => onSelect(i.label)}>
          {i.label === "Contribute" ? <span className="ds-disc"><DsIcon name={i.icon} size={28} /></span> : <DsIcon name={i.icon} />}
          <span>{t(i.label)}</span>
        </button>
      ))}
    </nav>
  );
}

/* ---------- Grain overlay and characters ---------- */
export function GrainOverlay() {
  return <div className="ds-grain" aria-hidden="true" data-name="Grain overlay" />;
}
const fishArt = { 1: fish1, 2: fish2, 3: fish3 } as const;
export function Heron({ width = 100 }: { width?: number }) {
  return <img src={heronArt} width={width} alt="" />;
}
export function Fish({ variant = 1, width = 75, flip = false }: { variant?: 1 | 2 | 3; width?: number; flip?: boolean }) {
  return <img src={fishArt[variant]} width={width} alt="" style={{ transform: flip ? "scaleX(-1)" : undefined }} />;
}
export { grainUrl };
