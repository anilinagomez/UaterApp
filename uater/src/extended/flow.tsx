import { useState, type ReactNode } from "react";
import { Disclosure, Header, Note, Screen, StatusBadge, statusHelp, useStore, type Obs, type ObsStatus } from "./core";

/** Illustrative stand-in for a photo. No image is captured or verified in this prototype. */
export function PhotoPlaceholder({ variant = "river", label }: { variant?: "river" | "before" | "after"; label?: string }) {
  const water = variant === "after" ? 66 : variant === "before" ? 58 : 62;
  return (
    <svg viewBox="0 0 200 120" role="img" aria-label={label ?? "Illustrative river photo placeholder"} className="x-photo-ph">
      <rect width="200" height="120" fill="#DCE6EC" />
      <path d={`M0 ${water}c30-8 60 6 100-2s70-4 100 2V120H0Z`} fill="#7893A8" />
      <path d="M0 92c40-6 80 4 120-2s50 0 80 3v29H0Z" fill="#DCCFBF" />
      <circle cx="168" cy="22" r="10" fill="#F2C878" />
    </svg>
  );
}

/** Connection and camera states for testing offline, failed-send and permission-denied behavior. */
export function ProtoStates({ camera = true }: { camera?: boolean }) {
  const s = useStore();
  return (
    <Disclosure summary="Prototype states (for testing)">
      <fieldset className="x-fieldset"><legend>Connection</legend>
        {(["online", "offline", "fails"] as const).map((n) => (
          <label key={n} className="x-check"><input type="radio" name="net" checked={s.net === n} onChange={() => s.setNet(n)} /> {n === "online" ? "Online" : n === "offline" ? "Offline" : "Online, but sending fails"}</label>
        ))}
      </fieldset>
      {camera && (
        <fieldset className="x-fieldset"><legend>Camera</legend>
          {(["allowed", "denied"] as const).map((n) => (
            <label key={n} className="x-check"><input type="radio" name="cam" checked={s.cam === n} onChange={() => s.setCam(n)} /> {n === "allowed" ? "Permission allowed" : "Permission denied"}</label>
          ))}
        </fieldset>
      )}
    </Disclosure>
  );
}

/** Submit, save-for-later, retry. Saving on a device is never presented as a successful submission. */
export function useFlowSubmit(build: (status: ObsStatus) => Obs, submittedStatus: ObsStatus, editId?: string) {
  const s = useStore();
  const [phase, setPhase] = useState<"edit" | "sending" | "failed" | "done">("edit");
  const [done, setDone] = useState<Obs | null>(null);
  const finish = (status: ObsStatus) => {
    const o = build(status);
    if (editId && status !== "Saved on device") { s.setObs(editId, { ...o, id: editId, reason: undefined }); setDone({ ...o, id: editId }); }
    else if (editId) { s.setObs(editId, { ...o, id: editId }); setDone({ ...o, id: editId }); }
    else { s.addObs(o); setDone(o); }
    s.setDraft(null);
    setPhase("done");
  };
  const submit = () => {
    setPhase("sending");
    window.setTimeout(() => {
      if (s.net === "offline") finish("Saved on device");
      else if (s.net === "fails") setPhase("failed");
      else finish(submittedStatus);
    }, 900);
  };
  return { phase, setPhase, done, submit, saveLater: () => finish("Saved on device"), retry: () => { s.setNet("online"); submit(); } };
}

export function FlowResult({ f, doneTitle, doneCopy, actions, kindLabel }: { f: ReturnType<typeof useFlowSubmit>; doneTitle: string; doneCopy: string; actions: ReactNode; kindLabel?: string }) {
  if (f.phase === "sending")
    return (<Screen nav={false}><Header title="Sending" /><div className="x-loading" role="status"><span className="x-spinner" aria-hidden="true" /> Sending. This should only take a moment.</div></Screen>);
  if (f.phase === "failed")
    return (
      <Screen nav={false}>
        <Header title="Could not send" />
        <div className="x-note x-note-error" role="alert"><div><strong>Not submitted.</strong> The connection to the server failed. Your answers are still here.</div></div>
        <div className="x-actions">
          <button className="x-btn x-btn-primary" onClick={f.retry}>Try again</button>
          <button className="x-btn" onClick={f.saveLater}>Save and submit later</button>
          <button className="x-btn" onClick={() => f.setPhase("edit")}>Back to review</button>
        </div>
      </Screen>
    );
  if (f.phase === "done" && f.done) {
    const saved = f.done.status === "Saved on device";
    return (
      <Screen nav={false}>
        <Header title={saved ? "Saved on device" : doneTitle} />
        <StatusBadge status={f.done.status} />
        <p>{saved ? "Your entry is stored on this device and has not been submitted. Submit it when you have a connection." : doneCopy}</p>
        {kindLabel && <p className="x-muted">{kindLabel}</p>}
        <p className="x-muted">{statusHelp[f.done.status]}</p>
        <Note>Prototype only: nothing was sent anywhere. Community contributions are not official monitoring data.</Note>
        <div className="x-actions">{actions}</div>
      </Screen>
    );
  }
  return null;
}
