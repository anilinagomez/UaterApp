import { useCallback, useRef, useState, type MouseEvent } from "react";
import App, { type Measure } from "./App";
import { GrainOverlay } from "./design-system";
import Extended from "./extended/Extended";
import Onboarding, { type River } from "./onboarding/Onboarding";
import type { Entry } from "./extended/core";

const targets: Record<string, string> = { Explore: "explore", Contribute: "contribute", Events: "events", "My River": "myriver" };

// Tab navigation is attached from outside Today by intercepting clicks on its
// bottom-nav buttons, so Today's own handlers stay untouched.
export default function Root() {
  const [dest, setDest] = useState<Entry | null>(null);
  const [river, setRiver] = useState<River | null>(null);
  const [onboarding, setOnboarding] = useState(true);
  const measureRef = useRef<Measure>("river");
  const remember = useCallback((m: Measure) => {
    measureRef.current = m;
  }, []);
  const enter = (name: string, m: Measure, value: number): void => {
    measureRef.current = m;
    setDest({ route: { name, id: m }, fromToday: true, layer: m, value });
  };
  if (onboarding)
    return (
      <>
        <Onboarding initial={river} onContinue={(r) => { setRiver(r); setOnboarding(false); setDest(null); }} />
        <GrainOverlay />
      </>
    );
  if (dest)
    return (
      <>
        <Extended entry={dest} river={river ?? "Ipswich"} onSwitchRiver={setRiver} onToday={() => setDest(null)} />
        <GrainOverlay />
      </>
    );

  const intercept = (e: MouseEvent) => {
    const button = (e.target as HTMLElement).closest(".ds-nav button");
    const label = button?.querySelector("span:last-child")?.textContent ?? "";
    if (targets[label]) {
      e.stopPropagation();
      setDest({ route: { name: targets[label] } });
    }
  };
  return (
    <div style={{ display: "contents" }} onClickCapture={intercept}>
      <App
        river={river ?? "Ipswich"}
        onSwitchRiver={setRiver}
        onManageRiver={() => setDest({ route: { name: "myriver" } })}
        onWaterJourney={() => setDest({ route: { name: "journey" }, fromToday: true })}
        onActions={() => setDest({ route: { name: "learn" }, fromToday: true })}
        initialMeasure={measureRef.current}
        onMeasureChange={remember}
        onViewMap={(m, v) => { measureRef.current = m; setDest({ route: { name: "explore", id: m }, fromToday: true, layer: m, value: v, focus: "monitoring" }); }}
        onDetails={(m, v) => enter("tech", m, v)}
      />
      <GrainOverlay />
    </div>
  );
}
