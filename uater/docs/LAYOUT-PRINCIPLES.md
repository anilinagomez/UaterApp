# Uater layout principles

Learned from the Explore rebuild. Apply them to every screen.

## 1. One dominant thing
Each screen has one visual priority and gives it the most space. Today: the current condition. Explore: the map. Water Journey: the interactive watershed. Contribute: the current task. Events: the events. My River: the user's saved river information. Other controls support it and never compete with it.

## 2. Canvas plus floating UI
When the dominant element is spatial (map, painting), let it fill the screen from the top edge to the top of the fixed bottom nav. Controls float above it. Use a translucent pale-blue gradient behind the top controls only where needed for legibility. Never reserve a solid header block above the canvas. (Implementation: `.ex-root`, `.ex-canvas`, `.ex-ui` in `explore.css`.)

## 3. Progressive disclosure that keeps context
Reveal detail in bottom sheets, popovers, accordions and expandable rows. Do not remove or shrink the thing the user was looking at. Sheets use three states: peek (about 118 px), half (hugs its content, at most 45% of the usable height) and full (about 86%). The canvas stays visible and interactive above the sheet.

## 4. Floating controls
Map | List at the top-left, Filters at the top-right, a round control stack (search, locate, zoom) on the right edge, and metadata chips (Legend, Prototype) at the bottom-left. Minimum target 44 x 44 px, 16 px from the edge, 8 px between controls. Popovers open upward, are limited to 35% of the screen height, scroll inside, and close on a second tap or a mode change.

## 5. Spacing scale
8 px related items, 12 px small group, 16 px section separation, 24 px major sections. No arbitrary gaps.

## 6. Auto layout, never fixed text boxes
Components hug or fill their content and set only a minimum height (44 px for controls). Equal-width segmented tabs are one line with no wrapping. Dropdown labels truncate with an ellipsis, with a fixed 20 px chevron. Titles wrap on word boundaries, two lines at most, with no hyphenation. Two-column data blocks use `auto-fit` and stack on narrow screens.

## 7. Overflow rule
When text does not fit: add width, allow natural wrapping, cut redundant copy, change the layout. Shrink text only as a last step. Minimum sizes: body 16 px, metadata 14-15 px, buttons 16-18 px.

## 8. One selection treatment, fewer outlines
Active controls use a blue fill with white text and no second ring. Strong ink outlines are for primary controls, selected states and key cards. Supporting metadata (tags, legend and prototype chips) uses a lighter outline or none. Controls of the same role share one radius, border width and padding.

## 9. One action hierarchy
Each card has one primary action, at most one secondary action, and an icon-only close. Example: View station, Save place.

## 10. Short copy
Title, one key statement, one supporting sentence. Deeper detail appears after expansion. Keep three status concepts separate (location certainty, data availability, condition) and state each once.

## 11. Safe areas
Top UI respects the safe area (`--safe-top`). The canvas and sheets stop above the fixed bottom nav (`--nav-height`) so CTAs never sit behind it.
