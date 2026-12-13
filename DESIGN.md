---
name: mantis-ui
description: One sheet. Controls drawn in the page's ink on the page's own surface, with one accent.
colors:
  surface: "oklch(0.985 0.004 110)"
  text: "oklch(0.235 0.035 158)"
  surface-dark: "oklch(0.235 0.035 158)"
  text-dark: "oklch(0.96 0.012 110)"
  accent: "oklch(0.85 0.19 132)"
  on-accent: "oklch(0.235 0.035 158)"
typography:
  body:
    fontFamily: "system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.5
rounded:
  radius: "0px"
  tab-max: "0.75rem"
spacing:
  "1": "0.25rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.5rem"
components:
  button:
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.radius}"
    padding: "0 1rem"
    height: "2.5rem"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.label}"
    rounded: "{rounded.radius}"
    padding: "0 1rem"
    height: "2.5rem"
  tab:
    textColor: "{colors.text}"
    typography: "{typography.label}"
    padding: "0 calc(1rem + 1px)"
    height: "2.5rem"
  tab-selected:
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.radius}"
    padding: "0 calc(1rem + 1px)"
    height: "2.5rem"
  dialog:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.radius}"
    padding: "1.5rem"
    width: "32rem"
  toast:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.radius}"
    padding: "0.5rem 0.5rem 0.5rem 1rem"
---

# Design System: mantis-ui

The frontmatter mirrors the base layer of `src/mantis-ui.css`. A test holds its token values to it
(`src/tokens.test.js`); where anything else differs, the stylesheet is right. The decisions and their rejected
alternatives are in `docs/spec.md` (U9, U21, U22, U23, Policies > Look); the token table is in `docs/components.md`.
This file adds only how the tokens are applied.

## Overview

**Creative North Star: "One Sheet"**

Every control is drawn in the page's ink on the page's own surface: a button is a frame, a tab is a flap cut from the
sheet and open toward its panel. Nothing sits in a box of its own colour at rest. One accent is spent on the primary
action and the selected item.

The look is a base to theme: complete on its own and made to recede. A theme is six roles and five spaces, set on
`:root` or on any region.

**Key Characteristics:**

- Ink lines of 1px on the page's surface; no fills at rest except the primary action.
- One accent, the same in both schemes.
- Square corners by default; the radius is a token.
- System type, labels at weight 500.
- Flat: no shadows, no layers.

## Colors

Paper and ink, reversed in the dark scheme by `light-dark()`, and one lime accent that does not change.

### Primary

- **Lime** (`accent`): the fill of the primary button and the strip under the top line of the selected tab.
- **Ink on Lime** (`on-accent`): the label on the accent, the same deep green in both schemes.

### Neutral

- **Paper** (`surface`, `surface-dark`): the page's background. Controls have no background of their own.
- **Ink** (`text`, `text-dark`): text, lines, frames and the focus ring.

### Named Rules

**The Ink First Rule.** Lines, frames and the focus ring take the ink of the region they are in. The accent goes only
to the primary action and the selected item.

**The Derived Tint Rule.** No colour exists beyond the four roles. A state tint is the control's own ink mixed in
`oklab`: 9% on hover and 20% on press over nothing, 12% and 24% into the accent on the primary, 58% ink for a
disabled label.

**The Region Rule.** A component reads a role through its own name first, `var(--m-tabs-radius, var(--m-radius))`,
with the fallback written where it is read. A region that sets `--m-surface` or `--m-text` paints itself with both.

## Typography

**Body Font:** the system UI face (`system-ui`, with `sans-serif`). There is no display face and no web font.

### Hierarchy

- **Body** (400, 1rem, 1.5): all running text, set on `:root`.
- **Label** (500, 1rem, 1.5): the text of buttons and tabs. Weight is the only difference from body.

The stylesheet sets no heading styles; headings are the page's.

## Layout

The stylesheet has no grid, container or viewport query: a component fills the inline size it is given, and sides are
named with logical properties. Spaces come from the scale only. Controls are 2.5rem tall with `spacing.4` of inline
padding. A tab panel starts `spacing.2` under the rail and pads `spacing.2` above and `spacing.4` below its content.
Tabs that do not fit stay in one row that scrolls, with the platform's thin scrollbar in the ink at 45% (U23).
A dialog is 32rem wide and the list of toasts 24rem; each gives way to a window narrower than itself plus
`spacing.4` on each side.

## Elevation & Depth

Flat. There are no shadows; the selected tab joins its panel by leaving its lower edge open, not by rising above
it. What lies over the page, a dialog or a toast, is the same sheet with a 1px frame of ink, and the page behind a
dialog is veiled with the surface at 80%, not darkened (U29).

## Shapes

Square corners (0px) and 1px solid ink lines. A dashed line means disabled. The radius is one token for every
control; a tab rounds only its two upper corners and stops at 0.75rem, so the flap keeps a straight top edge for the
accent strip (U22). The focus ring is 2px of ink at a 2px offset; inside a box that scrolls it is drawn inside the
element (-6px on a tab).

## Components

### Buttons

- **Shape:** a frame of 1px in the label's colour, no fill, 2.5rem tall.
- **Primary:** filled with the accent, framed in the page's ink, label in `on-accent`. One per view.
- **Hover / Press:** the tints of the Derived Tint Rule on the background.
- **Disabled:** dashed frame and a label at 58% ink.

### Tabs

- **Rail:** a 1px ink line under the whole list, drawn by each tab and by the rest of the row.
- **Tab at rest:** label only, on the rail. Hover and press tint it like a button.
- **Selected:** a flap with ink on three sides and no lower line, and an accent strip of `spacing.1` under its top
  line, inset by the corner radius.

### Dialog

- **Sheet:** the surface in a 1px ink frame, with `spacing.5` of padding and `spacing.4` between its parts. Its
  corners take the radius up to 0.75rem. The heading is the page's.
- **Actions:** a row at the end edge, `spacing.2` apart, the main one last and the only one in the accent.
- **Veil:** the surface at 80% over the page.

### Toasts

- **Toast:** the surface in a 1px ink frame: the text, then its close button, which is a plain button. Its corners
  take the radius up to 0.75rem.
- **List:** at the end corner of the window, `spacing.4` from its edges, the toasts `spacing.2` apart and the
  newest last.

### Motion

A state arrives at once and leaves in `--m-motion` (200ms). Only `background-color` and `border-color` move, and the
opacity of a closing dialog where the browser keeps it on top; all of it only under
`prefers-reduced-motion: no-preference`. A dialog and a toast arrive at once, and a toast leaves at once.

## Do's and Don'ts

### Do:

- **Do** draw a new control with 1px ink lines on the page's surface, and take every colour, space, radius and
  duration from the tokens.
- **Do** mark a state with a shape as well as a colour: the flap of the selected tab, the dashes of a disabled button.
- **Do** read a role through the component's own name first, with the global token as the fallback.
- **Do** draw a mark that must survive forced colours as a border, an outline or text.
- **Do** draw what lies over the page as the sheet with a frame, and veil the page with the surface.

### Don't:

- **Don't** give a control a fill at rest unless it is the primary action; a tint is a response to hover or press.
- **Don't** add a colour, a shadow, an icon or a font: a token is added only when a page needs it (U9).
- **Don't** tell a state by colour alone.
- **Don't** animate the arrival of a state, or any property that causes layout.
- **Don't** declare a transparent border to reserve space: forced colours paint it.
