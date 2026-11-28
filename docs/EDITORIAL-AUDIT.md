# Uater editorial and interaction audit

Status: proposal only. No file in `src/` was changed for this document, so every existing feature, control, data value and approved screen is exactly as it was. Proposals are separate and need approval per item before they touch the app.

Constraints honored in every proposal: nothing is removed; button locations and navigation logic stay; approved animations stay (spray wordmark fill, rain/river scene, Water Journey); no invented data in functional screens. Where a mockup needs a number it is labelled as a layout placeholder.

What was checked: the code and structure of Today, Explore, Technical Details, Contribute, Events, My River, onboarding and Water Journey. Not done: a live walkthrough on devices, and screen-reader testing. Findings about density or reading order come from the markup and styles, not from user testing.

---

## 1. What already gives Uater its identity (protect it)

- A hand-drawn, outlined graphic language with flat condition colors (river deep teal-blue, rainfall sky blue, groundwater brown, water use orange, quality purple).
- Illustration that carries meaning: the painted Water Journey, the rain and river scene on Today.
- Honest data labelling: Live, Real data snapshot, Illustrative.
- A single iconography system and one marker language shared by map, legend and chips.

Anything below should extend these, not replace them.

---

## 2. Audit by screen

### Today
- **Strength:** the scene and the big value give a clear first read.
- **Issue E1:** three things claim attention at once below the value (source pill, "What changed?", Water Journey). The value is the story; the rest are paths.
- **Issue E2:** the scene is atmosphere. It does not yet tell the user how the three conditions relate (rain feeds groundwater feeds river), which is the app's core idea.
- **Interaction gap:** the measure rail changes the whole view, but the change is a swap, not an explanation of what moved.

### Explore
- **Strength:** the map is the main surface, controls are grouped, selection has a clear sheet.
- **Issue E3:** the top stack (title, tabs, helper text, selector, status) is the heaviest part of the screen and the map starts below it.
- **Opportunity:** the map could answer "where is the story" instead of only "where are the points".

### Technical Details
- **Strength:** values, chart and interpretation are now ordered by importance.
- **Issue E4:** reading order is correct but every section looks alike, so a long page has no pacing. There is no point where the screen says "this is the conclusion".
- **Opportunity:** period changes and series additions are instant swaps; users cannot see what changed.

### Contribute, Events, My River
- **Strength:** consistent controls, clear community vs official labelling.
- **Issue E5:** list-heavy layouts repeat one card shape. Hierarchy within the lists relies on bold text, not on scale or position.

### Onboarding, Water Journey
- Approved, expressive, and not touched.

---

## 3. Proposed refinements, prioritised

### P0: improve hierarchy without adding anything

**R1. Headline-first Today (fixes E1).**
Treat the value plus status as a headline sentence in larger scale ("Ipswich River is at 52% of typical"), with the source pill as its byline. Demote "What changed?" and Water Journey to text-weight rows. No data added: the sentence is built from the existing value and status.
Benefit: one dominant message, two visible paths. Risk: low. Needs approval because Today is a flagship screen.

**R2. Pacing on Technical Details (fixes E4).**
Give the page two moments of emphasis only: the selected values and the takeaway. Everything after the takeaway steps down in scale and tone (supporting text, accordions). Use scale and white space, not new containers.
Benefit: a reader can skim to the conclusion. Risk: low.

**R3. Fold Explore's helper text into the status line (fixes E3).**
Already a candidate in the earlier audit (A5). It returns about 30 px to the map.

### P1: meaningful motion and feedback

All motion must explain a change, last under 300 ms, and respect the reduced-motion setting.

**R4. Period change redraw.** When the viewing period changes, the series draws left to right once. It shows that the data is new, not just the axis.
**R5. Selected-date pill glide.** The date pill and markers already follow the finger. On tap-to-select, glide to the point instead of jumping, so the relationship between pill and point is visible.
**R6. Added-series entrance.** When a Compare with pill is turned on, the new line fades in and its value card slides into the row. Turning it off reverses this.
**R7. Press feedback.** Already a 2 px press state on controls. Keep as the only feedback pattern; avoid adding ripples or bounces.
Avoided on purpose: confetti, streaks, badges, looping ambient motion.

### P1: contextual storytelling and discovery

**R8. Condition chain strip (addresses E2).**
A thin, optional strip on Today and Technical Details showing rainfall, groundwater and river flow as three linked marks, each in its condition color, each carrying the existing real value and status ("Below typical" and so on). Tapping a mark opens that condition. It is a function of data already in the app, so no fictional content.
Benefit: the core idea of the app is visible, and it gives a discovery path between conditions.
Risk: medium (new component; needs approval for placement).

**R9. Functional illustration.** Keep Water Journey as the explanatory illustration; add a small state-aware cue to Technical Details only where it already exists (the groundwater depth diagram). Do not add decorative illustration elsewhere.

**R10. Progressive disclosure, formalised.** Primary reading above the fold; methodology, evidence and measurement explanations behind accordions (already true). Add one rule: no more than two accordions open at once.

### P2: system

**R11. Radii, borders and type roles** as in `UI-DESIGN-AUDIT.md` (A3, A4, A8).
**R12. Editorial composition rule for list screens (fixes E5).** Lead each list with one larger item (next event, most relevant mission) and show the rest in a quieter row style. Uses existing items; nothing added.

---

## 4. Accessibility and responsiveness checks to carry into any change

- Touch targets 44 px or more (current controls pass).
- Contrast: condition colors pass for graphics; text on filled rainfall pills uses dark text. Re-check any new tint.
- Reduced motion: every proposed animation has a no-motion equivalent (state change without transition).
- Screen reader: every chart keeps its text alternative and selected-date live region; any new strip needs the same.
- Widths: 360 to 430 px. The three Explore tabs are the tightest row and set the limit for any new header content.
- Do not rely on color alone: keep direct labels, line vs bar encoding, marker shapes.

---

## 5. Validation plan after approval

For each approved item: type check and build; run the app at 360, 390 and 430 px; walk Today, Explore, each Technical Details state, Contribute flow and My River; confirm Back, bottom navigation and Actions and learning still behave; confirm no real data was altered; compare against the content inventory in `TECHNICAL-DETAILS-INVENTORY.md`.

## 6. Open decisions

1. Which of R1 and R8 may touch Today (they change a flagship screen).
2. Whether motion (R4 to R6) is wanted at all in the first release, given the "no distracting motion" brief.
3. Whether R12 may reorder list screens (it changes emphasis, not content).

Mockups of R1, R2 and R8 are in `docs/proposals/editorial-compositions.html`.
