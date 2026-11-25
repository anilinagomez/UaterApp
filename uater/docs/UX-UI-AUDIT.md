# UX/UI AUDIT — Findings & Recommendations

**Product:** Uater (Ipswich / Parker River watershed app). **Scope:** onboarding, the five bottom-nav destinations (Today, Explore, Contribute, Events, My River), and the extended screens (Technical Details, Missions, Projects, Wildlife, Water Journey, Station profiles, Compare Signals).

## 0. Audit Overview

**Method and limits (read first).** This audit was done on the *code* behind the Figma design: component CSS, design tokens, markup and accessibility attributes, plus computed contrast ratios. I did not review each screen visually, and I could not write to Figma, so there is no Figma page. This document is the deliverable that would populate the page's eight sections. Screenshots and numbered annotations need to be added in Figma (see section 4 for the frame to annotate per finding).

**Verification labels.** *Confirmed (code/calc)* means shown by source or a computed number. *Requires testing* means it needs the running app, a device, a screen reader, or users. No user research exists, so nothing here is a research finding. Where I judge something, it is marked as judgement.

**What is already strong (preserve):** a consistent token system (`tokens.css`); 44-48 px minimum targets on the shared `Button`, `Chip`, `Toggle` and nav; `aria-pressed` and `aria-current` used correctly in shared components; modals have `role="dialog"`, `aria-modal` and Escape-to-close; 126 `aria-label`s across 241 buttons; decorative icons are `aria-hidden`; reduced-motion handling exists; plain-language measure captions ("of typical rainfall").

## 1. Executive Summary

The app has a coherent brand and a sensible, plain-language core (three measures shown as percent of typical). The main risks are (a) **chart and secondary-text contrast** below WCAG AA, (b) **meaning that depends on color or illustration alone** in the Today scene and charts, (c) **a gesture-driven Today screen** without a confirmed non-drag alternative, (d) **two overlapping entry points to the same detail** and a broad extended feature set that raises navigation depth, and (e) **inconsistent states** (loading / empty / error) across data screens. None of these block the core "check the river today" task; the highest-impact ones are accessibility.

Counts: Critical 0, High 4, Medium 9, Low 5.

## 2. Critical and High-Priority Findings

