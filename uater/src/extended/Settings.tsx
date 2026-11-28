import { useState } from "react";
import { RiverAvatar } from "../onboarding/Onboarding";
import { Header, Icon, Note, Rail, Screen, useStore } from "./core";
import { NotificationPrefs } from "./Features";
import { setShared, useShared, useT, type ChangePeriod, type Language } from "./shared";

export function Settings() {
  const s = useStore();
  const [fb, setFb] = useState("");
  const [sent, setSent] = useState(false);
  const sh = useShared();
  const t = useT();
  return (
    <Screen>
      <Header title="Settings & About" onBack />
      <p className="x-muted">No account is needed to explore this prototype.</p>

      <section className="x-block"><h2>My River</h2>
        <div className="x-card"><div className="x-river-id"><RiverAvatar river={s.river} size={56} /><p className="x-card-title">{s.river} River</p></div><p className="x-muted">{s.river} River watershed · sample data</p><button className="x-btn" onClick={s.openSwitcher}>Change river</button></div>
      </section>

      <section className="x-block"><h2>Notifications</h2>
        <NotificationPrefs />
      </section>

      <section className="x-block"><h2>Accessibility</h2>
        <div className="x-toggle-row"><span id="set-motion">Reduced motion</span>
          <button className={`x-switch ${s.reduceMotion ? "on" : ""}`} role="switch" aria-checked={s.reduceMotion} aria-labelledby="set-motion" onClick={() => s.setReduceMotion(!s.reduceMotion)}><span /></button></div>
        <p className="x-muted">Stops decorative animation and screen transitions. Your device’s reduced-motion setting is also respected.</p>
      </section>

      <section className="x-block"><h2>Data &amp; privacy</h2>
        <ul className="x-bullets">
          <li><strong>Location use:</strong> used only to place a contribution in the watershed. In this prototype no real location is read.</li>
          <li><strong>Photo use:</strong> photos are placeholders. Nothing is uploaded or analyzed.</li>
          <li><strong>Session behavior:</strong> choices such as saved places and observations last for this session only. Nothing is sent anywhere.</li>
        </ul>
      </section>

      <section className="x-block"><h2>About Uater</h2>
        <p>Uater helps residents understand what is happening in their river watershed, where it is happening, what it means, and how they can help.</p>
      </section>

      <section className="x-block"><h2>Data sources</h2>
        <ul className="x-bullets">
          <li><strong>Real data snapshot:</strong> real USGS and NOAA values copied at a recorded time. Today’s river flow, rainfall and groundwater use these. They are not a live feed.</li>
          <li><strong>Community observation:</strong> what residents report. Reviewed does not mean verified, and it is not official data.</li>
          <li><strong>Live:</strong> only used when the app is calling a data service right now. Nothing in this prototype is live yet.</li>
          <li><strong>Illustrative:</strong> placeholder values, trend shapes, places, events, missions and statuses.</li>
        </ul>
      </section>

      <section className="x-block"><h2>Feedback</h2>
        {sent ? <Note icon="check">Thank you. This is a prototype, so your feedback was not sent anywhere.</Note> : (
          <>
            <label className="x-field">Your feedback<textarea rows={3} value={fb} onChange={(e) => setFb(e.target.value)} /></label>
            <button className="x-btn x-btn-primary" onClick={() => setSent(true)}>Send feedback</button>
          </>
        )}
      </section>

      <section className="x-block"><h2>Utilities</h2>
        <button className="x-row x-row-card" onClick={() => s.push({ name: "qr" })}><span><strong>{t("Scan station QR")}</strong><span className="x-muted">Simulates scanning a QR code at a monitoring location</span></span><Icon name="chevron" size={20} /></button>
      </section>

      <section className="x-block"><h2>Prototype tools</h2>
        <p className="x-muted">Language (layout test)</p>
        <Rail label="Language" items={[{ id: "EN", label: "English" }, { id: "ES", label: "Español" }]} value={sh.language} onChange={(l) => setShared({ language: l as Language })} />
        <p className="x-muted">Spanish is a layout test for key labels. Most screens are not translated yet.</p>
        <p className="x-muted">What changed compares with</p>
        <Rail label="What changed comparison period" items={[{ id: "day", label: "Previous day" }, { id: "7d", label: "Previous 7 days" }, { id: "30d", label: "Previous 30 days" }]} value={sh.changeComparisonPeriod} onChange={(c) => setShared({ changeComparisonPeriod: c as ChangePeriod })} />
        <button className="x-btn" onClick={() => s.push({ name: "staff-dash" })}>Staff preview</button>
      </section>
    </Screen>
  );
}
