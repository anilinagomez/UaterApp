import { useEffect, useRef, useState } from "react";
import { RiverAvatar, rivers, type River } from "./Onboarding";

/** Header / Watershed Selector. Lightweight text control, centered in the top row, that shows the current river everywhere.
 *  Opens the shared Switch River sheet. No mascot, no card. */
export function WatershedSelector({ river, open, onOpen }: { river: string; open?: boolean; onOpen: () => void }) {
  return (
    <button className="ws-sel" aria-haspopup="dialog" aria-expanded={!!open} aria-label={`Switch river. Current river: ${river} River`} onClick={onOpen}>
      <span>{river} River</span>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </button>
  );
}

/** River Option / Selected and River Option / Unselected. */
export function RiverOption({ id, name, selected, current, onSelect }: { id: River; name: string; selected: boolean; current: boolean; onSelect: () => void }) {
  return (
    <button data-river={id} role="radio" aria-checked={selected} tabIndex={selected ? 0 : -1} className={`rs-row ${selected ? "on" : ""}`} onClick={onSelect}
      aria-label={`${name} watershed${current ? ", current" : ""}`}>
      <RiverAvatar river={id} size={42} />
      <span className="rs-text"><strong>{name} watershed</strong></span>
      <span className={`rs-radio ${selected ? "on" : ""}`} aria-hidden="true" />
    </button>
  );
}

/** Switch River / Bottom Sheet. The single river-switching interaction, reused from the Today header, Explore, Technical Details, My River and Settings.
 *  The river list is data-driven, so more watersheds can be added without redesigning it. */
export default function RiverSwitcher({ current, onApply, onClose, onManage }: { current: River; onApply: (r: River) => void; onClose: () => void; onManage?: () => void }) {
  const [pending, setPending] = useState<River>(current);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("[aria-checked='true']")?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); prev?.focus(); };
  }, [onClose]);
  const onKey = (e: React.KeyboardEvent) => {
    if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    const i = rivers.findIndex((r) => r.id === pending);
    const next = rivers[(i + (e.key === "ArrowDown" ? 1 : -1) + rivers.length) % rivers.length];
    setPending(next.id);
    window.setTimeout(() => ref.current?.querySelector<HTMLElement>(`[data-river="${next.id}"]`)?.focus(), 0);
  };
  return (
    <div className="rs-scrim" role="presentation" onClick={onClose}>
      <div className="rs-sheet" role="dialog" aria-modal="true" aria-labelledby="rs-title" ref={ref} onClick={(e) => e.stopPropagation()}>
        <div className="rs-head">
          <h2 id="rs-title">Switch river</h2>
          <button className="rs-close" aria-label="Close without changing river" onClick={onClose}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        <div role="radiogroup" aria-label="River" className="rs-list" onKeyDown={onKey}>
          {rivers.map((r) => {
            return <RiverOption key={r.id} id={r.id} name={r.name} selected={pending === r.id} current={r.id === current} onSelect={() => setPending(r.id)} />;
          })}
        </div>
        {onManage && <button className="rs-link" onClick={() => { onClose(); onManage(); }}>Manage in My River <span aria-hidden="true">→</span></button>}
        <button className="rs-apply" onClick={() => { onApply(pending); onClose(); }}>Apply</button>
      </div>
    </div>
  );
}
