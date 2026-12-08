# Staff Segmentation screens → Figma (import plugin)

Builds the whole Figma file from the HTML in this repo: every screen (148 as of 07 Dec 2026) as components, the
design system and the journey map on the cover, and every journey laid out with its frames
named `W5.2 Profile / Edit`. WFM Analyst journeys (W1–W9) and Admin journeys (A1–A10) are on
separate pages, each journey a section with its happy path and its branches, errors and states. Text is editable and icons are vectors.

**Auto layout everywhere.** Every frame in every screen uses auto layout (no free-positioned
layers apart from a few overlays such as notification dots). Where the HTML relies on absolute
positions, the plugin adds small `Row`, `Column`, `Spacer` or `Offset` frames so the result matches
the browser layout; `node figma/test.js` checks every layer against the browser positions (all within 2px). `node figma/smoke.js` runs the whole plugin against a mock Figma API and checks every journey section, screen and page root.

**Local DIRA PRO components.** Repeated parts are built once as local components, grouped into
variant sets on a **DIRA PRO parts** board on the Screen library page, and every screen uses
instances of them. Names follow DIRA PRO / Untitled UI: Button (Hierarchy, Size, Icon only, Icon
leading, Icon trailing), Input, Select, Date picker, Textarea, Input field, Checkbox, Toggle, Avatar,
Avatar label group, Badge, Tag, Tab button, Nav item, Sidebar navigation, Header navigation,
Breadcrumbs, Page header, Card header, Metric item, Alert, Toast, Empty state, Featured icon, Modal,
Slideout menu, Progress bar, Progress steps, Pagination, Table header cell, Legend item, Skeleton
and Permission. Icons are components named `Icon / <name>` and are swapped on instances, so
changing a component updates every screen that uses it.

**No overlaps or text bleeding out of buttons.** Figma's Inter can measure a little wider than the
browser, which used to make labels wrap or spill out of buttons and push into neighbouring layers.
One-line labels now hug their text, and after each screen is built a fit pass (in Figma, with Figma's
own text metrics) widens any box that is too small for its content, from the inside out. When the
plugin finishes, its message reports how many boxes it widened and how many layers still overflow
(this should be 0).

It runs inside Figma, so it doesn't use the Figma MCP call allowance.

1. Open the file **Staff Segmentation · WFM Analyst & Admin** in the **Figma desktop app**.
2. Menu → Plugins → Development → **Import plugin from manifest…** and pick `manifest.json` in this folder.
3. Menu → Plugins → Development → **Staff Segmentation screens**.

It takes a minute or two. It replaces everything on the three pages
(WFM Analyst journeys, Admin journeys, Screen library), so it's safe to run again after the HTML changes.

To regenerate `code.js` after changing the HTML: `python3 tools/build.py && node figma/export.js` (the build also writes `figma/registry.json`).
