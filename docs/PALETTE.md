# Uater palette

Source: `src/design-system/palette.css`. All variables are defined on `.x-app`, which wraps every screen except Today. Today renders outside it and keeps the original `:root` tokens, so it is unchanged.

Master: dark blue #214E73, river #4F84B7, rainfall #6BB6E3, sand #F1C46B, orange #E58734, earth #87624F, purple #7F72B8, green #63916B, sky gray #F4F7F9.
Neutrals: background #F4F7F9, surface #FFFFFF, inactive #E8EDF1, line #D6DFE6, secondary text #607585, primary text #214E73.
Per condition: surface, primary, dark foreground (as specified), plus an accessible chart stroke where the primary is too light.

| Condition | Surface | Primary (markers) | Foreground (text, selected chips) | Chart stroke |
|---|---|---|---|---|
| River flow | #DCE8F3 | #4F84B7 | #214E73 | #315F8F |
| Rainfall | #DFF0FA | #6BB6E3 | #276F99 | #3A95CC |
| Groundwater | #EFE6E0 | #87624F | #654535 | #87624F |
| Water use | #FBEADB | #E58734 | #A65315 | #CC6F1F |
| Water quality | #EDE9F6 | #7F72B8 | #59468F | #7F72B8 |
| Ecosystem | #E3EEE4 | #63916B | #396943 | n/a |

Measured contrast (WCAG ratio):
- Foregrounds on their surfaces: river 7.0, rainfall 4.7, groundwater 6.9, water use 4.6, quality 6.5, ecosystem 5.4. All pass AA for normal text.
- Foregrounds on #F4F7F9: 5.0 to 8.1. White text on the dark selected-chip colors: 5.4 to 8.7.
- Chart strokes on #F4F7F9: river 6.2 (approx), rainfall 3.07, groundwater 5.0, water use about 3.4, quality 3.9. All meet the 3:1 graphics threshold.
- Known shortfalls: secondary text #607585 on #F4F7F9 is 4.46, just under 4.5 (4.79 on white); it is the specified color. The two blue chart strokes differ by about 1.6:1 in luminance, so Rainfall and River flow rely on hue plus marker shape, chart type (bars in Actual values) and direct labels as well as color.

Not rethemed: Today, onboarding, Water Journey, and the Wildlife and Water Journey illustrations.

## Scope update: Today included
The UI tokens now live on `:root` (and `.x-app`), so Today, Water Journey chrome and every other screen share them.
Illustrations are separate: scene linework uses `--ill-line` (#123f4a), and the scene, rain, sky band, rain wash, wildlife art and Water Journey images keep their own literal colors and are not touched by the palette tokens.
Decision to confirm: the Today screen's full-bleed sky (the phone background behind the scene, plus the sky band and rain wash) is part of the illustration, so it keeps its original sky blue. Cards, buttons, navigation, text, the measure rail and status chips use the new palette.
