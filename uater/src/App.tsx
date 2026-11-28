import { useCallback, useEffect, useRef, useState } from "react";
import { BottomNav, Status } from "./design-system";
import { Icon } from "./design-system/icons";
import { ActionsLearningButton } from "./design-system/ActionsLearning";
import { measurementFor, watershedOf, fmtShortDate } from "./data/conditions";
import { DataSourceCompact } from "./design-system/DataSource";
import RiverSwitcher, { WatershedSelector } from "./onboarding/RiverSwitcher";
import { WhatChanged } from "./extended/summary";
import fish1 from "./assets/fish-1.png";
import fish2 from "./assets/fish-2.png";
import fish3 from "./assets/fish-3.png";
import heronArt from "./assets/heron.png";
import plantAArt from "./assets/plant-a.png";
import plantBArt from "./assets/plant-b.png";
import waterBody from "./assets/water-body.png";
import soilBands from "./assets/soil-bands.png";
import grainTex from "./assets/grain.png";

const fishArt = [fish1, fish2, fish3];

export type Measure = "rain" | "river" | "ground";
type IconName =
  | "back"
  | "sliders"
  | "rain"
  | "river"
  | "ground"
  | "today"
  | "explore"
  | "contribute"
  | "person"
  | "refresh"
  | "pin"
  | "chart"
  | "help";

const measures: Record<
  Measure,
  {
    label: string;
    value: number;
    color: string;
    caption: string;
    explanation: string;
    offset: number;
  }
> = {
  rain: {
    label: "Rainfall",
    value: 58,
    color: "var(--text-rain)",
    caption: "of typical rainfall · last 30 days",
    explanation: "Less rain than usual may mean rivers and groundwater get less refilling.",
    offset: 0,
  },
  river: {
    label: "River flow",
    value: 40,
    color: "var(--text-river)",
    caption: "of typical river flow",
    explanation:
      "When river flow is below typical, less water may be available for river habitat and local water supplies.",
    offset: 290,
  },
  ground: {
    label: "Groundwater",
    value: 72,
    color: "var(--text-ground)",
    caption: "of typical groundwater level",
    explanation:
      "When groundwater is below typical, the water table sits farther below the surface, which can leave less water to feed rivers and wells.",
    offset: 558,
  },
};

const fish = [
  [900, 56, 116, -13.2, 3],
  [878, 70, 212, -26.4, 13],
  [856, 56, 308, -39.6, 23],
  [834, 70, 84, -8.8, 33],
  [812, 56, 180, -22, 43],
  [790, 70, 276, -35.2, 53],
  [768, 56, 52, -4.4, 63],
  [746, 70, 148, -17.6, 73],
  [724, 56, 244, -30.8, 83],
  [702, 70, 20, 0, 93],
];

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      className={`switch ${checked ? "on" : ""}`}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
    >
      <span />
    </button>
  );
}

const pillHeight = 28;

function comparisonPillWidth(label: string) {
  return Math.max(100, label.length * 5.6 + 26);
}

/* Data annotation (not a control): compact rounded rectangle, label in medium weight, value emphasised. */
function Pill({ x, y, children, variant = "typical", tone = "river" }: { x: number; y: number; children: string; variant?: "typical" | "current"; tone?: Measure }) {
  const width = comparisonPillWidth(children);
  const [label, value] = children.split(" · ");
  const current = variant === "current";
  return (
    <g transform={`translate(${x} ${y})`} className={`annot annot-${variant}`}>
      <rect
        width={width}
        height={pillHeight}
        rx="9"
        fill={current ? `var(--text-${tone})` : "var(--bg-sky, #F4F7F9)"}
        stroke={current ? "none" : "#D6DFE6"}
        strokeWidth="1"
      />
      <text
        x={width / 2}
        y={pillHeight / 2}
        textAnchor="middle"
        dominantBaseline="middle"
        fill={current ? "#FFFFFF" : "#214E73"}
        fontSize="11"
        fontWeight="500"
      >
        {value ? <>{label} · <tspan fontWeight="700">{value}</tspan></> : label}
      </text>
    </g>
  );
}

