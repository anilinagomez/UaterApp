# UI Design Refinement Audit

**Priority order applied:** clarity first, consistency second, feedback third, personality fourth.

## Scope, method, limits

- This is a proposal document. **No approved screen was changed.** Any adopted change should be prototyped in a separate branch or Figma page and approved first.
- I could not write to Figma, and I did not review each screen visually. Evidence is from source: tokens, CSS (about 8,000 lines), component markup, and calculated contrast. "Figma" below means the change can be shown as a mockup or prototype; "Code" means it needs implementation to judge (real easing, focus, font loading, device sizes).
- Nothing here is validated by user research. Benefits are expected effects, not measured results.

**Evidence snapshot.** 39 `transition` declarations, most `ease` at 120-220 ms. 4 `:hover` rules and 10 `:active` rules. `linear` appears 25 times (mostly ambient loops). 2 shadow declarations in total (the design is intentionally flat with ink outlines). Radius values: 22 (7 uses), 16, 14, 13, 12, 8, 6, 5, 30, 999. Fonts: Figtree 500-800 and Rubik 800 loaded from Google Fonts with `display=swap`. Responsive breakpoints: 360, 379, 389, 420, 429, 600, 900 px, plus height queries at 500, 700, 760 px.

**Strengths to preserve:** the consistent ink outline (2.5-3.5 px), the storybook illustration set, the Rubik 800 headings with Figtree body, the pressed `translateY(2px)` feedback on buttons, 44-48 px targets, and the "of typical" language.

## 1. Clarity (High priority tier)

| # | Current | Problem / opportunity | Refinement | Principle | Benefit | Priority | Where |
|---|---|---|---|---|---|---|---|
| C1 | Today shows number, caption, status chip, and an explanation paragraph (all in measure color) in one stack | Four text layers compete; the explanation repeats what the chip and caption imply | Keep number + caption + chip as the primary read. Set the explanation in `--teal` at regular weight, not in the measure color, so color means "which measure", not "read this too". Keep the text itself | Hierarchy; Gestalt similarity | Faster scan; the number remains the hero | High | Figma |
| C2 | Today has "What changed?", and a "Water Journey" card as a sibling | Two secondary entries of different kinds (data vs. education) at the same weight | Keep both. Give "What changed?" the stronger border/fill and set Water Journey as a lighter single-line row | Progressive disclosure; Hick | Less competition with the daily answer | Medium | Figma |
| C3 | Extended titles combine an eyebrow ("HOW IT CONNECTS") and a title ("Water Journey") plus a lead sentence | Three lines before content on small phones | Drop the lead sentence where the eyebrow already carries it; keep eyebrow + title | Minimalist design | Content starts higher | Low | Figma |
| C4 | Terminology mixes "Technical Details", "Compare Signals", "Evidence", "Over Time" | Inconsistent label style | One rule: nouns for destinations, questions only for explanatory overlays | Consistency; Recognition | Predictable labels | Medium | Figma |
| C5 | Water Journey card copy: title, body, 1-2 chains, delay line, 2 buttons | Dense for a 358 px card | Collapse the delay line into the chain row's tail ("... 3 hours to days") only if the chain is short; otherwise keep. Test before changing | Miller; Progressive disclosure | Shorter card | Low | Requires testing |

## 2. Consistency (design system, typography, radii)

