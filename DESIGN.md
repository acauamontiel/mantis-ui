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
  hint:
    fontFamily: "system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  radius: "0px"
  tab-max: "0.75rem"
  checkbox-max: "0.375rem"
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
  field-control:
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.radius}"
    padding: "0.5rem 1rem"
    height: "2.5rem"
  select:
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.radius}"
    padding: "0 2.625rem 0 1rem"
    height: "2.5rem"
  choice:
    textColor: "{colors.text}"
    typography: "{typography.body}"
    size: "1.5rem"
  choice-checked:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    size: "1.5rem"
  switch:
    textColor: "{colors.text}"
    rounded: "{rounded.radius}"
    padding: "0.1875rem"
    width: "2.75rem"
    height: "1.5rem"
  nav-link:
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.radius}"
    padding: "0 calc(0.75rem + 1px)"
    height: "2.5rem"
  nav-link-open:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.label}"
    rounded: "{rounded.radius}"
    padding: "0 0.75rem"
    height: "2.5rem"
  breadcrumb-link:
    textColor: "{colors.text}"
    typography: "{typography.body}"
    padding: "0.25rem 0"
  table-cell:
    textColor: "{colors.text}"
    typography: "{typography.body}"
    padding: "0.5rem 1rem 0.5rem 0"
  card:
    textColor: "{colors.text}"
    rounded: "{rounded.radius}"
    padding: "1rem"
  alert:
    textColor: "{colors.text}"
    rounded: "{rounded.radius}"
    padding: "1rem 1rem 0.75rem"
---

# Design System: mantis-ui

The frontmatter mirrors the base layer of `src/mantis-ui.css`. A test holds its token values to it
(`src/tokens.test.js`); where anything else differs, the stylesheet is right. The decisions and their rejected
alternatives are in `docs/spec.md` (U9, U21 to U23, U34 to U40, Policies > Look); the token table is in
`docs/components.md`.
This file adds only how the tokens are applied.

## Overview

**Creative North Star: "One Sheet"**

Every control is drawn in the page's ink on the page's own surface: a button is a frame, a tab is a flap cut from the
sheet and open toward its panel. Nothing sits in a box of its own colour at rest. One accent is spent on the primary
action and on what is selected: a tab, a checked box, a switch that is on.

The look is a base to theme: complete on its own and made to recede. A theme is six roles and five spaces, set on
`:root` or on any region.

**Key Characteristics:**

- Ink lines of 1px on the page's surface; no fills at rest except the primary action and a choice that is made.
- One accent, the same in both schemes.
- Square corners by default; the radius is a token.
- System type, labels at weight 500.
- Flat: no shadows, no layers.

## Colors

Paper and ink, reversed in the dark scheme by `light-dark()`, and one lime accent that does not change.

### Primary

- **Lime** (`accent`): the fill of the primary button, of a checked box or radio, of a switch that is on and of the
  page that is open in a navigation, and the strip under the top line of the selected tab and of an alert.
- **Ink on Lime** (`on-accent`): the label or the mark on the accent, the same deep green in both schemes.

### Neutral

- **Paper** (`surface`, `surface-dark`): the page's background. Controls have no background of their own.
- **Ink** (`text`, `text-dark`): text, lines, frames and the focus ring.

### Named Rules

**The Ink First Rule.** Lines, frames and the focus ring take the ink of the region they are in. The accent goes only
to the primary action and the selected item.

**The Derived Tint Rule.** No colour exists beyond the four roles. A state tint is the control's own ink mixed in
`oklab`: 9% on hover and 20% on press over nothing, 12% and 24% into the accent on the primary, 58% ink for a
disabled label and 70% for a placeholder, which keeps 4.5 to 1 with the surface. A choice that is made takes no tint.

**The Second Pixel Rule.** A control whose value fails is framed with 2px of the same ink, once the user has tried
it. Its padding gives the pixel, so nothing moves. There is no colour for errors (U36).

**The Region Rule.** A component reads a role through its own name first, `var(--m-tabs-radius, var(--m-radius))`,
with the fallback written where it is read. A region that sets `--m-surface` or `--m-text` paints itself with both.

## Typography

**Body Font:** the system UI face (`system-ui`, with `sans-serif`). There is no display face and no web font.

### Hierarchy

- **Body** (400, 1rem, 1.5): all running text, set on `:root`.
- **Label** (500, 1rem, 1.5): the text of buttons and tabs, the label of a field and the legend of a group. Weight
  is the only difference from body.
- **Hint** (400, 0.875rem, 1.5): the hint of a field, under its label. The only smaller size.

The stylesheet sets no heading styles; headings are the page's.

## Layout

The stylesheet has no grid, container or viewport query: a component fills the inline size it is given, and sides are
named with logical properties. Spaces come from the scale only. Controls are 2.5rem tall with `spacing.4` of inline
padding. A tab panel starts `spacing.2` under the rail and pads `spacing.2` above and `spacing.4` below its content.
Tabs that do not fit stay in one row that scrolls, with the platform's thin scrollbar in the ink at 45% (U23).
A dialog is 32rem wide and the list of toasts 24rem; each gives way to a window narrower than itself plus
`spacing.4` on each side. A field stacks its label, its hint and its control `spacing.1` apart, and the space
between two fields is the page's. The box of a choice is 1.5rem, the smallest target of WCAG 2.2, with `spacing.2`
to its text and `spacing.1` above and below it, so that two choices in a row do not touch.