function normalizedPosition(baseline: number, percentage: number, scaleHeight: number) {
  return baseline + ((100 - percentage) / 100) * scaleHeight;
}

function waterSurfacePosition(base: number, percentage: number) {
  return base - 2.2 * percentage;
}

function NormalizedComparison({
  measure,
  percentage,
  baselineY,
  scaleHeight,
}: {
  measure: Measure;
  percentage: number;
  baselineY: number;
  scaleHeight: number;
}) {
  const currentY = normalizedPosition(baselineY, percentage, scaleHeight);
  const referenceLabel =
    measure === "rain"
      ? "Typical rainfall · 100%"
      : measure === "river"
        ? "Typical river flow · 100%"
        : "Typical water table · 100%";
  const currentLabel =
    measure === "rain"
      ? `Last 30 days · ${Math.round(percentage)}%`
      : measure === "ground"
        ? `Current water table · ${Math.round(percentage)}%`
        : `Current · ${Math.round(percentage)}%`;
  const currentPillWidth = comparisonPillWidth(currentLabel);
  const currentPillX = 300 - currentPillWidth;
  const currentAnchorX = currentPillX + currentPillWidth / 2;
  // Keep the two annotations from overlapping when their levels are close: the typical label stays on its level,
  // the current label moves up (or down) clear of it. The dot still marks the exact level.
  const typicalW = comparisonPillWidth(referenceLabel);
  const typTop = baselineY - pillHeight / 2;
  const gap = 4;
  let currentTop = currentY - 10 - pillHeight;
  let below = false;
  const xOverlap = 16 + typicalW + gap > currentPillX;
  if (xOverlap && currentTop < typTop + pillHeight + gap && currentTop + pillHeight > typTop - gap) {
    if (currentY <= baselineY) currentTop = typTop - gap - pillHeight;
    else { below = true; currentTop = currentY + 10; }
  }
  const connectorFrom = below ? currentTop : currentTop + pillHeight;

  return (
    <g>
      <g className="measure-scale-guides" aria-hidden="true">
        {[100, 80, 60, 40, 20, 0].map((guide) => {
          const y = normalizedPosition(baselineY, guide, scaleHeight);
          return (
            <g key={guide}>
              <path d={`M0 ${y}H390`} stroke="#1F3440" strokeWidth=".5" />
              <text x="374" y={y - 3} textAnchor="end" fontSize="10">
                {guide}%
              </text>
            </g>
          );
        })}
      </g>
      <path d={`M0 ${baselineY}H390`} stroke={measure === "ground" ? "#2F8FB5" : "var(--ill-line)"} strokeWidth={measure === "ground" ? 2 : 2.5} strokeDasharray="7 7" opacity={measure === "ground" ? 0.85 : 1} />
      <path
        d={`M${currentAnchorX} ${connectorFrom}V${currentY}`}
        fill="none"
        stroke="var(--ill-line)"
        strokeWidth="2"
      />
      <circle
        cx={currentAnchorX}
        cy={currentY}
        r="3.5"
        fill="#E8F7FF"
        stroke="var(--ill-line)"
        strokeWidth="2"
      />
      <Pill x={currentPillX} y={currentTop} variant="current" tone={measure}>
        {currentLabel}
      </Pill>
      <Pill x={16} y={baselineY - pillHeight / 2}>
        {referenceLabel}
      </Pill>
    </g>
  );
}

const rainfallDropCount = 120;

