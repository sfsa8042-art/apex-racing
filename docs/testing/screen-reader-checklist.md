# Manual screen-reader checklist

Automated checks (axe-core, keyboard journeys) do not prove WCAG conformance. Run this
checklist with at least **NVDA + Firefox (Windows)** and **VoiceOver + Safari (macOS)**;
TalkBack + Chrome (Android) for the mobile layout. Record the screen-reader version, browser
version and pass/fail with notes for each line.

## Global
- [ ] The skip link is announced first and moves focus to the main content.
- [ ] Landmarks are announced: banner, main navigation, main, contentinfo (landing).
- [ ] The current page in the sidebar is announced as "current page".
- [ ] The language switch announces its group name and the pressed state of RU / EN; switching changes the document language (pronunciation changes).
- [ ] Icon-only controls (profile, zoom, pan, close) announce a meaningful name.

## Telemetry upload
- [ ] The drop zone is reachable by Tab and announced as a button that opens a file picker.
- [ ] "Try the sample lap" is announced as such; the sample-data badge is announced on the analysis.
- [ ] An invalid file produces an alert that is read automatically, including the guidance text.
- [ ] The processing state is announced (status) and completion moves focus into the summary dialog.

## Summary dialog
- [ ] Announced as a dialog with its title; focus starts on "Full analysis".
- [ ] Tab and Shift+Tab stay inside the dialog; Escape closes it and focus returns to where it was.

## Charts
- [ ] The telemetry chart is announced with its keyboard instructions.
- [ ] Arrow keys move the cursor and the live region reads distance and channel values with units, stating that values are interpolated between recorded samples.
- [ ] + / − / [ / ] / 0 change the visible range; the range text ("1.70 km – 2.26 km · 14.0% of lap") is announced.
- [ ] The "Recorded samples / Aggregated" indicator is reachable and its explanation is read.
- [ ] The delta chart's label explains the sign convention (above zero = slower).

## Track map
- [ ] One tab stop; the instructions are announced on focus.
- [ ] Left/Right move along the lap and the position text (distance, speed, throttle, brake, corner) is read.
- [ ] Up/Down jump between corners; Enter opens the corner in the analysis panel and the panel change is perceivable.
- [ ] Speed and time-delta legends are read as text with numeric ranges and units.

## Analysis panel
- [ ] Tabs are announced as a tab list with selected state; arrow keys switch tabs.
- [ ] Findings expose expanded/collapsed state; severity is read as text (not only colour).

## Secondary pages
- [ ] Dashboard: the recent-laps table is announced with column headers; the scrollable region is labelled.
- [ ] Sessions: filter buttons announce pressed state and counts.
- [ ] Profile: the delete confirmation is announced as an alert dialog; Cancel is focused.
- [ ] Academy: module buttons announce pressed (selected) state; lesson view close button is named.

## Mobile (TalkBack / VoiceOver iOS)
- [ ] The Menu button announces expanded/collapsed; the navigation list is reachable by swipe.
- [ ] The workspace view switch announces pressed state for Overview / Charts / Track map / Analysis.
