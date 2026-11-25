import { useEffect, useRef, useState, type ReactNode } from "react";
import { Marker, type MarkerKind, type MarkerState } from "../design-system/icons";
import { ErrorCard, Icon, useStore } from "./core";
import { kindMeta, type Kind } from "./data";

const T = 256;
const worldX = (lon: number, z: number) => ((lon + 180) / 360) * 2 ** z * T;
const worldY = (lat: number, z: number) => {
  const r = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z * T;
};
const lonAt = (x: number, z: number) => (x / (2 ** z * T)) * 360 - 180;
const latAt = (y: number, z: number) =>
  (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / (2 ** z * T)))) * 180) / Math.PI;

/** Map centre that puts a point `shiftPx` above the middle of the map (to clear a bottom sheet). */
export function centerOn(lat: number, lon: number, z: number, shiftPx: number) {
  return { lat: latAt(worldY(lat, z) + shiftPx, z), lon, z };
}

const kindToMarker: Record<Kind, MarkerKind> = { irwa: "river", usgs: "ground", noaa: "rain", obs: "observation", need: "need", project: "project", place: "place" };
export function MarkerShape({ kind, size = 26, state = "default" }: { kind: Kind; size?: number; state?: MarkerState }) {
  return <Marker kind={kindToMarker[kind]} size={size} state={state} />;
}

export type MapPoint = { id: string; name: string; context?: string; lat: number; lon: number; kind?: Kind };

export function WatershedMap({ items, renderMarker, labelFor, extraControls, userPos }: { items: MapPoint[]; renderMarker?: (p: MapPoint, selected: boolean) => ReactNode; labelFor?: (p: MapPoint) => string; extraControls?: ReactNode; userPos?: { lat: number; lon: number } | null }) {
  const s = useStore();
  const [tileErrs, setTileErrs] = useState(0);
  const [tileOk, setTileOk] = useState(false);
  const [bust, setBust] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 360, h: 340 });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const { lat, lon, z } = s.view;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const cx = worldX(lon, z);
  const cy = worldY(lat, z);
  const left = cx - size.w / 2;
  const top = cy - size.h / 2;
  const tiles: { x: number; y: number }[] = [];
  const max = 2 ** z;
  for (let tx = Math.floor(left / T); tx <= Math.floor((left + size.w) / T); tx++)
    for (let ty = Math.floor(top / T); ty <= Math.floor((top + size.h) / T); ty++)
      if (tx >= 0 && ty >= 0 && tx < max && ty < max) tiles.push({ x: tx, y: ty });

  const pan = (dx: number, dy: number) =>
    s.setView({ lat: latAt(cy - dy, z), lon: lonAt(cx - dx, z), z });
  const zoom = (d: number) => {
    const nz = Math.max(9, Math.min(13, z + d));
    s.setView({ lat, lon, z: nz });
  };

  return (
    <div
      className="x-map"
      ref={ref}
      role="application"
      aria-label="Map of the Ipswich River area. Arrow keys pan the map. A list of the same locations is available with the List button."
      tabIndex={0}
      onKeyDown={(e) => {
        const step = 60;
        if (e.key === "ArrowLeft") pan(step, 0);
        if (e.key === "ArrowRight") pan(-step, 0);
        if (e.key === "ArrowUp") pan(0, step);
        if (e.key === "ArrowDown") pan(0, -step);
        if (e.key === "+" || e.key === "=") zoom(1);
        if (e.key === "-") zoom(-1);
      }}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) return;
        drag.current = { x: e.clientX, y: e.clientY };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        pan(e.clientX - drag.current.x, e.clientY - drag.current.y);
        drag.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={() => (drag.current = null)}
    >
      <div className="x-tiles">
        {tiles.map((t) => (
          <img key={`${z}-${t.x}-${t.y}-${bust}`} alt="" draggable={false} width={T} height={T}
            onLoad={() => setTileOk(true)} onError={() => setTileErrs((n) => n + 1)}
            src={`https://tile.openstreetmap.org/${z}/${t.x}/${t.y}.png`}
            style={{ transform: `translate(${t.x * T - left}px, ${t.y * T - top}px)` }} />
        ))}
      </div>
      {items.map((p) => {
        const x = worldX(p.lon, z) - left;
        const y = worldY(p.lat, z) - top;
        if (x < -20 || y < -20 || x > size.w + 20 || y > size.h + 20) return null;
        return (
          <button key={p.id} className={`x-marker ${s.selected === p.id ? "sel" : ""}`}
            style={{ left: x, top: y }} aria-label={labelFor ? labelFor(p) : `${p.name}, ${p.context}. ${kindMeta[p.kind!].label}`}
            aria-pressed={s.selected === p.id} onClick={() => s.setSelected(p.id)}>
            {renderMarker ? renderMarker(p, s.selected === p.id) : <MarkerShape kind={p.kind!} size={26} state={s.selected === p.id ? "selected" : "default"} />}
          </button>
        );
      })}
      {userPos && <span className="x-userdot" aria-hidden="true" style={{ left: worldX(userPos.lon, z) - left, top: worldY(userPos.lat, z) - top }} />}
      {tileErrs >= 3 && !tileOk && <div className="x-map-error"><ErrorCard onRetry={() => { setTileErrs(0); setBust((b) => b + 1); }} /></div>}
      <div className="x-map-controls">
        {extraControls}
        <button aria-label="Zoom in" onClick={() => zoom(1)}><Icon name="zoomin" size={20} /></button>
        <button aria-label="Zoom out" onClick={() => zoom(-1)}><Icon name="zoomout" size={20} /></button>
      </div>
      <div className="x-attrib">
        © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>
      </div>
    </div>
  );
}


/** Small static map for detail pages. Location is approximate. */
export function MiniMap({ lat, lon, z = 12 }: { lat: number; lon: number; z?: number }) {
  const W = 340, H = 170;
  const cx = worldX(lon, z), cy = worldY(lat, z), left = cx - W / 2, top = cy - H / 2;
  const tiles: { x: number; y: number }[] = [];
  for (let tx = Math.floor(left / T); tx <= Math.floor((left + W) / T); tx++) for (let ty = Math.floor(top / T); ty <= Math.floor((top + H) / T); ty++) tiles.push({ x: tx, y: ty });
  return (
    <div className="x-minimap" role="img" aria-label="Map preview, approximate location" style={{ height: H }}>
      <div className="x-tiles">{tiles.map((t) => <img key={`${t.x}-${t.y}`} alt="" width={T} height={T} src={`https://tile.openstreetmap.org/${z}/${t.x}/${t.y}.png`} style={{ transform: `translate(${t.x * T - left}px, ${t.y * T - top}px)` }} />)}</div>
      <span className="x-minimap-pin" style={{ left: W / 2, top: H / 2 }} aria-hidden="true" />
      <div className="x-attrib">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> · Approximate location</div>
    </div>
  );
}