| # | Screen / Component | Finding | UX Principle | User Impact | Sev. | Recommendation | Verification |
|---|---|---|---|---|---|---|---|
| 1 | Shared charts (`design-system/charts`, tokens `--chart-reference` #8fa3af, `--chart-series-secondary` #e86a50, `--chart-eco` #d2705c, `--chart-comparison` #c9772e, `--chart-series-rain` #5b9bc5) | Series and reference lines on the card background (#e8f7ff) measure 2.39:1 (reference), 2.90:1 (secondary), 3.09:1 (eco), 3.11:1 (comparison), 2.76:1 (rain). WCAG 1.4.11 needs 3:1 for graphical objects that carry information. Reference and secondary-series fail. | WCAG 1.4.11; Aesthetic-usability effect | Low-vision users and anyone in sunlight cannot reliably read the comparison/reference line, which is the point of Compare Signals. | High | Darken `--chart-reference` to about #5f7684 (above 4.5:1) and `--chart-series-secondary` to about #c8452b (above 3:1). Add a non-color cue to each series: distinct dash pattern or end-point marker plus direct labels. Keep hues; only lightness changes. | Confirmed (calc); direct-label need requires testing |
| 2 | Charts and Today scene | Meaning is carried by color and illustration (e.g. rain vs groundwater lines, orange/red marker states, fish/water level art). | WCAG 1.4.1; Gestalt similarity | Color-blind users (about 1 in 12 men) can mix up series; screen-reader users get no equivalent of the scene. | High | Every chart gets a text summary ("Groundwater is 72% of typical, lower than last month") reachable by keyboard, and series differ by dash/marker as well as color. Scene gets one live-region sentence per measure. | Requires testing with a screen reader and color-blindness simulation |
| 3 | Today scene (`App.tsx`, drag handlers near L570-690) | The measure scene responds to a vertical drag (`dragStart`/`endY`). Whether tap, keyboard and button alternatives exist for every drag outcome was not confirmed. WCAG 2.2 SC 2.5.7 requires a single-pointer alternative. | WCAG 2.5.7; Flexibility and efficiency | Users with motor impairments, switch or keyboard users may be unable to change measure or open "What changed?". | High | Provide visible buttons (the existing measure switcher/chips) that do exactly what the drag does, and make the sheet open on Enter/Space. Confirm each drag result has a tap equivalent. | Requires testing |
| 4 | Measure copy vs value (`App.tsx` `measures`) | Groundwater is 72% yet its explanation begins "Low groundwater means...", while rainfall at 58% says "Less rain than usual". The wording states a condition regardless of the number; if the value is 72% the user may read it as contradictory. | Match with real world; Error prevention | Users doubt data accuracy; trust is the product's core. | High | Make explanation copy conditional on the status band (below / near / above typical) and show the band as a visible word beside the number, not in the sentence only. Document the band thresholds in one place. | Confirmed (code); copy intent requires owner check |

## 3. Screen-by-Screen Audit

Annotate the numbered items on each frame in Figma.

**Onboarding (river picker + animated logo).**
1. *(Medium)* The logo animation loops for 13.5 s with no pause control. WCAG 2.2.2 requires a way to pause moving content that runs over 5 s and starts automatically. It is decorative and a reduced-motion still exists, so impact is moderate. Add a pause control or stop after one cycle. *Requires testing.*
2. *(Low)* Logo and the animation vapor state rely on a pale background tint at 10% opacity for the empty letters; low contrast during the first 0.3 s means the wordmark looks absent. Show a faint outline at about 20% so the name is always legible. *Confirmed (code).*
3. *(Low)* Choosing a river is the only decision; this is good (Hick's Law). Keep error text tied to the cards with `aria-describedby`. *Requires testing.*

**Today.**
4. *(Medium)* Three measures plus the "What changed?" overlay plus a Water Journey card: the overlay now holds "View on map" and "Technical Details" (good progressive disclosure), but the labels of the two destinations are not discoverable until the overlay opens. Add a one-line hint ("Map and details") on the collapsed handle. *Judgement.*
5. *(Medium)* "Water Journey" is a sibling of the status content, so an educational module competes with the daily answer. Keep, but visually subordinate it (one line, text link style). *Judgement; requires testing.*
6. *(Medium)* Captions at 12-13 px are used for the key qualifiers ("of typical river flow"). The qualifier is what makes the percent meaningful. Raise to at least 14 px. *Confirmed (code).*

**Explore (map).**
7. *(Medium)* The map is the main way to find locations; there is a Map/List toggle (good). Confirm the List view has full parity (same filters, same selection sheet) so keyboard and screen-reader users are not blocked by the map. *Requires testing.*
8. *(Low)* Marker colors (gauge #6b3fa0, project #6b7a2a) are near in luminance for some color-blind users. Pair with different shapes. *Requires testing.*

**Contribute and Missions.**
9. *(Medium)* "Contribute" is the raised center nav button, which is a good emphasis but visually promotes it above Today for every session. Make sure it is a real, single, clear task (submit an observation) and that Missions live inside it rather than as a second entry. *Judgement.*
10. *(Medium)* No visible save/submit confirmation or error pattern could be confirmed on contribution forms. Show an inline success state with an undo, and field-level errors linked with `aria-describedby`. *Requires testing.*

**Events, My River, Settings.**
11. *(Low)* Check that "My River", the river switcher and Settings do not each offer the watershed change. One place only (Jakob's Law: Settings). *Requires testing.*

**Technical Details, Compare Signals, Over Time.**
12. *(Medium)* Charts, period control, comparison toggles and station links share one screen. Group them: chart first, then "Compare" as a single disclosure, with the period control fixed at the top. This cuts simultaneous choices (Hick, Miller). *Judgement.*
13. *(Medium)* Period control opens a modal with custom dates; confirm validation prevents end before start and shows the message beside the field. *Requires testing.*

**Projects (PIE-Rivers).**
14. *(Medium)* A filter modal plus a selected-project sheet plus a map: three layered surfaces. Show active filter count on the Filter button ("Filters (2)") and a one-tap "Clear". *Judgement.*

**Wildlife, Station profiles.**
15. *(Low)* Illustration-heavy; every illustration needs an alt (or `aria-hidden` if decorative). *Requires testing.*

## 4. Accessibility Findings (WCAG 2.2 AA)

| Item | Result | Verification |
|---|---|---|
| Body text `--teal-soft` #2b5560 on #e8f7ff | 7.46:1, passes | Confirmed (calc) |
| `--rain` #1f73bd text/number on card | 4.52:1, passes for large and normal text, margin is thin | Confirmed (calc) |
| `--ground` #9c3f12 on card | 6.12:1, passes | Confirmed (calc) |
| `--success` #2e7d4f on card | 4.61:1, passes narrowly | Confirmed (calc) |
| `--warning` #b8650f on card | 3.91:1, **fails** for normal-size text (needs 4.5:1); use only for large text or darken to about #9a5208 | Confirmed (calc) |
| White text on #4A90C2 (logo water color, if used for text) | 3.47:1, fails for normal text. Do not put text on this blue | Confirmed (calc) |
| Chart colors | See finding 1 | Confirmed (calc) |
| Target sizes | Shared Button 48, Chip 44, Toggle 44, nav 44+ wide: pass. Some CSS uses 20, 24, 28, 36 px fixed sizes (about 10 rules); each interactive one should reach 24 px minimum (2.5.8) and ideally 44 | Confirmed (code); which are interactive needs testing |
| Focus visibility | Focus-visible styles exist in 4 files with 3 px outlines, good. `.wj-node` sets `outline:none` but supplies a stroke replacement. Charts have custom keyboard handling | Confirmed (code); visual check needs testing |
| Dialogs | `role="dialog"`, `aria-modal`, Escape present. Focus trap and focus return not confirmed | Requires testing |
| Accessible names | 126 `aria-label`s; all icon-only buttons should be checked individually | Requires testing |
| Motion | Reduced-motion supported in 7 files. Auto-playing logo needs pause (see item 1 in section 3) | Confirmed (code) |
| Text scaling | Many fixed px font sizes; verify at 200% zoom and OS large text | Requires testing |
| Status messages | Confirm `aria-live` for measure switch, save success and errors (only one `role`/`aria-live` pattern was found in the shared design-system file) | Requires testing |

## 5. Design System Inconsistencies

1. *(Medium)* **Chart tokens vs. brand tokens duplicate hues.** `--chart-series-rain` (#5b9bc5) equals `--water-top`; `--chart-series-groundwater` (#8e4a2a) equals `--groundwater-top`, while the measure colors are `--rain` #1f73bd and `--ground` #9c3f12. The same concept (rain) has two blues on different screens. Pick one rain color for both scene and chart, or document the intent. *Confirmed (code).*
2. *(Medium)* **Two typographic scales.** The design system exposes `t-title-md`, `t-caption`, `t-number-xl`, but onboarding and extended CSS set `font:` shorthand directly (Rubik 800 36/38, Figtree 600 16/22). Map every screen to type tokens. *Confirmed (code).*
3. *(Low)* **Stroke and radius tokens exist but several components set raw px.** Move repeated values into `--space-*` and `--radius-*`. *Confirmed (code).*
4. *(Low)* **Three CSS entry files for extended UI** (`extended.css`, `features.css`, `index.css` at 747 lines) with overlapping button/sheet patterns (`x-modal-sheet`, `x-sheet`, `rs-*`, `ds-*`). Consolidate into shared `Sheet` and `Modal` components. *Confirmed (code).*
5. *(Low)* **Terminology.** "Technical Details", "Compare Signals", "Evidence", "Over Time", "Water Journey" and "What changed?" are different naming styles (feature, verb phrase, question). Pick a rule, for example nouns for destinations and questions only for explanatory overlays. *Judgement.*

## 6. User-Flow Improvements

| Flow | Today | Proposal | Principle | Trade-off |
|---|---|---|---|---|
| Check conditions, then see detail | Today, then "What changed?" overlay, then Technical Details | Keep. Add the hint in section 3 item 4 so the second step is discoverable. | Progressive disclosure; Recognition over recall | One extra line of text on the handle |
| Contribute an observation | Raised nav button, then form | Show progress ("Step 1 of 3") only if more than one step; end with success state and link to My River | Visibility of system status | Needs the actual form flow reviewed |
| Change watershed | Onboarding, River switcher, Settings | Single source of truth in the switcher; Settings links to it | Consistency; Jakob | None |
| Find a station | Map, sheet, profile | Back from profile returns to the same map position and selection | User control and freedom | Needs state retention |
| Filter projects | Filter modal | Count badge, "Clear all", result count in the header | Visibility of status; Error recovery | Slight header crowding |

**Missing or unverified states (Medium):** loading skeletons for data panels, empty state ("No readings for this period"), and error/offline state with retry. 108 matches for those words exist in code but they are not a shared pattern. Propose one `StateMessage` component (icon, one sentence, one action). Requires testing.

## 7. Before / After Proposals (high-priority only)

**Proposal A: chart legibility (finding 1-2).**
- Before: reference line #8fa3af 2.39:1, solid line for all series, color-only.
- After: reference #5f7684, secondary #c8452b, reference dashed (6 4), secondary with circle markers every point, direct end-labels, one-sentence text summary under each chart.
- Benefit: readable in sunlight and by color-blind users; no new feature. Trade-off: slightly busier chart. Hue and brand preserved.

**Proposal B: status wording (finding 4).**
- Before: "Low groundwater means..." beside 72%.
- After: a status word chip ("A bit below typical") derived from bands, then a conditional sentence.
- Assumption: thresholds are decided by IRWA hydrologists; I did not invent any.

**Proposal C: Today drag alternative (finding 3).**
- Before: drag to reveal. After: the same actions on a labelled button with a visible affordance.
- Trade-off: one additional control; confirm it fits the clean scene.

## 8. Prioritized Issue Matrix

| Severity | Count | Items |
|---|---|---|
| Critical | 0 | None found; no essential task is blocked based on code review |
| High | 4 | Chart contrast; color-only meaning; drag-only risk; measure copy vs value |
| Medium | 9 | Logo pause; Today discoverability; Water Journey weight; small captions; map/list parity; Contribute states; Technical Details density; filter feedback; terminology/type tokens and chart token duplication; warning color contrast; state components |
| Low | 5 | Logo empty-state legibility; marker shapes; fixed small sizes; CSS consolidation; watershed change duplication |

## Final Summary: Five Highest-Impact Changes

1. **Fix chart contrast and add non-color cues** (finding 1, 2). Biggest accessibility gain, small token edit.
2. **Guarantee a non-drag path for every Today gesture** (finding 3).
3. **Drive measure wording from status bands** so text never contradicts the number (finding 4).
4. **Create one loading / empty / error state component** and use it on every data screen.
5. **Reduce simultaneous choices on Technical Details and Projects** (group compare controls; filter count and clear).

## Assumptions and Items Needing Usability Testing

No user research was available. All "impact" statements are expected effects from established heuristics, not observed behavior. Screen-reader behavior, focus management, 200% zoom, and real-device target sizes all need testing. The Figma file itself was not read, so any difference between the Figma design and the built app is not covered.

## Resolution Log

Fixed in code:
- Finding 1 (chart contrast): `--chart-reference` #5f7684, `--chart-series-secondary` #c8452b, `--chart-eco` #b95540, `--chart-comparison` #a8581a. All now meet 3:1 on the card background.
- Warning color: `--warning` #9a5208, which passes 4.5:1 for text and for white on the status chip.
- Finding 4 (copy vs value): measure explanations now read "When ... is below typical", so they no longer contradict the number.
- Section 3 item 6: `.t-caption` raised from 13 to 14 px. The Today caption was already 18 px.
- Section 3 item 2: the empty-letter outline on the onboarding logo raised from 10% to 20%.
- Finding 3 (drag): the Today scene already supports keyboard arrows, wheel and buttons, so no change was made. Still worth a device check.

Not changed (need design decisions or testing): text summaries and non-color cues for charts (finding 2), logo pause control, state components, token consolidation.
