# Uater UI audit and proposed refinements

Status: proposal. Nothing in `src/` was changed for this document. The mockups live in
`docs/proposals/before-after.html` (a standalone page, not part of the app build). Approved screens are untouched.

How to read it: each finding has an ID (A1, A2 …) that the mockup captions refer to.
"Evidence" is measured from the current code, not opinion. Priority is **P0** (highest impact, low risk), **P1**, **P2**.

The mockups are fidelity-level wireframes in Uater's own palette and type. They are not screenshots, and they were not
tested on devices. Treat sizes as proposals to validate in the real app.

---

## 1. Summary

Uater already has a strong identity: hand-drawn outlines, flat condition colors, the painted Water Journey, the spray wordmark.
The density problem is not the identity, it is that **every element uses the same loud treatment**. Outlines are 2 to 3 px on almost
everything, labels are mostly weight 800, and most groups are boxed. When everything is emphasised, nothing leads.

Measured in the stylesheets today:

| Signal | Count | Why it matters |
|---|---|---|
| Distinct `border-radius` values | 10+ (5, 6, 8, 10, 12, 13, 14, 16, 22, 30 px, plus pills) against a 3-step token scale (10 / 16 / 24) | Cards, chips and sheets feel related but not the same family |
| Borders declared at 2 px | 34 | Outline is the default separator, so grouping relies on lines not space |
| Borders declared at 3 px, 2.5 px | 9 | A second, heavier stroke competes with the 2 px one |
| Font declarations at weight 800 | 50+ across 5 sizes (counted from the most common declarations) | Little contrast between label, value and heading |
| Spacing tokens in use | 4 / 8 / 12 / 16 / 24 / 32 exist, but one-off gaps such as 6, 10 and 14 px appear in spot checks (not exhaustively counted) | Rhythm drifts between screens |

Principle for every proposal: **keep the outline for things you press, use surface tone for things you read.**

---

## 2. Prioritised findings

### P0: highest impact, lowest risk

**A1. One dominant message per screen (Today).**
Evidence: Today shows the scene, a large value, a status chip, a source pill, a "What changed?" card, a Water Journey card,
and a five-item rail at once. The primary message ("river flow is 52% of typical, below typical") competes with two cards of similar weight.
Proposal: make the value + status the only filled, outlined element above the fold. "What changed?" stays a card but collapses to one line
with a quiet surface (no outline) until opened; Water Journey becomes a single text row with a chevron.
Benefit: the eye lands on the condition first, then the two secondary paths. Nothing is removed.
Effort: low (CSS and one wrapper). Risk: low.

**A2. Replace outline-as-separator with surface contrast (Technical Details lower area).**
Evidence: after the chart there are up to eight stacked blocks (values, takeaway, actions, why it matters, seasonal pattern, river life,
accordions, data source). Several carry their own outline, so the page reads as a stack of boxes.
Proposal: keep a box only for value cards and accordions. Takeaway, why it matters and data source become plain text sections separated by a
1 px tint divider and 24 px of space. Accordions use a tinted surface and no outline until focused.
Benefit: fewer competing edges, shorter perceived length, same content. Effort: medium. Risk: low.

**A3. One card radius system.**
Evidence: 10+ radii in use.
Proposal: three radii only. 10 px for small elements inside cards (value cards, inputs), 16 px for cards and accordions, 24 px for sheets and
the Today glass cards. Nested rule: inner radius = outer radius minus the padding between them, floored at 10. Pills stay fully round.
Benefit: cards read as one family, nested shapes stop clashing at corners. Effort: low (token swap). Risk: low, visual only.

**A4. A real type scale (labels vs values vs headings).**
Evidence: weight 800 is the default for labels, buttons, chips, values and headings.
Proposal: five roles.
- Title 28/32, 700
- Section heading 18/24, 700
- Value 22/26, 700 (numbers only, Rubik)
- Label and button 15/20, 600
- Supporting text 13/18, 500, soft teal
Reserve 800 for the one primary value and the active tab.
Benefit: scan order becomes title, value, label, support without extra boxes. Effort: low. Risk: low.

### P1: clear gain, needs some layout work

**A5. Explore top overlay: one control row, not three stacked rows.**
Evidence: title, three tabs, helper line, selector + status, then Map | List, then a right stack and a bottom group. That is about 14 controls competing over the map.
Proposal: keep tabs and selector, but fold the helper text into the status line ("River flow · 52% of typical today"), keep Map | List and the control stack, and keep Legend / Prototype as one quiet group. The map remains the largest element.
Benefit: about 30 px of vertical space returned to the map (estimate). Effort: medium. Risk: medium (state wiring is unchanged but layout touches the sheet offsets).

