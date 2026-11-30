# Real telemetry validation checklist

**Status: not yet performed.** During the overhaul only the built-in sample lap (synthetic demo data shipped with APEX) and synthetic test fixtures were used. No real telemetry export was available, and none is claimed to have been validated. This checklist is for a tester with access to the simulators.

## Scope — officially supported sources

Taken from the product's own pages (`/download`, `/telemetry`) and code (`lib/telemetry/parser.ts`, `desktop/src-tauri/src/watcher.rs`):

| Source | Files to collect | Import path |
|---|---|---|
| **Assetto Corsa Competizione** | MoTeC `.ld` from `Documents/Assetto Corsa Competizione/MoTeC`; a CSV export if available | Web upload and APEX Desktop |
| **iRacing** | `.ibt` from `Documents/iRacing/telemetry`; a CSV export of the same lap (third-party telemetry tool) | Web upload (CSV) and APEX Desktop (`.ibt`) — see release blocker B3 |
| **rFactor 2** | MoTeC `.ld` and/or CSV from `rFactor2/UserData/Log/Results` | Web upload and APEX Desktop |
| **Generic CSV / JSON** | One lap with `time, speed, throttle, brake` (+ optional channels) | Web upload |

For each simulator, collect at least:
- **A.** One clean lap on a track APEX recognises from the file name (e.g. file name containing `monza`, `spa`, `silverstone`).
- **B.** A second, slower lap on the **same track and car** (for reference/personal-best comparison).
- **C.** One lap on a track whose name APEX does **not** recognise (rename the file if needed).
- **D.** The longest/highest-rate file available (e.g. an endurance stint exported at 60–100 Hz) for performance.

Record the simulator version, car, track, the export tool and version, sample rate, row count and file size for every file. Keep the files and the expected values in a private test-data folder — **do not commit real driver data to the repository** without consent.

## How to record results

For every check: **Pass / Fail / N/A**, the observed value, the expected value and its source (simulator UI, MoTeC i2, the export tool), the browser and the commit hash. Attach screenshots for failures.

## 1. File import
- [ ] File is accepted by the drop zone and by the file picker (`.ld`, `.csv`, `.txt`, `.json`; `.ibt` via Desktop).
- [ ] Processing completes without an error; the "Analysing your lap" state appears and ends.
- [ ] A deliberately broken copy (truncated file, wrong columns) produces a specific error message, not a crash.
- [ ] Desktop: a new lap appears in Sessions and opens in the workspace. **iRacing `.ibt`, `.ldx`, `.motec` explicitly.**

## 2. Channel detection
- [ ] Speed, throttle, brake and gear are detected (channel chips present; values non-zero where expected).
- [ ] Optional channels present in the file (RPM, steering, lap distance, lateral G, position X/Y) are picked up where the product uses them.
- [ ] Units: speed shown in km/h (check a known straight-line speed), throttle and brake 0–100 %. Note whether the source stores m/s or 0–1 and whether conversion is correct.

## 3. Lap time accuracy
- [ ] Lap time in the metric bar matches the simulator / MoTeC to ±0.010 s (record both).
- [ ] Multi-lap files: confirm which lap is analysed and that it matches the expectation (out-lap vs flying lap).

## 4. Speed and braking values
- [ ] Max speed (metric bar) matches the source maximum to ±1 km/h.
- [ ] At three chosen points (a braking zone, an apex, a straight), the cursor readout matches the source value at the same distance (readouts are interpolated between recorded samples — compare within one sample interval).
- [ ] Brake zones count is plausible for the track; peak brake pressure matches the source.

## 5. Track recognition
- [ ] Lap A/B: the correct circuit name and outline are shown; length matches the official length.
- [ ] Lap C: "Unknown track · schematic outline" is shown, with **no** other circuit's name or corners.

## 6. Reference lap alignment
- [ ] Lap B after lap A: the workspace compares against a reference (personal best or community); the reference time shown under the lap time matches lap A.
- [ ] Reference traces (dashed grey) line up with the user traces at the same corners (braking zones overlap in distance within a few metres).
- [ ] Gap and delta chart sign: above zero / "+" where lap B is slower.

## 7. Sector ordering
- [ ] Sectors display in order S1, S2, S3, and each sector time matches the simulator's split (if the simulator's sector boundaries differ from APEX's thirds, record that instead of failing).

## 8. Chart zoom fidelity
- [ ] Zoom into a braking zone (drag select) until the indicator reads **"Recorded samples"**; count samples across a known interval and confirm it matches the file's sample rate.
- [ ] A short event in the source (single-sample brake tap or throttle lift, if present) is visible both zoomed out and zoomed in.
- [ ] Ctrl/⌘ + scroll zoom, Shift + scroll pan, keyboard + / − / [ / ] / 0, "Show full lap" all behave; page scrolling is unaffected by a plain scroll.

## 9. Map and cursor synchronisation
- [ ] Moving the chart cursor moves the car on the map to the same place on track (check at a recognisable corner).
- [ ] Track-map keyboard (← → ↑ ↓) moves the chart cursor; the position text, HUD and chart readouts show the **same** values.
- [ ] When zoomed, the map dims the lap outside the visible range.
- [ ] Speed legend min/max match the lap's min/max speed.

## 10. Diagnostic findings
- [ ] Findings refer to corners that exist on the lap (labels and positions plausible).
- [ ] Spot-check two findings against the raw data (e.g. claimed throttle/brake overlap duration, apex speed vs reference).
- [ ] Linked Academy modules open (`/academy?module=…`).
- [ ] No finding states something the data cannot support (note any over-claiming).

## 11. Performance with large files
- [ ] File D: processing completes; record wall-clock time from drop to summary dialog and the browser/CPU used.
- [ ] Page stays responsive during processing (the processing state animates; scrolling works).
- [ ] Zoom/pan on the largest file remains smooth (subjective 1–5 rating + DevTools Performance long tasks if possible).
- [ ] Memory: note the tab's memory in the browser task manager after analysis.

## 12. Both languages
- [ ] Repeat checks 1, 3, 5 and 10 with the interface in Russian; findings and labels are translated, numbers unchanged.

## Sign-off

| Simulator | Tester | Date | Commit | Browser | Result | Notes |
|---|---|---|---|---|---|---|
| ACC | | | | | | |
| iRacing | | | | | | |
| rFactor 2 | | | | | | |
| Generic CSV/JSON | | | | | | |
