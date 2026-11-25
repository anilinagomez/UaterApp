import { StoreProvider, useStore, type Entry } from "./core";
import RiverSwitcher from "../onboarding/RiverSwitcher";
import type { River } from "../onboarding/Onboarding";
import { Tech } from "./Tech";
import { Demand } from "./Demand";
import { GwRiver } from "./GwRiver";
import { Concern, ContributeHub, Repeat, RiverWatch } from "./Contribute";
import { Detail } from "./Detail";
import { ProjectDetail } from "./Projects";
import { Settings } from "./Settings";
import { RainResponse } from "./RainResponse";
import Explore from "./Explore";
import { Capture, Length, MissionDetail, MissionList, ObsDetail, OfflineInfo } from "./Missions";
import { EventDetail, Events, Impact, Learn, Membership, MyRiver, Place } from "./Personal";
import { StaffCreate, StaffDash } from "./Staff";
import { CompareSignals, QRLanding, StationDetail, WaterJourneyScreen } from "./Features";
import { spots } from "./data";
import { InsectMission } from "./Wildlife";
import "./extended.css";
import "./features.css";

function Router() {
  const { route: r } = useStore();
  const id = r.id ?? "";
  return (
    <div className="x-route" key={`${r.name}-${id}`}>
      {r.name === "explore" && <Explore />}
      {r.name === "missions" && <MissionList />}
      {r.name === "mission" && <MissionDetail id={id} />}
      {r.name === "offline-info" && <OfflineInfo />}
      {r.name === "length" && <Length id={id} />}
      {r.name === "capture" && <Capture />}
      {r.name === "obs" && <ObsDetail id={id} />}
      {r.name === "myriver" && <MyRiver />}
      {r.name === "impact" && <Impact />}
      {r.name === "learn" && <Learn id={id} />}
      {r.name === "place" && <Place />}
      {r.name === "membership" && <Membership />}
      {r.name === "events" && <Events />}
      {r.name === "event" && <EventDetail id={id} />}
      {r.name === "tech" && <Tech />}
      {r.name === "demand" && <Demand />}
      {r.name === "gw-river" && <GwRiver />}
      {r.name === "contribute" && <ContributeHub />}
      {r.name === "repeat" && <Repeat />}
      {r.name === "concern" && <Concern />}
      {r.name === "riverwatch" && <RiverWatch />}
      {r.name === "capture-repeat" && <Capture repeatOf={id} />}
      {r.name === "journey" && <WaterJourneyScreen />}
      {r.name === "insects" && <InsectMission />}
      {r.name === "station" && spots.find((x) => x.id === id) && <StationDetail spot={spots.find((x) => x.id === id)!} />}
      {r.name === "qr" && <QRLanding id={id || undefined} />}
      {r.name === "compare" && <CompareSignals id={id} />}
      {r.name === "capture-edit" && <Capture editId={id} />}
      {r.name === "detail" && <Detail id={id} />}
      {r.name === "project" && <ProjectDetail id={id} />}
      {r.name === "settings" && <Settings />}
      {r.name === "rain-response" && <RainResponse />}
      {r.name === "staff-create" && <StaffCreate />}
      {r.name === "staff-dash" && <StaffDash />}
    </div>
  );
}

function SwitcherHost() {
  const s = useStore();
  if (!s.switcherOpen) return null;
  return <RiverSwitcher current={s.river as River} onApply={s.setRiver} onClose={s.closeSwitcher} onManage={s.route.name === "myriver" ? undefined : () => s.tab("myriver")} />;
}

export default function Extended({ entry, onToday, river, onSwitchRiver }: { entry: Entry; onToday: () => void; river: string; onSwitchRiver: (r: River) => void }) {
  return (
    <StoreProvider initial={entry.route} entry={entry} onToday={onToday} river={river} onSwitchRiver={onSwitchRiver}>
      <Router />
      <SwitcherHost />
    </StoreProvider>
  );
}
