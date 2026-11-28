# Uater Icon System

Single source: `src/design-system/icons.tsx`. One concept = one icon = one component. Never redraw an icon on a screen: use `<Icon name="..." />` or `<Marker kind="..." />`.

## Variants
- **Size:** 16, 20, 24, 32, 40 (`size` prop). Do not scale instances any other way.
- **Tone (`Icon`):** `default`, `active`, `inverse`, `disabled`. Do not recolor paths per screen.
- **Marker state:** `default`, `selected`, `disabled`, `legend`. Selected changes only scale, halo and ring. The glyph is identical.

## Conditions (what is measured)
| Concept | Icon | Drawing |
|---|---|---|
| Rainfall | `rain` | cloud with 3 drops |
| River flow | `river` | 3 flowing wave lines |
| Groundwater | `ground` | brown ground layers over a blue groundwater layer |
| Water quality | `quality` | flask |

## Monitoring sites (where and how it is measured)
| Concept | Marker | Drawing |
|---|---|---|
| River gauge | `river` | blue circle with waves |
| Rain gauge | `rain` | blue hexagon with drop |
| Groundwater well | `ground` | terracotta square with well |
| Water-quality site | `quality` | purple inverted triangle with flask |
| Utility icon for a well | `well` | outlined well |

## Community
`observation` (orange triangle), `need` (teal circle), `project` (olive diamond; `ProjectMarker` adds the project-type glyph), `place` (blue diamond).

## Explore modes
`conditions` (waves), `monitoring` (bars), `community` (person). The drawing does not change between active and inactive; only color and fill change.

## Utility
`back`, `search`, `filter` (sliders), `locate` (crosshair), `zoomin`, `zoomout`, `map`, `list`, `bookmark` (Save place), `close`, `info`, `down`, `chevron`, `check`, `calendar`, `settings` (gear), `pin`, `refresh`, `help` (hand and drop), `alert`, `clock`, `camera`, `leaf`.

## Bottom navigation
`today`, `explore`, `contribute`, `events`, `myriver` (drop over two waves, so it is distinct from River flow). Geometry is the same on every screen.

## What was consolidated
- Three separate icon sets (Today, extended screens, bottom nav) now share one.
- The Settings icon was the same sliders drawing as Filter. Settings is now a gear; Filter keeps the sliders.
- Groundwater condition previously used a plain stacked-diamond line icon. It now uses the brown and blue layered icon, and the Groundwater well stays separate.
- Water quality had an info-circle stand-in. It now has the flask.
- Two marker systems (`MapMarker`, `MonitorMarker`) are now thin wrappers over `Marker`.
- Search and locate were drawn inline in Explore, the onboarding check and the chart period chevron were inline too. All now use the shared icons.
- My River used the same three waves as River flow. It now has its own drawing.

Not changed: project-type glyphs (`design-system/projects.tsx`) and wildlife illustrations. They are taxonomy art, not UI icons.
