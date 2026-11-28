# Uater typography and graphic vocabulary

Source of truth: `src/design-system/type.css` (loaded last). Tokens `--font-brand` and `--font-ui`.

## Two voices, two families
- **Brand and numbers: Rubik.** Screen titles, section headings, measurements. Tight tracking (-0.01em) on large sizes.
- **Interface: Figtree.** Labels, body, buttons, chips, chart labels, metadata. No tracking changes.
No other family is used. The spray wordmark in onboarding is custom lettering and is unchanged.

Fonts are loaded in `src/index.css`: Figtree 400 to 800, Rubik 700 and 800 (Rubik 700 was added so the 700 style renders as designed instead of falling back to 800).

## Reusable text styles
| Class | Spec | Use |
|---|---|---|
| `.t-display` | Rubik 700, 34/38 | Screen title |
| `.t-title` | Rubik 700, 28/32 | Large section title |
| `.t-section` | Rubik 700, 20/26 | Section heading |
| `.t-label` | Figtree 600, 15/20 | Buttons, chips, field labels |
| `.t-body` | Figtree 400, 16/24 | Body copy |
| `.t-support` | Figtree 500, 13/18, soft teal | Metadata, captions |
| `.t-value` | Rubik 700, 26/30, tabular | Selected values |
| `.t-value-xl` | Rubik 800, 52/54, tabular | Oversized single measurement (use once per screen) |
| `.t-num` | tabular numerals | Any changing or compared number |

## What changed in the app
- Tabular numerals on: the Today value, selected-value cards, condition chain, period range, source pill, data tables, fact lists and all chart axis and label text, so digits stay aligned while values change or are compared.
- Selected values are the largest type on a Technical Details screen (26/30, Rubik). "No observation" stays small.
- Eyebrow labels no longer force uppercase (sentence case, 13/18, soft tracking). Strings that are written in capitals in the content, such as "TECHNICAL DETAILS", still show as written.
- The chart takeaway label is no longer uppercase.

## Graphic vocabulary
- **Ripple rule:** a hand-drawn wave line (`.ds-ripple`, also applied to the divider sections on Technical Details) replaces straight dividers. It comes from the app's subject (water) and the hand-drawn outline style. Low contrast on purpose: structure, not decoration.
- **Condition color marks:** the five condition colors are the only accent colors; they appear on chart series, markers, chips, value cards and the condition chain.
- **Oversized numerals:** `.t-value-xl` is reserved for one headline measurement (as on Today). Not used elsewhere.
- Existing illustration (scene, Water Journey, wordmark) is untouched.

## Validation
Done: type check and production build.
Not done: contrast measurement of the new type on every background, a render at 360 to 430 px, and a check that Rubik and Figtree tabular figures render on all target devices (the browser falls back to proportional digits if a face lacks them).
Nothing was removed; no data, control, route or animation was changed.

## Today is protected
The approved Today screen is excluded from the refinement layers. In this pass I removed the rules from earlier audit work that had touched it: the softened outlines and lighter fill on the "What changed?" and Water Journey cards, tabular numerals on the big value and the card figures, and the weight drop from 800 to 700 on the card titles and links. Today's own styling and the changes you asked for on it specifically (source pill on one line, the Actions and learning button, "See monitoring locations") are unchanged. I could not diff against the originally approved build because the version history in this workspace is short, so compare Today against your approved design to be sure.
