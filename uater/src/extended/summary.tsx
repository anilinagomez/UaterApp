import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./core";
import { measureName, changeText, changeDir, changeNote, watershedOf, type ConditionId, type Watershed } from "../data/conditions";
import { useShared, useT, type ChangePeriod } from "./shared";
import "./features.css";

/* ---------- Data / Evidence status ---------- */
export type EvidenceKind = "observed" | "observed-old" | "community-pending" | "community-reviewed" | "modeled" | "historical" | "unavailable" | "prototype" | "snapshot";
const icons: Record<EvidenceKind, string> = {
  observed: "check", "observed-old": "clock", "community-pending": "person", "community-reviewed": "person", modeled: "info", historical: "clock", unavailable: "offline", prototype: "info", snapshot: "check",
};

/** One small metadata line for how much to trust, and how fresh, a piece of information is.
 *  Replaces large warning boxes. Use once per component that needs it; a page that is entirely sample data uses one page-level indicator. */
export function EvidenceStatus({ kind, updated = "updated today", days = 5, quiet, text }: { kind: EvidenceKind; updated?: string; days?: number; quiet?: boolean; text?: string }) {
  const t = useT();
  const label = text ??
    (kind === "observed" ? `${t("Observed")} · ${updated}` :
    kind === "observed-old" ? `${t("Observed")} · ${days} ${t("days old")}` :
    kind === "community-pending" ? `${t("Community observation")} · ${t("awaiting review")}` :
    kind === "community-reviewed" ? `${t("Community observation")} · ${t("reviewed")}` :
    kind === "modeled" ? t("Modeled estimate") :
    kind === "historical" ? t("Historical reference") :
    kind === "unavailable" ? t("No connected data") : kind === "snapshot" ? t("Real data snapshot") : t("Illustrative"));
  return <span className={`ev-status ev-${kind} ${quiet ? "ev-quiet" : ""}`}><Icon name={icons[kind]} size={14} />{label}</span>;
}

/* ---------- Summary / What changed ---------- */
type Row = { measure: string; text: string };
const titles: Record<ChangePeriod, string> = { "7d": "Compared with last week", day: "Compared with yesterday", "30d": "Compared with the previous 30 days" };
/** Real differences from the data snapshot. Interpretation stays careful: movement together is not proof of cause. */
function setFor(w: Watershed, p: ChangePeriod): { title: string; rows: Row[]; interp: string; context: string } {
  const ids: ConditionId[] = ["rain", "ground", "river"];
  const rows = ids.map((c) => ({ measure: measureName[c], text: changeText(w, c, p) }));
  const dirs = ids.map((c) => changeDir(w, c, p));
  const interp = dirs.every((d) => d === 0) ? "Measurements are mostly steady."
    : dirs.every((d) => d <= 0) && dirs.some((d) => d < 0) ? "These measurements are moving in the same direction."
    : dirs.every((d) => d >= 0) ? "These measurements are moving in the same direction."
    : "These measurements are moving in different directions.";
  return { title: titles[p], rows, interp, context: changeNote(w, p) };
}

/** Summary / What changed. Not the current condition: how conditions have moved recently.
 *  With `overlay` (Today) the expanded panel floats above a glass scrim instead of pushing layout.
 *  `onMap` / `onDetails` add the two secondary actions (evidence and location) at the bottom of the expanded panel. */
export function WhatChanged({ className = "", overlay = false, onMap, onDetails, river = "Ipswich" }: { className?: string; overlay?: boolean; onMap?: () => void; onDetails?: () => void; river?: string }) {
  const [open, setOpen] = useState(false);
  const [host, setHost] = useState<Element | null>(null);
  const root = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLButtonElement>(null);
  const { changeComparisonPeriod: cp } = useShared();
  const t = useT();
  const set = setFor(watershedOf(river), cp);
  useLayoutEffect(() => { if (overlay) setHost(root.current?.closest(".phone") ?? null); }, [overlay]);
  useEffect(() => {
    if (!open || !overlay) return;
    headRef.current?.focus();
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, overlay]);
  const floating = overlay && !!host;

  const card = (cls: string, isOpen: boolean, ref?: React.Ref<HTMLButtonElement>) => (
    <section className={`wc ${isOpen ? "open" : ""} ${cls}`} aria-label={t("What changed?")}>
      <button ref={ref} className="wc-head" aria-expanded={isOpen} onClick={() => setOpen((v) => !v)}>
        <span className="wc-icon" aria-hidden="true"><Icon name="clock" size={22} /></span>
        <span className="wc-text"><strong>{t("What changed?")}</strong><span className="wc-sub">{isOpen ? t(set.title) : t("Is it getting better or worse?")}</span></span>
        <span className="wc-chev" aria-hidden="true"><Icon name="down" size={20} /></span>
      </button>
      {isOpen && (
        <div className="wc-body">
          <ul>
            {set.rows.map((r) => (<li key={r.measure}><span>{t(r.measure)}</span><b>{r.text}</b></li>))}
          </ul>
          <p className="wc-overall"><strong>{t(set.interp)}</strong><span>{t(set.context)}</span></p>
          <EvidenceStatus kind="snapshot" />
          {(onMap || onDetails) && (
            <div className="wc-links">
              {onDetails && <button onClick={onDetails}><Icon name="chart" size={20} /><span><strong>Technical Details</strong><small>See data, dates, trends, and comparisons</small></span><Icon name="chevron" size={18} /></button>}
              {onMap && <button className="wc-sec" onClick={onMap}><Icon name="map" size={20} /><span><strong>See monitoring locations</strong><small>View where these measurements were collected</small></span><Icon name="chevron" size={18} /></button>}
            </div>
          )}
        </div>
      )}
    </section>
  );

  if (!floating) return <span ref={root} style={{ display: "contents" }}>{card(className, open && !overlay)}</span>;
  return (
    <>
      <span ref={root} style={{ display: "contents" }}>
        <div style={open ? { visibility: "hidden" } : undefined} aria-hidden={open}>{card(className, false)}</div>
      </span>
      {open && createPortal(
        <>
          <div className="wc-scrim" onClick={() => setOpen(false)} aria-hidden="true" />
          {card(`${className} wc-float`, true, headRef)}
        </>, host!)}
    </>
  );
}
