import { useEffect, useRef, useState } from "react";
import { Icon } from "./core";
import { REF, fmtDate, periodFor, periodLabel, periodOptions, rangeText, addDays, type Period, type PeriodId } from "./period";

const chipPeriods: { id: Exclude<PeriodId, "custom">; label: string }[] = [{ id: "7d", label: "7D" }, { id: "30d", label: "30D" }, { id: "90d", label: "3M" }, { id: "12m", label: "1Y" }];
/** Compact period row: 7D 30D 3M 1Y, plus the existing menu for Today, 6 months and custom dates. The range is shown once. */
export function PeriodChips({ period, onSelect, onMore, id, note }: { period: Period; onSelect: (p: Period) => void; onMore: () => void; id?: string; note?: string }) {
  const inChips = chipPeriods.some((c) => c.id === period.id);
  return (
    <div className="td-period" id={id}>
      <div className="td-chips" role="group" aria-label="Viewing period">
        {chipPeriods.map((c) => (<button key={c.id} className="td-chip" aria-pressed={period.id === c.id} onClick={() => onSelect(periodFor(c.id))}>{c.label}</button>))}
        <button className="td-chip td-more" aria-haspopup="dialog" aria-pressed={!inChips} onClick={onMore}>{inChips ? "More" : periodLabel(period)}<Icon name="down" size={16} /></button>
      </div>
      <p className="td-range">{rangeText(period)}{note ? ` · ${note}` : ""}</p>
    </div>
  );
}

export function PeriodSelector({ period, onOpen, id, note }: { period: Period; onOpen: () => void; id?: string; note?: string }) {
  return (
    <div className="x-period" id={id}>
      <p className="x-eyebrow" id="period-label">Viewing period</p>
      <button className="x-period-btn" aria-haspopup="dialog" aria-labelledby="period-label period-value" onClick={onOpen}>
        <span id="period-value">{periodLabel(period)}</span>
        <Icon name="down" size={20} />
      </button>
      <p className="x-period-range">{rangeText(period)}{note ? ` · ${note}` : ""}</p>
    </div>
  );
}

/** Compact version that sticks under the header once the main selector scrolls away. */
export function StickyPeriod({ period, onOpen, target }: { period: Period; onOpen: () => void; target: string }) {
  const [selectorSeen, setSelectorSeen] = useState(true);
  const [chartSeen, setChartSeen] = useState(false);
  // Appropriate = the main selector has scrolled away AND the chart is still on screen. Past the chart it hides, so it never sits over headings.
  const show = !selectorSeen && chartSeen;
  useEffect(() => {
    const el = document.getElementById(target);
    const root = (el?.closest(".x-scroll") ?? null) as Element | null;
    if (!el) return;
    const a = new IntersectionObserver(([e]) => setSelectorSeen(e.isIntersecting), { root });
    a.observe(el);
    const chart = document.querySelector(".ch-shell");
    const b = new IntersectionObserver(([e]) => setChartSeen(e.isIntersecting), { root });
    if (chart) b.observe(chart);
    return () => { a.disconnect(); b.disconnect(); };
  }, [target]);
  return (
    <div className={`x-period-sticky ${show ? "show" : ""}`} aria-hidden={!show}>
      <button tabIndex={show ? 0 : -1} onClick={onOpen} aria-label={`Viewing period: ${periodLabel(period)}, ${rangeText(period)}. Change period`}>
        <span>{periodLabel(period)}</span><span className="x-period-sticky-range">{rangeText(period)}</span><Icon name="down" size={18} />
      </button>
    </div>
  );
}

export function PeriodMenu({ period, onSelect, onClose }: { period: Period; onSelect: (p: Period) => void; onClose: () => void }) {
  const [custom, setCustom] = useState(false);
  const [start, setStart] = useState(period.id === "custom" ? period.start : addDays(REF, -29));
  const [end, setEnd] = useState(period.id === "custom" ? period.end : REF);
  const [err, setErr] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("[aria-checked='true'], button")?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); prev?.focus(); };
  }, [onClose, custom]);

  const apply = () => {
    if (!start || !end) return setErr("Choose both a start date and an end date.");
    if (start > end) return setErr("The start date must be on or before the end date.");
    if (end > REF) return setErr(`The end date cannot be after ${fmtDate(REF)}.`);
    onSelect({ id: "custom", start, end });
    onClose();
  };

  return (
    <div className="x-modal" role="presentation" onClick={onClose}>
      <div className="x-modal-sheet" role="dialog" aria-modal="true" aria-label={custom ? "Custom range" : "Viewing period"} ref={ref} onClick={(e) => e.stopPropagation()}>
        <div className="x-sheet-handle" aria-hidden="true" />
        {!custom ? (
          <>
            <h2>Viewing period</h2>
            <div role="radiogroup" aria-label="Viewing period" className="x-options">
              {periodOptions.map((o) => {
                const p = periodFor(o.id as Exclude<Period["id"], "custom">);
                const on = period.id === o.id;
                return (
                  <button key={o.id} role="radio" aria-checked={on} className={`x-option x-period-opt ${on ? "on" : ""}`} onClick={() => { onSelect(p); onClose(); }}>
                    <span><strong>{o.label}</strong><span className="x-muted">{rangeText(p)}</span></span>
                    {on && <Icon name="check" size={20} />}
                  </button>
                );
              })}
              <button role="radio" aria-checked={period.id === "custom"} className={`x-option x-period-opt ${period.id === "custom" ? "on" : ""}`} onClick={() => setCustom(true)}>
                <span><strong>Custom range…</strong><span className="x-muted">{period.id === "custom" ? rangeText(period) : "Choose start and end dates"}</span></span>
                {period.id === "custom" && <Icon name="check" size={20} />}
              </button>
            </div>
            <button className="x-btn" onClick={onClose}>Close</button>
          </>
        ) : (
          <>
            <h2>Custom range</h2>
            <label className="x-field">Start date<input type="date" value={start} max={REF} onChange={(e) => { setStart(e.target.value); setErr(""); }} aria-invalid={!!err} /></label>
            <label className="x-field">End date<input type="date" value={end} max={REF} onChange={(e) => { setEnd(e.target.value); setErr(""); }} aria-invalid={!!err} /></label>
            {err && <small className="x-err" role="alert">{err}</small>}
            <div className="x-row-btns">
              <button className="x-btn" onClick={() => setCustom(false)}>Cancel</button>
              <button className="x-btn x-btn-primary" onClick={apply}>Apply range</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