function RainfallDensity({
  value,
  height,
  yOffset = 0,
  fieldOpacity = 0.82,
}: {
  value: number;
  height: number;
  yOffset?: number;
  fieldOpacity?: number;
}) {
  return (
    <g
      className="rain-density-field"
      transform={`translate(0 ${yOffset})`}
      style={
        {
          "--rain-travel": `${height}px`,
          "--rain-duration": `${height / 64}s`,
        } as React.CSSProperties
      }
    >
      {Array.from({ length: rainfallDropCount }, (_, index) => {
        const column = index % 12;
        const row = Math.floor(index / 12);
        const x = (column + 0.5) * (390 / 12) + (((index * 17) % 9) - 4);
        const y = (row + 0.5) * (height / 10) + (((index * 23) % 13) - 6);
        const densityRank = ((index * 37) % rainfallDropCount) + 1;
        const threshold = (densityRank / rainfallDropCount) * 100;
        const visibility = Math.max(0, Math.min(1, (value - threshold + 0.5) / 0.5));
        const length = 15 + (index % 3);
        const opacity = fieldOpacity * (0.86 + (index % 4) * 0.045) * visibility;
        const densityVariant =
          threshold <= 10
            ? "10"
            : threshold <= 25
              ? "25"
              : threshold <= 50
                ? "50"
                : threshold <= 75
                  ? "75"
                  : "100";

        return [y, y - height].map((dropY, copyIndex) => (
          <line
            key={`${index}-${copyIndex}`}
            className={`rain-drop rain-drop-${densityVariant}`}
            x1={x}
            y1={dropY}
            x2={x + 6}
            y2={dropY + length}
            stroke="#5B9BC5"
            strokeWidth="2.6"
            strokeLinecap="round"
            opacity={opacity}
          />
        ));
      })}
    </g>
  );
}

function TopRainfall({ value }: { value: number }) {
  return (
    <svg
      className="top-rain-field"
      viewBox="0 0 390 400"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <RainfallDensity value={value} height={400} fieldOpacity={0.7} />
    </svg>
  );
}