| # | Current | Problem | Refinement | Principle | Benefit | Priority | Where |
|---|---|---|---|---|---|---|---|
| S1 | Radii 5, 6, 8, 12, 13, 14, 16, 22, 30 and pills are used ad hoc though `--radius-sm/md/lg` (10/16/24) exist | Near-duplicates (13 vs 14, 22 vs 24) read as mistakes | Collapse to the token scale: 10, 16, 24, pill. Map 22 to `--radius-lg` (24) and 13/14 to `--radius-sm` | Consistency | Visible rhythm | Medium | Code |
| S2 | Nested shapes: 22 px card holding 14 px chips with 16 px padding | Inner radius should be outer minus padding where inner edges sit close to the outer (the card's corner, the card's header badge). With 16 px padding the difference is not obvious | Apply the rule only where a child sits within about 8 px of the parent edge; otherwise keep the token | Visual polish | Cleaner corners | Low | Code |
| S3 | `font:` shorthand set on many components with sizes 12, 13, 14, 15, 16, 17, 18, 22, 25, 34, 36 | Scale has too many near steps | Define 6 steps: 12 caption-min (avoid below 13), 14, 16, 18, 22, 34 and map components to them | Consistency; Typography | Easier hierarchy | Medium | Code |
| S4 | Font swap: Google CSS `display=swap`, Rubik only weight 800 | Fallback to a system font then swap shifts layout, notably on the large Today number and headings | Preload the two font files; use `size-adjust` fallback metrics or `display=optional` for Rubik; self-host to remove the third-party request | Typography; Doherty | No visible jump on first load | Medium | Code |
| S5 | Chart colors and brand colors: two blues for rain (#5b9bc5 chart vs #1f73bd measure) | Same concept, two colors | Choose one rain blue per context and document: scene = water-top, text = `--rain`; charts use `--rain` | Color systems; Consistency | Cohesion | Medium | Figma |
| S6 | Truncation: only one ellipsis rule in CSS; many places use `overflow-wrap:anywhere` | Long station or project names may break mid-word | Allow two-line clamp for list rows with the full name in the detail view; keep wrapping in detail text | Typography | Names stay readable | Low | Code |
| S7 | Underlines: only one link style (`.x-attrib a`) | Links elsewhere are buttons, fine; for in-text links set `text-underline-offset: 3px; text-decoration-thickness: 2px` to match the 2.5 px stroke | Consistency | Low | Code |

## 3. Feedback: microinteractions

| # | Current | Problem | Refinement | Principle | Benefit | Priority | Where |
|---|---|---|---|---|---|---|---|
| F1 | Buttons press with `translateY(2px)`; chips, toggles, cards and sheet rows have fewer pressed states (10 `:active` rules in total) | Uneven feedback | Add the same 2 px press to chips, toggle options, list rows, and the Water Journey chips and buttons. Add a darker fill step on press for the primary button | Visibility of status; Doherty (under 100 ms) | Every tap feels acknowledged | High | Code |
| F2 | Only 4 `:hover` rules | On tablet and desktop widths (>=900 px) controls give no hover cue | Add a hover fill lift for chips, buttons, and rows inside `@media (hover:hover)` only | Jakob | Desktop affordance without affecting touch | Low | Code |
| F3 | Focus ring: 3 px ink outline (3 px offset) in most places; Water Journey hotspots use a dashed white stroke | Ring colors differ by surface | Keep ink rings on light surfaces; on the painting use a white ring with an ink under-stroke so it reads on sky and soil | Accessibility (WCAG 2.4.7, 2.4.13) | Visible focus everywhere | High | Code |
| F4 | Error state for the river picker and forms | Error indication style not confirmed as shared | One error pattern: 2.5 px critical border, an icon, and one sentence, linked with `aria-describedby`; do not use color alone | Error recognition | Clear recovery | High | Figma + Code |
| F5 | Toast with `role="status"` on Today | Good. Duration and dismissal not confirmed | 4 s minimum, pause on focus or hover, no auto-dismiss for errors | WCAG 2.2.1 | Time to read | Low | Requires testing |
| F6 | Water Journey selection | Changing selection swaps card text instantly | Cross-fade the card title/body over 150 ms and keep the card height stable (min-height 178 px is already set) | Continuity | Less jarring | Low | Code |

## 4. Motion

Rules: motion must explain a change of place, state, or hierarchy; nothing is added for decoration.

| # | Current | Problem | Refinement | Principle | Benefit | Priority | Where |
|---|---|---|---|---|---|---|---|
| M1 | Transitions mostly `ease` 120-220 ms | `ease` is the default and has no character; sheets and overlays enter at the same speed as taps | Use two shared curves: *standard* `cubic-bezier(.2,.8,.2,1)` for entrances, *exit* `cubic-bezier(.4,0,1,1)` at 60-70% of the entrance time. Define as tokens | Motion consistency | Cohesive feel; exits do not linger | Medium | Code |
| M2 | Bottom sheets, filter modal and What-changed overlay | Entrances not confirmed as directional | Sheets slide up from the bottom (240 ms, standard curve); modals fade + 8 px rise. Closing reverses | Spatial continuity | Users keep a mental model of where things live | Medium | Code |
| M3 | Bottom nav pressing and active indicator | Indicator jumps | Slide the 4 px active bar between items (180 ms) | Continuity | Shows where you moved | Low | Code |
| M4 | Today measure change | Count-up animation 3.2 s with cubic ease-out; replays on each change | Shorten replays to 900 ms after the first load; the first load may stay at 3.2 s. Reduced motion shows the value at once (already handled) | Doherty; Aesthetic-usability | Less waiting on repeat views | Medium | Code |
| M5 | Springs | None | Use a small spring (stiffness about 300, damping about 24) only for the raised Contribute disc on press and for chip selection; everything else stays on curves | Purposeful motion | Memorable but restrained | Low | Code |
| M6 | Onboarding logo loop (13.5 s) and Water Journey ambient loops | Long continuous motion with no pause | Stop the logo after one full cycle, or add a pause control; pause Water Journey loops after 20 s or when the card is interacted with | WCAG 2.2.2 | Calmer, kinder to attention | Medium | Code |
| M7 | Reduced motion | Supported in 7 files | Make a single rule: under `prefers-reduced-motion` replace slides and loops with 100 ms fades, keep state changes | Accessibility | Consistent behavior | High | Code |

## 5. Brand identity

| # | Current | Opportunity | Refinement | Principle | Benefit | Priority | Where |
|---|---|---|---|---|---|---|---|
| B1 | Otter and plover are used in onboarding and the river switcher | Mascots disappear after onboarding | Use the active river's mascot in empty states, success toasts after a contribution, and My River header (small, 48 px) | Brand recall; Delight with purpose | Warmth where users need reassurance | Medium | Figma |
| B2 | Button yellow now #FFB547 | The brighter yellow appears on buttons, nav disc, markers | Keep it for the single primary action per screen; avoid on map markers so the action color keeps meaning | Color meaning | Clear primary action | Medium | Figma |
| B3 | Water Journey painting vs. Today scene art | Two illustration styles (painting vs. flat scene) | Align the ink outline weight and grain texture; reuse the grain on card surfaces at low opacity | Cohesion | One visual world | Low | Figma |
| B4 | Icons: 2.5 px ink stroke, round caps | Good; some custom icons in `App.tsx` (own `Icon`) vs. `DsIcon` | Merge the two icon sets into one so stroke and grid never diverge | Consistency | Fewer mismatches | Medium | Code |

## 6. Color systems and dark mode

| # | Current | Problem | Refinement | Principle | Benefit | Priority | Where |
|---|---|---|---|---|---|---|---|
| K1 | Surfaces: `--paper` and `--card` are both #e8f7ff | No depth separation between page and card; the outline does all the work | Keep flat style, but offset the page background slightly (a touch warmer or the paper texture) so cards read as raised without shadows | Gestalt figure/ground | Softer hierarchy | Medium | Figma |
| K2 | Status colors: warning now #9a5208, success #2e7d4f, critical #b3321c | Warning and critical can look similar to some color-blind users | Pair with distinct icons (triangle, circle-check, octagon) in chips; labels already carry meaning | WCAG 1.4.1 | Color-independent status | Medium | Figma |
| K3 | Dark mode exists only inside Water Journey (`?wjdark`) | Partial dark theme is inconsistent if exposed | Either ship dark for the whole app (tokens for paper, card, ink, chart series, status) or keep it hidden. Charts need their own dark series set at 3:1 | Consistency | Avoids a half-themed app | Medium | Figma (tokens) + Code |
| K4 | Measure colors: rain #1f73bd, river #1b5e86, ground #9c3f12 | Rain and river blues are close (4.5:1 and 7:1 on card) and easy to confuse | Increase the lightness gap between rain and river, or give river a teal shift | Perceived brightness; Similarity | Easier recognition | Low | Figma |

## 7. Visual polish and imagery

| # | Current | Refinement | Priority | Where |
|---|---|---|---|---|
| P1 | Painting crop with a 24 px fade into the app color | On wide screens the fade color must match the surrounding page; verify at 430 px max width | Low | Code |
| P2 | 2 shadow rules (title glow). The rest is flat | Keep. Document "no shadows" as a rule and list the one exception | Low | Figma |
| P3 | Stroke widths 2.5 px, 3 px, 3.5 px, 4.5 px mix | Use two: 2.5 px (controls, chips) and 3.5 px (cards, sheets) | Medium | Code |
| P4 | PNG assets (soil, fish, plants) up to hundreds of KB | Convert to WebP and size to display; keeps first paint fast | Low | Code |

## 8. Responsive design

| # | Current | Problem | Refinement | Priority | Where |
|---|---|---|---|---|---|
| R1 | Breakpoints at 360, 379, 389, 420, 429 px are close together | Many micro-states to test and maintain | Reduce to three: 360, 430, 900. Use `clamp()` for font and spacing between them | Medium | Code |
| R2 | Today scene uses height queries (500, 700, 760) and `visualViewport` | Good; verify with browser toolbars collapsing and landscape | Test on iOS Safari with dynamic toolbars; use `dvh` | Medium | Requires testing |
| R3 | Water Journey card max-width 430 centered | On tablets the painting stays phone size; fine. Ensure hotspots keep 44 px on small phones (320 px wide: runoff line is about 36 px on screen at 110 source units) | Raise runoff hit stroke to 140 for widths under 360 px | Low | Code |
| R4 | Text at 200% zoom | Fixed px line-heights on many components | Use unitless line-heights for body text | Medium | Code |

## 9. Accessibility checks for every proposal

- Contrast: all new colors must be at 4.5:1 for text and 3:1 for UI and chart marks. Recheck after K1, K4.
- Focus: F3 gives one rule across surfaces. Do not remove outlines when adding hover states.
- Motion: M7 applies to every animation in this list. M6 adds a pause.
- Targets: keep 44 px minimum (R3).
- Nothing here removes a feature or an essential piece of text. C1 and C3 move or soften text; they do not delete content that carries information.

## Recommended sequence

1. **Clarity and access (High):** C1, F3, F4, M7, F1.
2. **Consistency (Medium):** S1, S3, S4, S5, P3, B4, R1, M1.
3. **Feedback and flow:** M2, M4, M6, F6.
4. **Personality (Low, last):** B1, B3, M3, M5.

Each item should be mocked separately and checked with a small usability test (5-8 participants per flow) before shipping.
