# Staff Segmentation screens → Figma (import plugin)

Builds the whole Figma file from the HTML in this repo: 112 screens as components, the
design system and the journey map on the cover, and every journey laid out with its frames
named `W5.2 Profile / Edit`. WFM Analyst journeys (W1–W9) and Admin journeys (A1–A10) are on
separate pages, each journey a section with its happy path and its branches, errors and states. Text is editable, icons are vectors, and
flex/grid containers become auto layout wherever that reproduces the HTML exactly.

It runs inside Figma, so it doesn't use the Figma MCP call allowance.

1. Open the file **Staff Segmentation · WFM Analyst & Admin** in the **Figma desktop app**.
2. Menu → Plugins → Development → **Import plugin from manifest…** and pick `manifest.json` in this folder.
3. Menu → Plugins → Development → **Staff Segmentation screens**.

It takes a minute or two. It replaces everything on the three pages
(WFM Analyst journeys, Admin journeys, Screen library), so it's safe to run again after the HTML changes.

To regenerate `code.js` after changing the HTML: `python3 tools/build.py && node figma/export.js` (the build also writes `figma/registry.json`).
