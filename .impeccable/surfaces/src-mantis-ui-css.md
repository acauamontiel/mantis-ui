---
version: 1
slug: "src-mantis-ui-css"
primary_target: "src/mantis-ui.css"
related_targets: ["index.html"]
---

# Surface brief: the stylesheet and its gallery

Scope: `src/mantis-ui.css` as the gallery (`index.html`) renders it. Mode: Operate.

Audience and job: developers and AI agents who build app pages with the library. They copy a reference example
and re-theme with tokens. Constraints: `docs/spec.md` (tokens only, both schemes, system font, budgets, Baseline).

## Direction contract

THESIS: One sheet. Every control is drawn in the page's ink on the page's own surface, and the one accent is spent
on the primary action and the selected tab. It refuses the category default of grey chips, pills and tinted boxes
around every control.

OWN-WORLD: near-white paper and deep green ink, reversed in the dark scheme; one lime accent; 1px ink lines; square
corners by default; system type with labels at weight 500. A button is a frame. A tab is a flap cut from the sheet,
open toward its panel, with a 4px accent edge under its top line.

STORY: the reader sees controls that belong to the page, learns that a theme is six tokens, and re-themes a region
by setting them there.

FIRST VIEWPORT: the gallery: the title, then one section per component with its reference examples at reading
width. The buttons come first, the last pair in a region that sets its own tokens; the tab list follows on its
rail, with the first flap open over its panel. No hero.

FORM: the assigned direction, first on the ordered list. seed:6b083df61d0b71b3

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Unresolved decisions: none.