**A6. Primary vs secondary actions.**
Evidence: "Technical Details", "See monitoring locations", "View data table", "Download CSV", "Open detailed comparison" can all appear in one view as outlined buttons of similar size.
Proposal: one filled action per view. Examples: Technical Details is the filled/primary link on Today's card; Download CSV is primary and View data table secondary on charts; everything else is a text link with an icon.
Benefit: the next step is obvious. Effort: low. Risk: low.

**A7. Collapse repeated labels.**
Evidence: eyebrow labels such as "TECHNICAL DETAILS" plus the title plus a chart subtitle say the same thing on several screens.
Proposal: keep the eyebrow only where it adds a different idea (step counters, "Compare signals"), drop it where the title already names the context.
Benefit: less noise above the fold. Effort: low. Risk: low.

**A8. Quiet the active tab and chip treatment.**
Evidence: selected states use a full river-blue fill, a 2 px outline and bold text at once.
Proposal: selected = condition-color fill, unselected = tinted surface with a hairline border. Remove the outline from selected so the fill does the work.
Benefit: selection reads faster and the row looks lighter. Effort: low. Risk: low.

### P2: polish

**A9. Spacing drift.** Replace one-off gaps (6, 10, 14, 18, 20) with the 4/8/12/16/24/32 tokens. Effort: medium (many files), risk: low.

**A10. Chart chrome.** Keep gridlines at 12% teal, remove the card outline around charts on Technical Details so the plot gets the full width, keep the card on Explore sheets. Effort: low.

**A11. Shadows.** The app is mostly flat already. Keep it: do not add shadows to separate surfaces, use tone.

**A12. Touch targets.** Already 44 px or more everywhere audited. No change needed. Keep the hit-area approach.

---

## 3. What stays exactly as it is

Palette, the condition colors, the spray wordmark, the Water Journey painting, the hand-drawn icon style, the bottom navigation and its Contribute disc, chart content and data, all copy, all flows.

---

## 4. Proposed token changes (for review, not applied)

```
--radius-sm: 10px;  --radius-md: 16px;  --radius-lg: 24px;      /* unchanged names, enforce use */
--surface-0: #e8f7ff;                       /* app card */
--surface-1: rgb(18 63 74 / 5%);            /* quiet section tint */
--surface-2: rgb(18 63 74 / 9%);            /* accordion / value-card tint */
--line-soft: rgb(18 63 74 / 14%);           /* dividers */
--stroke-ui: 2px;                           /* interactive outlines only */
```

Rule of thumb: interactive = outline + fill, informational = tint, structure = divider or space.

---

## 5. Suggested order of work

1. A3 radius and A4 type scale (token level, one pass, reversible).
2. A2 and A6 on the Technical Details screens, then A1 on Today.
3. A5 and A8 on Explore.
4. A7, A9, A10 as cleanup.

Validate each step in the running app at 360, 390 and 430 px before moving on. After each step, re-check the accessibility items already in place: 44 px targets, contrast of selected pills, and no change to chart data.

---

## 6. Before / after mockups

Open `docs/proposals/before-after.html` in a browser. It contains three side-by-side comparisons:

1. Technical Details lower area (A2, A3, A4, A6).
2. Today (A1, A6).
3. Explore top overlay (A5, A8).

Each mockup names the finding IDs it illustrates (A1, A2 …) in its caption.

---

## 7. Implementation status (P0 applied)

Applied in `src/design-system/refine.css` (loaded last) and a weight pass over the shared stylesheets:

- **A3 radii:** card radii were already on the 10 / 16 / 24 tokens. The extra radii found by the count belong to pills (already fully round), Water Journey and onboarding (not touched). The remaining strays (progress segments, toast) now use the scale.
- **A4 type scale:** 46 Figtree declarations at weight 800 moved to 700 across the extended and design-system stylesheets. Rubik headings and values, the Today value, Water Journey and onboarding keep their weights.
- **A2 Technical Details lower area:** this was already mostly done (takeaway, why it matters and data source are divider sections, accordions only boxed). Remaining outlined cards on those screens were softened.
- **A1 Today:** "What changed?" and Water Journey now use a lighter 1.5 px outline at reduced opacity, so the condition value leads.

Not applied: A5 to A12.
Not verified visually in a browser.
