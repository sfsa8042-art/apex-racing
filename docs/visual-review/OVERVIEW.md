# APEX Racing — product and visual identity (reviewer overview)

## What the product is

APEX is a web platform for sim-racing drivers (iRacing, Assetto Corsa Competizione, rFactor 2) to understand their driving through telemetry. A driver uploads one lap (CSV, TXT, JSON or MoTeC `.ld`), and APEX:

- aligns it by distance with a reference lap (a community reference or the driver's personal best) — or runs a reference-free **diagnostic** analysis when no reference exists;
- shows the lap in an **analysis workspace**: synchronised speed / throttle / brake / time-delta charts, a track map, lap and sector times, scores, and findings;
- explains each finding (what was observed → telemetry evidence → what it means → what to try next lap) and links it to an **Academy** lesson (11 modules, 29 lessons, English and Russian).

Companion pieces: a Windows **desktop app** that uploads new laps automatically (not part of this review), a **dashboard** of local history, **saved uploads**, and reference pages for **tracks** and **GT3 cars**. Everything is free and works without an account; history is stored in the browser.

## Who it is for

Club and league sim racers and their coaches who want to know *where* time goes and *what to practise*, presented with the credibility of engineering software rather than a game UI.

## Visual identity

| Element | Decision |
|---|---|
| **Character** | Precise, calm, technical. Restraint over decoration: no glows, gradients or gaming effects. |
| **Colour** | Near-black graphite surfaces in layers; **APEX lime `#a3e635` is a signal**, used only for the primary action, the active/selected state and the brand mark — never for data. Status colours (emerald, amber, red, sky) are kept distinct from the brand. |
| **Telemetry colours** | Speed neutral white, throttle green, brake red (motorsport convention); reference laps as **dashed grey**; time lost red with "+" above zero, time gained teal with "−" below zero (colour-vision-deficiency safe). Track map speed uses a perceptual sequential scale (truncated cividis: grey → yellow) with numeric legends. |
| **Typography** | Manrope (display), IBM Plex Sans (interface), IBM Plex Mono with tabular figures (data). 11 px minimum. Lime caps "eyebrows" only on public pages; mono labels inside the app. |
| **Signatures** | The landing hero draws the real traces of the built-in sample lap; landing sections are numbered chapters ("01 — Platform"); app pages share one header grammar (section label, title, description, actions). |
| **Data honesty** | Raw, aggregated, interpolated and analytical data are distinguished and labelled; sample/demo data is always marked; unknown tracks are labelled "schematic outline", never given another circuit's name. |
| **Motion** | 120–240 ms, no bounce, no scroll hijacking; reduced-motion respected. |

Full specification: `design-system.md`. Final report and scorecard: `design-overhaul-report.md`.

## About the data in the screenshots

All telemetry shown is **synthetic**: the built-in sample lap (demo data that ships with APEX) and generated test fixtures (`spike_lap.csv`, `monza_pb_a/b.csv`). Lap times, findings and comparisons in the screenshots are therefore illustrations of the interface, not real driving results. See `README.md` for per-file details.