## Elevation & Depth

Flat. There are no shadows; the selected tab joins its panel by leaving its lower edge open, not by rising above
it. What lies over the page, a dialog or a toast, is the same sheet with a 1px frame of ink, and the page behind a
dialog is veiled with the surface at 80%, not darkened (U29).

## Shapes

Square corners (0px) and 1px solid ink lines. A dashed line means disabled. The radius is one token for every
control; a tab rounds only its two upper corners and stops at 0.75rem, so the flap keeps a straight top edge for the
accent strip (U22). A dialog, a toast and a textarea stop there too. A checkbox stops at 0.375rem, so that it never
rounds into a radio, which is always a circle; the thumb of a switch takes the radius of its track less the space
between them. The focus ring is 2px of ink at a 2px offset; inside a box that scrolls it is drawn inside the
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

### Fields

- **Field:** the label at weight 500, an optional hint, then the control: a frame of 1px, no fill, 2.5rem tall or
  more for a textarea, the value at weight 400. A group of choices is the same, with a legend as its label.
- **Select:** the same frame, with a triangle in its ink at the end edge. Hover and press tint it like a button.
  Where the system forces its colours, the platform draws the whole select (U38).
- **Disabled:** dashed frame and a value at 58% ink. The label stays in ink (U37).
- **Fails:** the Second Pixel Rule.

### Choices

- **Checkbox, radio:** a box or a circle of 1.5rem in a 1px frame, before its text at weight 400. Made: the accent
  fill, a frame in the page's ink and a mark in `on-accent`: a check, a dash for a part, a dot.
- **Switch:** a track of 2.75rem by 1.5rem with a thumb that is a frame at the start when off, and filled, at the end
  of an accent track, when on.
- **Marks:** made of lines, never of a background, so that they stay where the system forces its colours (U39).
- **Hover / Press:** the tints of the Derived Tint Rule on a choice that is not made.
- **Disabled:** dashed frame, text and mark at 58% ink, no fill.

### Navigation

- **Link of a list:** in a navigation bar and in a pagination, a label at weight 500, 2.5rem tall, with no frame,
  no fill and no underline. Hover and press tint it like a button.
- **The page that is open:** a frame of 1px in the page's ink filled with the accent, label in `on-accent`. Its
  padding gives the pixel of the frame, and it takes no tint (U47).
- **Navigation bar:** one row over a 1px ink line: the name of the site at weight 700, the list, and at the end
  what the page adds. A list too long scrolls inside the bar, with the room of a focus ring around its links (U50).
- **Breadcrumb:** links at weight 400 underlined with 1px of the ink, a slanted 1px line between two of them, and
  the page that is open as text at weight 500 with no underline (U48).
- **Pagination:** links 2.5rem wide or more, `spacing.1` apart; a gap in the numbers is text in the room of a
  link (U49).

### Content

- **Table:** a ledger. A 1px ink line under every row and none between columns, headers at weight 500, text at
  the start, digits of one width, the first column at the edge of the table (U53).
- **Card:** a frame of 1px with `spacing.4` of padding and the radius up to 0.75rem, and nothing else: no fill, no
  shadow, no parts (U54).
- **Alert:** the frame of a card with the accent strip of the selected tab under its top line. One look: no colour
  says what kind of message it is, its words do (U55).
- **Prose:** at most 70 characters wide, blocks `spacing.4` apart and a heading `spacing.5` after what comes
  before; headings of 2, 1.5, 1.25 and 1rem at a line height of 1.25. A quote has a 1px line at its start, code in
  a frame wraps, a rule is 1px of the ink (U56).
- **Link in text:** the ink with a 1px underline, in an alert and in prose as in a breadcrumb.

### Motion

A state arrives at once and leaves in `--m-motion` (200ms). Only `background-color` and `border-color` move, and the
opacity of a closing dialog where the browser keeps it on top; all of it only under
`prefers-reduced-motion: no-preference`. A dialog and a toast arrive at once, and a toast leaves at once. The mark
of a choice and the thumb of a switch do not move: they are there or not.

## Do's and Don'ts

### Do:

- **Do** draw a new control with 1px ink lines on the page's surface, and take every colour, space, radius and
  duration from the tokens.
- **Do** mark a state with a shape as well as a colour: the flap of the selected tab, the dashes of a disabled button,
  the check of a box, the place of a switch's thumb, the frame of the page that is open, the second pixel of a frame.
- **Do** read a role through the component's own name first, with the global token as the fallback.
- **Do** draw a mark that must survive forced colours as a border, an outline or text.
- **Do** draw what lies over the page as the sheet with a frame, and veil the page with the surface.

### Don't:

- **Don't** give a control a fill at rest unless it is the primary action or a choice that is made; a tint is a
  response to hover or press.
- **Don't** add a colour, a shadow, an icon or a font: a token is added only when a page needs it (U9). An error has
  no colour of its own.
- **Don't** tell a state by colour alone.
- **Don't** animate the arrival of a state, or any property that causes layout.
- **Don't** declare a transparent border to reserve space: forced colours paint it.
