import { useSyncExternalStore } from "react";

/** Shared linework token (Dark Blue). Use instead of hard-coding stroke colors. */
export const strokePrimary = "var(--stroke-primary)";

/** Tiny app-wide store usable on Today (outside the Extended provider) and in every other screen. */
export type Language = "EN" | "ES";
export type ChangePeriod = "day" | "7d" | "30d";
type State = { language: Language; changeComparisonPeriod: ChangePeriod };

let state: State = { language: "EN", changeComparisonPeriod: "7d" };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const getShared = () => state;
export function setShared(p: Partial<State>) {
  state = { ...state, ...p };
  document.documentElement.lang = state.language === "ES" ? "es" : "en";
  emit();
}
export function useShared() {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => state);
}

/** Spanish layout-test strings. Keys are the English source text; anything missing falls back to English. */
const es: Record<string, string> = {
  Today: "Hoy", Explore: "Explorar", Contribute: "Contribuir", Events: "Eventos", "My River": "Mi río",
  Conditions: "Condiciones", Monitoring: "Monitoreo", Issues: "Problemas", Projects: "Proyectos", Places: "Lugares", Missions: "Misiones",
  "What changed?": "¿Qué cambió?", "Compared with last week": "En comparación con la semana pasada", "Compared with yesterday": "En comparación con ayer", "Compared with the previous 30 days": "En comparación con los 30 días anteriores",
  Rainfall: "Lluvia", Groundwater: "Agua subterránea", "River flow": "Caudal del río", Overall: "En general",
  Lower: "Menor", "Slightly deeper": "Algo más profunda", "Drier conditions are continuing.": "Las condiciones más secas continúan.",
  Soil: "Suelo", Estuary: "Estuario", Runoff: "Escorrentía", "Evapotranspiration ↑": "Evapotranspiración ↑",
  "Rain can run directly toward rivers or soak into the ground.": "La lluvia puede correr directo hacia los ríos o filtrarse en el suelo.",
  "Soil temporarily stores water before it evaporates, moves deeper, or reaches streams.": "El suelo almacena agua temporalmente antes de que se evapore, baje más o llegue a los arroyos.",
  "Groundwater moves slowly underground and can help sustain rivers between storms.": "El agua subterránea se mueve despacio bajo tierra y puede sostener los ríos entre tormentas.",
  "River flow reflects water arriving from rainfall, runoff, groundwater and other watershed processes.": "El caudal refleja el agua que llega de la lluvia, la escorrentía, el agua subterránea y otros procesos de la cuenca.",
  "River water eventually reaches the coastal estuary and Great Marsh system.": "El agua del río llega finalmente al estuario costero y al sistema de Great Marsh.",
  "See how water moves →": "Ver cómo se mueve el agua →", "See how groundwater connects to the river →": "Ver cómo el agua subterránea se conecta con el río →", "See the watershed connection →": "Ver la conexión de la cuenca →",
  "Water journey": "El recorrido del agua",
  "MONITORING LOCATION": "UBICACIÓN DE MONITOREO", "Current reading": "Lectura actual", "What is measured": "Qué se mide", "Recent pattern": "Patrón reciente", "Why this matters": "Por qué importa", "Station information": "Información de la estación",
  "View on map": "Ver en el mapa", "Save place": "Guardar lugar", "Saved place": "Lugar guardado", "Add an observation": "Agregar una observación", "View full groundwater details →": "Ver detalles completos del agua subterránea →",
  "Why here?": "¿Por qué aquí?", "Technical Details": "Detalles técnicos", "Current condition": "Condición actual", "Viewing period": "Período de vista", "Why it matters": "Por qué importa", "Related analysis": "Análisis relacionado", "Evidence & methodology": "Evidencia y metodología",
  "View data table": "Ver tabla de datos", "Download CSV": "Descargar CSV", "Your river": "Tu río", "What changed": "Qué cambió", "My observations": "Mis observaciones", "Community missions": "Misiones comunitarias", "My places": "Mis lugares", "Followed projects": "Proyectos que sigo", "Events and participation": "Eventos y participación", Notifications: "Notificaciones", "Your Impact": "Tu impacto", Membership: "Membresía", "Change river": "Cambiar río",
  Areas: "Áreas", "Monitoring areas": "Áreas de monitoreo", "Create area": "Crear área", "Save area": "Guardar área", All: "Todo", River: "Río", Rain: "Lluvia", "Water quality": "Calidad del agua", Community: "Comunidad",
  "Compare with…": "Comparar con…", "Observation history": "Historial de observaciones", "Repeat this observation →": "Repetir esta observación →", "Same location · new observation": "Mismo lugar · nueva observación",
  "Sample data": "Datos de muestra", "Real data snapshot": "Datos reales (instantánea)", "Illustrative": "Ilustrativo", "Typical seasonal pattern": "Patrón estacional típico", "Scan station QR": "Escanear QR de estación", "Participate here": "Participar aquí", "View full station": "Ver estación completa",
};
export const tr = (s: string, lang: Language = state.language) => (lang === "ES" ? es[s] ?? s : s);
export const useT = () => { const { language } = useShared(); return (s: string) => tr(s, language); };
