import type { ProjectTypeId, ScopeId, StatusKind } from "../design-system/projects";

/** Prototype project list built from the PIE-Rivers inventory names. Only names, scope and any status/date
 *  stated in the brief are used. Everything else is marked as not provided. Locations are approximate. */
export type Project = {
  id: string; name: string; scope: ScopeId; type: ProjectTypeId;
  status: StatusKind; statusLabel: string;
  municipality?: string;
  loc?: { lat: number; lon: number };
  summary?: string; changed?: string;
};
const U = "Date not provided";
export const projects: Project[] = [
  { id: "larkin-dam", name: "Larkin Dam Removal", scope: "parker", type: "connectivity", status: "completed", statusLabel: "Completed", municipality: "Newbury, MA", loc: { lat: 42.78, lon: -70.93 }, summary: "Removed a barrier to improve river continuity.", changed: "The barrier was removed to restore a more continuous river channel." },
  { id: "south-middleton-dam", name: "South Middleton Dam Removal", scope: "ipswich", type: "connectivity", status: "completed", statusLabel: "Completed", municipality: "Middleton, MA", loc: { lat: 42.585, lon: -71.03 }, summary: "Dam removal to improve river continuity." },
  { id: "curtis-pond-dam", name: "Curtis Pond Dam Removal", scope: "regional", type: "connectivity", status: "unknown", statusLabel: U },
  { id: "ten-dams", name: "Removal of 10 Dams in Massachusetts", scope: "regional", type: "connectivity", status: "unknown", statusLabel: U },
  { id: "crooked-pond-culvert", name: "Crooked Pond Brook Culvert Replacement", scope: "regional", type: "connectivity", status: "unknown", statusLabel: U },
  { id: "stream-continuity-survey", name: "PIE Rivers Stream Continuity Survey", scope: "regional", type: "connectivity", status: "unknown", statusLabel: U, summary: "Survey of road-stream crossings across the region." },
  { id: "castle-neck", name: "Castle Neck Salt Marsh Restoration", scope: "greatmarsh", type: "coastal", status: "unknown", statusLabel: U, loc: { lat: 42.68, lon: -70.77 } },
  { id: "kents-island", name: "Kent’s Island Creek Restoration", scope: "greatmarsh", type: "coastal", status: "unknown", statusLabel: U, loc: { lat: 42.8, lon: -70.85 } },
  { id: "marsh-barriers", name: "Great Marsh Barriers Assessment", scope: "greatmarsh", type: "coastal", status: "unknown", statusLabel: U, loc: { lat: 42.75, lon: -70.82 } },
  { id: "phragmites-stage-pool", name: "Invasive Phragmites Eradication – Stage Pool, Plum Island", scope: "greatmarsh", type: "coastal", status: "ongoing", statusLabel: "Ongoing since 2008", loc: { lat: 42.77, lon: -70.8 } },
  { id: "eelgrass", name: "Eelgrass Restoration in Plum Island Sound and Essex Bay", scope: "greatmarsh", type: "coastal", status: "unknown", statusLabel: U, loc: { lat: 42.72, lon: -70.78 } },
  { id: "recipe-resiliency", name: "Recipe for Resiliency", scope: "regional", type: "conservation", status: "unknown", statusLabel: U },
  { id: "rotary-toolkit", name: "Rotary Grant Funded Toolkit for Water Conservation and Advocacy", scope: "regional", type: "conservation", status: "unknown", statusLabel: U },
  { id: "ipswich-resiliency", name: "Ipswich River Resiliency and Coastal Bank Stabilization Project", scope: "ipswich", type: "conservation", status: "unknown", statusLabel: U, loc: { lat: 42.68, lon: -70.84 } },
  { id: "essex-wastewater", name: "Essex Wastewater System Monitoring and Technical Support", scope: "essex", type: "quality", status: "unknown", statusLabel: U, municipality: "Essex, MA", loc: { lat: 42.63, lon: -70.78 } },
  { id: "merrimack-stormwater", name: "Merrimack Valley Stormwater Collaborative", scope: "regional", type: "quality", status: "active", statusLabel: "Active since 2015" },
  { id: "alewife-brook", name: "Alewife Brook Sustainable Management Plan", scope: "regional", type: "quality", status: "unknown", statusLabel: U },
  { id: "rough-meadows", name: "Rough Meadows Sanctuary", scope: "regional", type: "habitat", status: "unknown", statusLabel: U },
  { id: "essex-county-stewardship", name: "Promoting Natural Resources Stewardship and Managing Growth Wisely in Essex County", scope: "regional", type: "habitat", status: "unknown", statusLabel: U },
  { id: "suburban-heterogeneity", name: "Heterogeneity in a Suburban River Network", scope: "regional", type: "research", status: "unknown", statusLabel: U },
];
export const projectById = (id: string) => projects.find((p) => p.id === id);