function RiverScene({
  measure,
  rainValue,
  riverValue,
  groundValue,
  scaleHeight,
  paused,
}: {
  measure: Measure;
  rainValue: number;
  riverValue: number;
  groundValue: number;
  scaleHeight: number;
  paused: boolean;
}) {
  const riverSurface = waterSurfacePosition(920, riverValue);
  const groundSurface = waterSurfacePosition(1220, groundValue);
  const activeValue =
    measure === "rain" ? rainValue : measure === "river" ? riverValue : groundValue;
  const baselineY = measures[measure].offset + (measure === "ground" ? 32 : 0) + 410; // ground offset was reduced by 32 to lower the scene; scene coordinates stay put
  const comparisonScaleHeight = measure === "rain" ? scaleHeight : 220;
  const heronOpacity = Math.max(0, Math.min(1, (30 - riverValue) / 4));

  return (
    <svg
      className={`river-scene ${paused ? "paused" : ""}`}
      viewBox="0 0 390 1434"
      width="390"
      height="1434"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <pattern id="speckles" width="112" height="96" patternUnits="userSpaceOnUse">
          <circle cx="17" cy="26" r="5" fill="#9C4F1C" opacity=".22" />
          <circle cx="72" cy="64" r="6" fill="#9C4F1C" opacity=".22" />
          <ellipse cx="98" cy="18" rx="8" ry="4" fill="#F6E9D2" opacity=".4" />
        </pattern>
        <pattern id="gw-speckle" width="26" height="22" patternUnits="userSpaceOnUse">
          <circle cx="5" cy="6" r="1.6" fill="#CFE6F5" />
          <circle cx="18" cy="15" r="1.3" fill="#CFE6F5" />
          <circle cx="23" cy="4" r="1" fill="#9FD0E6" />
        </pattern>
        <pattern id="tex-grain" width="1024" height="1024" patternUnits="userSpaceOnUse">
          <image href={grainTex} width="1024" height="1024" />
        </pattern>
        <clipPath id="plantRocksA">
          <rect x="-10" y="51" width="90" height="40" />
        </clipPath>
        <clipPath id="plantLeavesA">
          <rect x="-10" y="-20" width="90" height="71" />
        </clipPath>
        <clipPath id="plantRocksB">
          <rect x="-10" y="34" width="80" height="30" />
        </clipPath>
        <clipPath id="plantLeavesB">
          <rect x="-10" y="-30" width="80" height="64" />
        </clipPath>
        <clipPath id="riverClip">
          <rect y="0" width="390" height="940" />
        </clipPath>
      </defs>

      <g opacity={measure === "rain" ? 1 : 0} style={{ transition: "opacity .5s linear" }}>
        <RainfallDensity value={rainValue} height={700} yOffset={310} />
      </g>

      <g clipPath="url(#riverClip)">
        <g className="wave wave-back" style={{ transform: `translateY(${riverSurface - 20}px)` }}>
          <path
            d="M-390 12Q-310 4-230 12T-70 12T90 12T250 12T410 12T570 12T730 12T890 12V800H-390Z"
            fill="#5B9BC5"
          />
        </g>
        <g className="wave wave-front" style={{ transform: `translateY(${riverSurface - 12}px)` }}>
          <rect x="-390" y="124" width="1280" height="680" fill="#3778AB" />
          {[-390, 0, 390, 780].map((x) => (
            <image key={x} href={waterBody} x={x} y="3" width="391" height="125" preserveAspectRatio="none" />
          ))}
        </g>
      </g>

      <g className="heron" opacity={heronOpacity} transform="translate(118 790) scale(-1 1)">
        <image href={heronArt} x="5" y="7" width="95" height="146" preserveAspectRatio="xMidYMax meet" />
      </g>

      <g>
        <image href={soilBands} x="0" y="920" width="390" height="514" preserveAspectRatio="none" />
      </g>

      <g className="plant plant-a" transform="translate(153 878)">
        <g clipPath="url(#plantLeavesA)">
          <g className="plant-leaves">
            <image href={plantAArt} x="-2" y="-8" width="66" height="76" preserveAspectRatio="xMidYMax meet" />
          </g>
        </g>
        <g clipPath="url(#plantRocksA)">
          <image href={plantAArt} x="-2" y="-8" width="66" height="76" preserveAspectRatio="xMidYMax meet" />
        </g>
      </g>
      <g className="plant plant-b" transform="translate(310 909)">
        <g clipPath="url(#plantLeavesB)">
          <g className="plant-leaves">
            <image href={plantBArt} x="-2" y="-14" width="56" height="60" preserveAspectRatio="xMidYMax meet" />
          </g>
        </g>
        <g clipPath="url(#plantRocksB)">
          <image href={plantBArt} x="-2" y="-14" width="56" height="60" preserveAspectRatio="xMidYMax meet" />
        </g>
      </g>

      <g id="Groundwater zone">
        <g className="wave" style={{ transform: `translateY(${groundSurface}px)` }}>
          <rect x="0" y="0" width="390" height="560" fill="#2F8FB5" opacity=".32" />
          <rect x="0" y="0" width="390" height="560" fill="url(#gw-speckle)" opacity=".7" pointerEvents="none" />
          <path d="M-10 0C30 -4 60 3 110 -1S190 4 240 0S330 -3 400 1" fill="none" stroke="#2878B3" strokeWidth="3.5" strokeLinecap="round" />
        </g>
        <g id="Monitoring well" opacity={measure === "ground" ? 1 : 0} style={{ transition: "opacity .5s linear" }}>
          <rect x="30" y="914" width="12" height={Math.max(20, groundSurface + 70 - 914)} rx="3" fill="#E8F7FF" stroke="var(--ill-line)" strokeWidth="2.5" />
          <rect x="33" y={groundSurface} width="6" height="70" fill="#2878B3" opacity=".85" />
          <text x="36" y="908" textAnchor="middle" fontSize="10" fontWeight="800" fill="#123F4A">Well</text>
        </g>
      </g>

      {fish.map(([top, width, left, delay, threshold], i) => {
        const opacity = Math.max(0, Math.min(1, (riverValue - threshold) / 6));
        return (
          <g
            key={i}
            className="fish"
            style={
              {
                "--fish-x": `${left}px`,
                animationDelay: `${delay}s`,
                opacity,
              } as React.CSSProperties
            }
            transform={`translate(0 ${top}) scale(${width / 70})`}
          >
            <image
              href={fishArt[i % 3]}
              x="-10"
              y="-3.5"
              width="90"
              height="42"
              preserveAspectRatio="xMidYMid meet"
              transform="translate(70 0) scale(-1 1)"
            />
          </g>
        );
      })}

      <NormalizedComparison
        measure={measure}
        percentage={activeValue}
        baselineY={baselineY}
        scaleHeight={comparisonScaleHeight}
      />
      <rect width="390" height="1434" fill="url(#tex-grain)" pointerEvents="none" opacity=".8" />
    </svg>
  );
}

type TodayProps = {
  initialMeasure?: Measure;
  onViewMap?: (measure: Measure, value: number) => void;
  onDetails?: (measure: Measure, value: number) => void;
  onMeasureChange?: (measure: Measure) => void;
  river?: string;
  onSwitchRiver?: (river: "Ipswich" | "Parker") => void;
  onManageRiver?: () => void;
  onWaterJourney?: () => void;
  onActions?: () => void;
};

function App({ initialMeasure = "river", onViewMap, onDetails, onMeasureChange, river = "Ipswich", onSwitchRiver, onManageRiver, onWaterJourney, onActions }: TodayProps = {}) {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [measure, setMeasure] = useState<Measure>(initialMeasure);
  const [displayValue, setDisplayValue] = useState(100);
  const [riverValue, setRiverValue] = useState(initialMeasure === "river" ? 100 : 40);
  const [groundValue, setGroundValue] = useState(72);
  const [sample20, setSample20] = useState(false);
  const [paused, setPaused] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  // Prototype-testing controls are hidden from residents. Open the app with ?dev to reveal them.
  const devControls = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("dev");
  const [toast, setToast] = useState("");
  const [actionOpen, setActionOpen] = useState(false);
  const [scaleHeight, setScaleHeight] = useState(() => {
    const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
    return Math.max(132, Math.min(260, viewportHeight * 0.26));
  });
  const animationRef = useRef<number | null>(null);
  const dragStart = useRef<number | null>(null);
  const prefersReduced = useRef(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const current = measures[measure];
  const ws = watershedOf(river);
  const valueOf = (k: Measure) => measurementFor(ws, k).percentOfTypical;

  const playValue = useCallback(
    (nextMeasure: Measure, replay = true) => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      const target = nextMeasure === "river" && sample20 ? 20 : valueOf(nextMeasure);
      const reduced = prefersReduced.current;
      const start = replay && !reduced && !paused ? 100 : target;
      setDisplayValue(start);
      if (nextMeasure === "river") setRiverValue(start);
      if (nextMeasure === "ground") setGroundValue(start);
      if (start === target || paused) return;

      const delay = nextMeasure === "river" && measure === "river" ? 500 : 0;
      const startedAt = performance.now() + delay;
      const duration = 3200;
      const tick = (now: number) => {
        if (now < startedAt) {
          animationRef.current = requestAnimationFrame(tick);
          return;
        }
        const t = Math.min(1, (now - startedAt) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const value = 100 + (target - 100) * eased;
        setDisplayValue(value);
        if (nextMeasure === "river") setRiverValue(value);
        if (nextMeasure === "ground") setGroundValue(value);
        if (t < 1) animationRef.current = requestAnimationFrame(tick);
      };
      animationRef.current = requestAnimationFrame(tick);
    },
    [measure, paused, sample20, ws],
  );

  const selectMeasure = useCallback(
    (next: Measure) => {
      if (next === measure) return;
      setMeasure(next);
      setOptionsOpen(false);
      playValue(next);
    },
    [measure, playValue],
  );

  useEffect(() => {
    playValue(initialMeasure);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
    // Initial river drop is intentionally run once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    onMeasureChange?.(measure);
  }, [measure, onMeasureChange]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOptionsOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  useEffect(() => {
    const updateScale = () => {
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
      setScaleHeight(Math.max(132, Math.min(260, viewportHeight * 0.26)));
    };
    window.addEventListener("resize", updateScale);
    window.visualViewport?.addEventListener("resize", updateScale);
    return () => {
      window.removeEventListener("resize", updateScale);
      window.visualViewport?.removeEventListener("resize", updateScale);
    };
  }, []);

  const toggleSample = () => {
    const next = !sample20;
    setSample20(next);
    setMeasure("river");
    setOptionsOpen(false);
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    const target = next ? 20 : 40;
    if (prefersReduced.current || paused) {
      setDisplayValue(target);
      setRiverValue(target);
      return;
    }
    setDisplayValue(100);
    setRiverValue(100);
    const startedAt = performance.now() + 500;
    const tick = (now: number) => {
      if (now < startedAt) {
        animationRef.current = requestAnimationFrame(tick);
        return;
      }
      const t = Math.min(1, (now - startedAt) / 3200);
      const value = 100 + (target - 100) * (1 - Math.pow(1 - t, 3));
      setDisplayValue(value);
      setRiverValue(value);
      if (t < 1) animationRef.current = requestAnimationFrame(tick);
    };
    animationRef.current = requestAnimationFrame(tick);
  };

  const handleSwipe = (endY: number) => {
    if (dragStart.current === null) return;
    const delta = endY - dragStart.current;
    dragStart.current = null;
    if (Math.abs(delta) < 35) return;
    const order: Measure[] = ["rain", "river", "ground"];
    const index = order.indexOf(measure);
    const next = delta < 0 ? Math.min(2, index + 1) : Math.max(0, index - 1);
    selectMeasure(order[next]);
  };

  if (actionOpen) {
    return (
      <main className="app-stage">
        <section className="phone action-screen">
          <header>
            <button
              className="circle-button"
              aria-label="Back to Today"
              onClick={() => setActionOpen(false)}
            >
              <Icon name="back" size={20} />
            </button>
            <span>Best actions today</span>
          </header>
          <div className="action-content">
            <p className="eyebrow">LOW RIVER FLOW</p>
            <h1>Help the river today</h1>
            <p>Small changes at home can leave more water for the {river} River and its habitat.</p>
            <article>
              <span>01</span>
              <div>
                <h2>Water later</h2>
                <p>Move garden watering to the evening, when less water is lost to heat.</p>
              </div>
            </article>
            <article>
              <span>02</span>
              <div>
                <h2>Skip one load</h2>
                <p>Wait for a full laundry or dishwasher load before running it.</p>
              </div>
            </article>
            <article>
              <span>03</span>
              <div>
                <h2>Share the river</h2>
                <p>Tell a neighbor why today’s river flow is below typical.</p>
              </div>
            </article>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="app-stage">
      <section className={`phone ${measure === "rain" || measure === "river" ? "phone-rain" : ""}`} aria-label={`Today: ${river} River`}>
        <div className="rain-wash" aria-hidden="true" />
        <div
          className="scene-window"
          role="region"
          tabIndex={0}
          aria-label="Rainfall, river flow and groundwater, from the sky down to the soil. Scroll, or use the buttons, to move between them."
          onPointerDown={(event) => (dragStart.current = event.clientY)}
          onPointerUp={(event) => handleSwipe(event.clientY)}
          onWheel={(event) => {
            if (Math.abs(event.deltaY) < 10) return;
            const order: Measure[] = ["rain", "river", "ground"];
            const index = order.indexOf(measure);
            selectMeasure(order[Math.max(0, Math.min(2, index + (event.deltaY > 0 ? 1 : -1)))]);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              const next = measure === "rain" ? "river" : "ground";
              selectMeasure(next);
            }
            if (event.key === "ArrowUp") {
              event.preventDefault();
              const next = measure === "ground" ? "river" : "rain";
              selectMeasure(next);
            }
          }}
        >
          <div className="scene-position" style={{ transform: `translateY(-${current.offset}px)` }}>
            <RiverScene
              measure={measure}
              rainValue={measure === "rain" ? displayValue : valueOf("rain")}
              riverValue={riverValue}
              groundValue={groundValue}
              scaleHeight={scaleHeight}
              paused={paused}
            />
          </div>
        </div>

        <div className="sky-band" />
        <div className="sky-band sky-band-rain" />
        <div
          className={`top-rain ${measure === "rain" ? "visible" : ""} ${paused ? "paused" : ""}`}
        >
          <TopRainfall value={measure === "rain" ? displayValue : valueOf("rain")} />
        </div>

        <div className="today-content">
          <header className="top-header">
            {devControls ? <button
              className="circle-button"
              aria-label="Display and prototype options"
              aria-expanded={optionsOpen}
              onClick={() => setOptionsOpen((open) => !open)}
            >
              <Icon name="sliders" size={22} />
            </button> : <span className="header-spacer" aria-hidden="true" />}
            <WatershedSelector river={river} open={switcherOpen} onOpen={() => setSwitcherOpen(true)} />
            <ActionsLearningButton onOpen={() => (onActions ? onActions() : setActionOpen(true))} />
          </header>
          <h1 className="today-title">Today</h1>

          {devControls && optionsOpen && (
            <div className="options-panel" role="dialog" aria-label="Display and prototype options">
              <div className="option-row">
                <span>Pause motion</span>
                <Switch
                  checked={paused}
                  label="Pause motion"
                  onChange={() => setPaused((value) => !value)}
                />
              </div>
              <div className="option-divider" />
              <div className="option-label">Prototype only</div>
              <button
                className="option-row action-row"
                onClick={() => {
                  setOptionsOpen(false);
                  playValue(measure);
                }}
              >
                <span>Replay animation</span>
                <Icon name="refresh" size={20} />
              </button>
              <div className="option-row">
                <span>River sample at 20%</span>
                <Switch checked={sample20} label="River sample at 20%" onChange={toggleSample} />
              </div>
            </div>
          )}

          <div className="readout" aria-hidden="true">
            <div className="big-number" style={{ color: current.color }}>
              {Math.round(displayValue)}%
            </div>
            <div className="caption">{current.caption}</div>
            <Status className="status-chip" state={displayValue >= 95 ? "typical" : "below"} />
          </div>

          <p className="explanation" style={{ color: current.color }}>
            {current.explanation}
          </p>

          {toast && (
            <div className="toast" role="status">
              {toast}
            </div>
          )}

          <WhatChanged
            river={river}
            className="wc-today"
            overlay
            onMap={() => onViewMap?.(measure, measure === "river" && sample20 ? 20 : valueOf(measure))}
            onDetails={() => onDetails?.(measure, measure === "river" && sample20 ? 20 : valueOf(measure))}
          />
          <button className="wj-today" onClick={() => onWaterJourney?.()}>
            <span className="wj-today-icon"><Icon name="river" size={22} /></span>
            <span className="wj-today-text"><strong>Water Journey</strong><small>How does the whole system work?</small></span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
          </button>
          <DataSourceCompact className="today-source" source={measurementFor(ws, measure).source === "USGS" ? "USGS" : "NWS"} stationId={measurementFor(ws, measure).station.code} date={fmtShortDate(measurementFor(ws, measure).measuredAt)} />
        </div>

        <nav className="measure-rail" aria-label="River measures">
          <div className="rail-line" />
          {(["rain", "river", "ground"] as Measure[]).map((item) => (
            <button
              key={item}
              aria-label={measures[item].label}
              aria-current={measure === item ? "true" : undefined}
              className={measure === item ? "active" : ""}
              style={
                {
                  "--measure-color": `var(--text-${item})`,
                  "--measure-on": "#fff",
                } as React.CSSProperties
              }
              onClick={() => selectMeasure(item)}
            >
              <Icon name={item} size={22} />
            </button>
          ))}
        </nav>

        <BottomNav
          active="Today"
          onSelect={(label) => label !== "Today" && setToast(`${label} is not part of this mockup yet.`)}
        />

        {switcherOpen && (
          <RiverSwitcher current={river as "Ipswich" | "Parker"} onApply={(r) => onSwitchRiver?.(r)} onClose={() => setSwitcherOpen(false)} onManage={onManageRiver} />
        )}

        <div className="sr-only" aria-live="polite">
          {current.label}: {Math.round(displayValue)}% of typical.
        </div>
        <div className="sr-only">
          {(["rain", "river", "ground"] as Measure[]).map((item) => (
            <section key={item}>
              <h2>{measures[item].label}</h2>
              <p>{measures[item].explanation}</p>
              <table>
                <tbody>
                  <tr>
                    <th>Typical</th>
                    <td>100%</td>
                  </tr>
                  <tr>
                    <th>Today</th>
                    <td>{item === "river" && sample20 ? 20 : valueOf(item)}%</td>
                  </tr>
                </tbody>
              </table>
            </section>
          ))}
        </div>
      </section>
    </main>
  );
}

export default App;
