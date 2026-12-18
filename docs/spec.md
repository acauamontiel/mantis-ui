# Spec: decisions and rationale

The code, its tests and the reference pages say what the library does. This file keeps what they cannot say: why it is
this way, what each alternative would have cost, the policies that no tool enforces, and the plan for what is not built
yet. The foundation, the look, the first wave of components and the page check are built (Phases 2 to 5).

`mantis-ui` is the component library of `mantis-js`. The core gives signals, a component base class and bindings;
the library gives components built with them and adds nothing to the core's API. The core is its only runtime
dependency. Working names, as in the core.

## Goals

Two goals decide every trade-off below, and each is held by a number in `check` or by a test:

- Easy for an agent. Few tokens to read: an index, then one page per component. Few to write: a page writes only
  what the element cannot work out. Few ways to be wrong: closed lists and one way for each thing. And when it is
  wrong anyway, an error that names the fix.
- Fast. For the page: few bytes as a page with no build downloads them, no request that waits for another, no
  layout shift when an element starts, no work before it is used. For the development cycle: `check` in 10 s.

## Principles

The six principles of the core hold here unchanged (`mantis-js`, `docs/spec.md`). A component library adds three:

7. The platform first. A component starts from the native element (`<button>`, `<dialog>`, `<details>`) and adds
   only what that element lacks. A component with no behaviour to add ships no JavaScript.
8. The markup is the API. A page writes the HTML that the reference page documents. An element whose contract is
   broken says in one line what it found and how to fix it.
9. One stylesheet for the page, and one module for each behaviour it uses. No index module that loads them all.

Out of scope for now: an icon set, a theme builder, SSR, a scaffold CLI, skills, MCP, publishing to npm.

## Decisions

U1 to U18 were approved by the maintainer on 2026-12-12. On 2026-12-13 they revised U9 and approved U21 to U23. On
2026-12-16 they approved U19, U20 and U24 to U29, which had been made while building, and on 2026-12-17 U30 to
U33, made while building the page check, and then U34 to U44, made while building the forms wave, with the
budget of U45. On 2026-12-18 they approved U46 to U50, made while building the navigation wave. U51 to U56 were
made while building the content wave on 2026-12-18 and wait for review. `U` numbers belong to this library, `D`
numbers to the core.

| | Decision | Chosen | Cost of the alternative |
|---|---|---|---|
| U1 | Link to the core | `mantis-js` is a peer dependency pinned by full commit id; npm installs it here and in any project that installs the library. To update it: change the id, `npm install`, `check`, one commit. Until the core has versions, a project uses the core commit the library names. | A normal dependency: a project that pins another core commit gets two cores without a word, and a signal from one never notifies an effect from the other. As a peer, that install fails with `ERESOLVE`. A branch, tag or short id: npm then needs `git`, which the dev image lacks. The registry: `mantis-js` on npm is still the 2015 library. |
| U2 | Build | None. A page maps `mantis-js` and `mantis-ui/` with an import map, preloads the core, links one stylesheet and imports the modules it uses from an inline script. Every file is then requested from the document and none waits for another: a component works after 2 round trips, about 220 ms at 100 ms per request, against 3 and 325 ms without the preload. | A bundle: fewer bytes (the core is 2317 bytes minified against 4361 as written), for a build step and code that is no longer what the repository shows. A page may still minify; nothing here depends on it. |
| U3 | What a component is | A markup contract, a block in the stylesheet, and a custom element only when the platform lacks the behaviour. Markup is never generated in JavaScript; repeated markup is a `<template>` in the page (core D3). | Elements that render their own markup: shorter pages, but HTML that the server, the page's CSS and the reader cannot see. |
| U4 | Markup a page writes | Only what first paint and meaning need: structure, text, labels and the initial state (`hidden`). The element fills in what follows from them: roles, ids, ARIA references, `tabindex`, `type="button"`. Three tabs take 118 tokens instead of 268. | Every attribute in the page, as in the core's example: the standard pattern, complete before any script, for 2.3 times the tokens and ids that must be unique and matched by hand. |
| U5 | Loading behaviour | Importing `mantis-ui/tabs/tabs.js` defines `<m-tabs>` and exports its class, which the core's `ref()` takes as the type. A module does nothing else at import. No index module and no loader. | The page calls `define`: free tag names, but the stylesheet selects by tag, and every page repeats the registration. An index: one import that downloads every component. A loader that imports what it finds in the page: no import to forget, for one more round trip before behaviour and an observer on the whole document. |
| U6 | Names | `m-` on everything the library owns: tags (`m-tabs`), classes (`m-button`), custom properties (`--m-accent`). | `mantis-`: unmistakable, and five characters more at every use. No prefix on classes: collisions with the page's CSS. |
| U7 | Options and state | Options are attributes with a closed list of values: plain on a custom element (`activation="manual"`), `data-*` on a native one (`data-variant="primary"`). An element throws on a value outside its list. State is styled through the attribute that carries it (`[aria-selected="true"]`, `:disabled`, `[open]`), so the look cannot drift from what assistive technology reads. | Modifier and state classes: familiar, but a second vocabulary to keep in step with ARIA, and combinations nobody defined. |
| U8 | CSS | One stylesheet, `mantis-ui.css`: native CSS, one nested block per component inside `@layer mantis.components`, so page CSS outside a layer always wins. A page links it once, with 19 tokens, and no component's styles can be forgotten. Its base layer also gives the page its font, surface and text colour. | One file per component, linked by the page: the same first paint (236 ms against 224), for 93 tokens of links for four components and unstyled markup when one is missed. An index of `@import`s: one round trip more (348 ms). Concatenating files: a build step and a generated file to keep fresh. A preprocessor: variables and nesting the platform now has. |
| U9 | Tokens | Custom properties in the stylesheet's base layer, semantic names only, no raw palette: six roles (`--m-surface`, `--m-text`, `--m-accent`, `--m-on-accent`, `--m-radius`, `--m-motion`) and a scale of five spaces. A component takes every colour, space, radius and duration from them, and reads a role through its own name first, `var(--m-tabs-radius, var(--m-radius))`, so a page restyles one component with the vocabulary it already knows. The fallback is written where the role is read: a derived token declared on `:root` would not follow a role set on a region. A token is added only when a page needs it (rule 4: stop and ask). | A token for every parameter of every component: full control, and a public surface that grows with every line of CSS. Only global tokens: nothing to learn per component, and no way to round the buttons without rounding the tabs. Measured on two components, the scoped reads cost 33 bytes. |
| U10 | Light and dark | `color-scheme: light dark` on `:root` and `light-dark()` in the tokens. A page forces a scheme with `color-scheme` on any element. | A `.dark` class or `data-theme`: one more switch, which can disagree with the browser's. |
| U11 | The contract | The reference page is the contract. Tests read its examples and its tables of parts and options, and fail when the stylesheet or the element disagrees with them. | A manifest file per component: read without parsing a table, and a second place to keep in step with the page an agent reads. |
| U12 | Verifying the look | Tests assert what must hold: axe-core on every documented example in both schemes, the focus ring, the target size, reduced motion and the stylesheet contract. No screenshots. | Screenshot comparison: it catches unintended visual change, for binary baselines per engine, an update at every intended change, and identical fonts, which only the container gives. |
| U13 | Gallery | One page renders the `html` examples of every reference page: documentation, tests and demo share one source of markup. Served as plain files with its import map, it is also the smoke test of the path with no build. | A hand-written demo page per component, as `examples/tabs` in the core: no script of its own, and a second copy of every example to keep in step. |
| U14 | Tooling | The core's `check`, hook, container and CI, copied and adapted. | A shared tooling package: one place to fix, and a third repository to version. Here a fix to `scripts/check.js` is made twice. |
| U15 | Tabs | `m-tabs` started from the core's `examples/tabs` and changes here, first to the markup of U4. The example stays in the core. | Moving it: one implementation, but the core loses its only integration tests and the example its `AGENTS.md` points at. |
| U16 | Core changes | The library never patches or wraps the core. A missing capability stops the work and becomes a proposal in the core's spec. Two so far, both made (core D19 and D20): `docs/api.md` ships in the core's package, so that agents here read the reference of the pinned version in `node_modules`, and the core is one module, which a page preloads with one line. | Copying the reference here: two files that drift apart. Preloading the core file by file: the same speed, and every page tied to the core's internal layout. |
| U17 | Icons | Not part of the library. A component that needs a glyph takes inline `<svg>` or text from the page's markup. The 944 legacy SVG files went with the legacy. | An icon set: a second product to curate, and bytes that no budget here could hold. |
| U18 | Fonts | The system font stack. No font files. | A typeface of its own: the legacy one is 25.7 kB for two weights in WOFF2, almost six times the core as a page downloads it. The design phase may reopen this with a number. |
| U19 | Imports of a component module | Only `mantis-js`; `check` rejects any other. The page preloads the core, so no module makes the browser wait for a file the document did not name. | A helper module shared by components: less repeated code, for a request that starts only when the module that imports it has arrived, which is one round trip more or one more preload line for every page to remember. |
| U20 | Where parts sit | Where the reference page shows them, as direct children: the list and the panels of `m-tabs`, the tabs of the list. The stylesheet selects them with child combinators, and the element throws on a wrapper in between. | Parts at any depth: a page may wrap them freely, and a component's selectors then reach the parts of a component nested inside it, or every part needs a class of its own. |
| U21 | The look | One sheet: every control is drawn in the page's ink on the page's own surface, with 1px lines and square corners, and one accent is spent on the primary action and the selected item. A button is a frame; a tab is a flap of the sheet, open to its panel. `DESIGN.md` records it. | Four other directions were drawn on the same two components and reviewed with the maintainer: a wall with labels (bars under plain text: the safe alternative), acetate over board (the most characteristic, with a leaf at 1.18:1 against its ground), a signal colour that fills the selected tab (the heaviest base to theme), and the category's standard of chips on a grey track. |
| U22 | Radius of a tab | A tab takes `--m-radius` up to 0.75rem, also when `--m-tabs-radius` asks for more. The strip in the accent keeps to the straight part of the flap's top edge, so no radius bends it. | No limit: a theme with pill buttons turns a tab into an arch with no straight edge. A limit on the global token only: an explicit pill radius still breaks the shape. |
| U23 | Tabs that do not fit | One row that scrolls, with the platform's thin scrollbar in the colour of the text. The element takes the list out of the Tab sequence, where Firefox would put a box that scrolls. | A hidden scrollbar: cleaner, and the only sign of more tabs is a label cut at the edge. Wrapping: every tab visible, but a flap cannot join its panel from a second row. |
| U24 | Click outside a dialog | A click that starts and ends on the backdrop closes the dialog, with an empty `returnValue`. The backdrop is the dialog itself, and the body is its only child, covers it and scrolls in its place: the element tells outside from inside by the target of the event and reads no layout. | `closedby="any"`: no script, and Limited availability. Comparing the pointer with the dialog's box: a layout read, which `check` rejects in a module, and a press on the dialog's own scrollbar would count as outside. |
| U25 | The page behind a dialog | It does not scroll: one rule of the block sets `overflow: hidden` on the root while a dialog is modal, however it was opened. Where scrollbars take space the page gets wider by one scrollbar while the dialog is open. | Script that pins the body and restores the scroll position: a listener and a layout read to save that shift. `scrollbar-gutter: stable` on the root, in the base layer: no shift, and a gutter on every page that never opens a dialog. |
| U26 | How a dialog and a toast come and go | As the look policy says: at once in, and out in the time of `--m-motion` where the browser keeps a closing dialog on top (`overlay`, Chromium only today); elsewhere the dialog leaves at once. A toast leaves at once everywhere, because `bindList` removes an item when it leaves the array. | An enter transition with `@starting-style`, as the plan first said: against the policy approved with U21. An exit for toasts: a second timer and a leaving state in the element, or a core that waits before it removes an item. |
| U27 | What `m-dialog` adds to the API | Nothing: no option, method, signal or event. A page opens it with the trigger or the native `showModal()`, hears the native `close` and reads `returnValue`, which the element empties unless a button with a `value` closed the dialog: natively Escape and a button with no `value` keep the one before. | `open()`, `close()` and a `dialog-close` event: three names for three things the platform already has, and a second way to do each. |
| U28 | Toasts | `add(text)` and nothing else. Text only; six seconds, and longer while the pointer or the focus is on the list; `role="log"`, so that only what comes is announced; one list for the page, at the end corner of the window. | Options for the time, the kind and the corner, an action inside a toast, a handle to remove one: each a decision for every call, and an action in a message that leaves by itself is one that a keyboard or screen reader user may never reach. |
| U29 | Sheets over the page | A dialog and a toast are the page's sheet again: its surface, a 1px frame of ink and no shadow, with corners that take `--m-radius` up to 0.75rem as a tab does (U22). The page behind a dialog is veiled with the surface at 80%, not darkened. | A shadow and a dark scrim, the category's standard: a second way to show depth in a look that has none, and in the dark scheme a scrim of ink is a white veil. No limit on the radius: a theme with pill buttons turns a dialog into a pill that cuts its text. |
| U30 | What the page check reports | The three kinds of the plan (a module not imported, a name the library does not have, a value outside its list) and four that are as silent: the stylesheet not loaded; on an element of the library, a plain attribute that is no option; an option spelt the other way (`variant` on a native element, `data-activation` on a custom one); a `data-ref` that only an element of the library can read and is not one of its parts. | Only the three: `<m-dialog open>`, `data-ref="content"` and a page with no stylesheet stay silent, and they are what an agent that guesses writes. What the check does not see is in Known limits. |
| U31 | Whose a name is | A tag or a class that starts with `m-` and a letter is the library's. A tag that the page defines is left alone, and so are the refs and the `data-*` attributes that the library does not read. | Report only a name close to one of the library's: a distance and a threshold to tune, and `m-card` passes. The rule costs a line for each `m-auto` or `m-px` of a page that also uses Tailwind. |
| U32 | The API of the check | `check(document)` gives lines of text and has no option. Every call reads the index and the reference pages again, from where the library is served, with the parser of the tests, which ships since then. | Rules to turn off, or a structured result: a second way to call it and a format to keep, where a test can filter the list. A cache: state between calls, to save five local requests. Contracts as generated JSON: a build step and a second copy of the contract. |
| U33 | What a line of the check says | The opening tag as the page wrote it, what is wrong, the names the contract has and the fix, so that no other file has to be read. An unknown name gets the list of every component. Equal lines are reported once. | A pointer to the reference page: one more file to read for each fault. The list of every component grows with the library, 4 names today; the nearest name would replace it, at the cost of a distance function. |
| U34 | A form control | A styled native element with no script: a class on the `<label>` that wraps the control (`m-field`, `m-checkbox`, `m-radio`, `m-switch`) or on the control itself (`m-select`). The label wraps its control, so a page writes no `id` and no `for`, and a click on the text reaches the control. | A custom element for each control: a module and a round trip to restyle what the platform does, and a form-associated element to rebuild value, validation and autofill. A label beside its control, joined by `for` and `id`: two names to invent and keep equal for each field. The form of Measurements costs 267 tokens that way and 137 as built. |
| U35 | The hint and the error of a field | A hint is a `<small>` inside the label, or inside the legend of a group: it is read with the name and needs no `aria-describedby`. Validation is the platform's (`required`, `type`, `minlength`, `pattern`), and the browser names the problem itself, in the user's language, when the form is submitted. The library adds only the look of a control that fails (U36). | A hint outside the label, joined by `aria-describedby`: an id for each field. An error text of the library under the control: script to write it, translate it and tie it to the control. A page that wants messages of its own writes them and owns them. |
| U36 | A control that fails | A frame of 2px in the same ink, from `:user-invalid`: only once the user has tried the control or the form. The padding gives the pixel, so no box and no text moves. There is no colour for errors: the palette keeps its four roles. | A role for danger: a fifth colour to hold to contrast in both schemes and under every theme, and a state told by colour alone until a second mark joins it anyway. `:invalid`: every required field is framed before anything was typed. |
| U37 | A disabled control | The dashed frame of U21 and a value at 58% of the ink. The label of a field and the legend of a group stay in ink, because they still say what the value is; the text of a choice is dimmed with its box, because it is the choice. | Dimming the whole field with `:has(:disabled)`: the name of a value that cannot change is what a reader still needs. `opacity` on the control: it fades the frame, which is the mark. |
| U38 | The select | The native `<select>` with the frame of a field and an arrow drawn by the block: a gradient in the select's ink at the end edge, which `:dir(rtl)` moves. The list of options stays the platform's. Where the system forces its colours a gradient is not painted, so there the select is the platform's own, with its arrow. One choice only. | A listbox in script: the largest module of the library, to redo what the platform does for a keyboard, a screen reader and a phone. The customizable `<select>`: Limited availability. An arrow as an image in a `url()`: its colour cannot follow the ink of a theme. `multiple`: another control, which checkboxes replace. |
| U39 | Choices | A checkbox and a radio are the native input with `appearance: none` in a box of 1.5rem: no fill at rest, the accent and a mark once made. The mark is made of borders, so it stays where the system forces its colours: a check that no direction mirrors, a dash for `indeterminate`, a dot. A checkbox takes the radius up to 0.375rem and a radio is always round, so no theme makes one look like the other. Each block selects its input by type or role: a wrong input under the class stays the platform's, which shows the mistake. A choice that is made takes no hover or press tint. | `accent-color` on the platform's control: the box, its size and its frame stay each engine's, under the 24px of a target. A mark as a background image or a mask: gone in forced colours. Tints on a made choice: six lines more than the 60 of a block, and the cursor still says that it answers. One block for the three choices: a block has one root (the stylesheet test). |
| U40 | The switch | `<input type="checkbox" role="switch">` under `m-switch`. The role is what a screen reader announces and what the block selects, so without it the input stays the platform's checkbox. A track of 2.75 by 1.5rem with a thumb: a frame at the start when off, filled and at the end when on, so the state is told by place and shape as well as by the accent. It is for a setting that applies at once: the page acts on `change`. | A `<button aria-pressed>`: no value in a form, and script to keep the state. The `switch` attribute of WebKit: one engine. A switch told from a checkbox by its class alone: one announcement for two controls that promise different things, since a checkbox waits for the form. |
| U41 | A group of choices | `m-field` on a `<fieldset>`: the legend is the label, a hint is a `<small>` in the legend and each choice is a label in the group. It is the class of a text field because it is the same thing, a name and a hint for a control. `<fieldset disabled>` disables the group. | A class of its own: a second name for a field. `role="group"` on a `<div>`: `aria-labelledby` and an id, where a fieldset has its legend. |
| U42 | A form in a dialog | `m-dialog` makes each button of its form that has no `value` a `type="button"` that closes the dialog: it only closes, so it neither checks the fields nor takes the Enter of a field, which then presses the first button with a `value`. The platform checks the fields, and `submit`, which bubbles, reaches the page before the dialog closes: the page reads `new FormData(event.target)` and names no field inside the dialog. The core is not changed. | `formnovalidate` on Cancel, written by the page: Cancel is still the button that Enter presses, and an attribute to forget in silence. The main button first in the markup: against the order of the reference page. A `ref()` that enters a nested element: a change in the core for what `submit` already carries. |
| U43 | A class on the wrong element | The page check reports a class of the library on an element that its reference page never shows it on, such as `m-checkbox` on the `<input>`, with the elements it goes on and the tag to write. It reads them from the examples of the page. | A column in every reference page that names the element: a second place for what each example shows. Silence: the blocks select the input inside its label, so the mistake is a control with the platform's look and no error. |
| U44 | Firefox in the tests | Its test files run one at a time (`fileParallelism: false` on its instance). Firefox gives the focus to one window at a time, so pages that run together take it from one another: a key press loses its second half, a focus ring is gone before it is read. And no test lets Tab leave its document: it mounts the stop to land on, because the browser takes the focus some time later. Numbers are in Measurements. | Files in parallel, as on the other engines: three runs of four failed under load, each in another keyboard test. A retry for a test that fails: a real fault that comes and goes would pass too. A check in every test that its window kept the focus: it has to wait for an event that may not come. |
| U45 | The budget of `docs/components.md` | 71 lines and one for each component: what every component shares stays as short as it was, and the list grows by the one line a component adds. Approved on 2026-12-17, when the file held 80 lines of 80 with nine components. | A fixed number that each wave raises by hand, or a list in a file of its own: one more file to read on every task. |
| U46 | What a class holds | The page check reports a class of the library that sits on the right element with none of what every example of that class holds inside that tag, in any reference page: a tag, with its `type` and `role` where the examples write them. `m-switch` holds `<input type="checkbox" role="switch">`, `m-select` an `<option>`, a group of `m-field` a `<legend>` and a `<label>`. What only some examples hold is not asked for. | A list of what is required in every page: a second place to keep true. Silence: a switch with no role showed the platform's checkbox and passed. |
| U47 | A navigation component | A class on the native `<nav>` around a list of links, with no script: `m-breadcrumb`, `m-pagination` and `m-navbar`. The page writes `aria-label`, which names the landmark, and `aria-current="page"` on the link of the page that is open: only the page knows both, and the block selects the state there. That link is told by a shape: text with no underline in a breadcrumb, a frame filled with the accent in the other two, which takes no tint. The states of a link sit in `:where()`, so that the link of a later block is never outweighed. | A custom element that finds the open page from the URL: script, and a rule for which link matches. A class on every part: 460 tokens for the three first examples, against 265. |
| U48 | The breadcrumb | An `<ol>` of links from the home page to the page that is open, which is the last link. The stylesheet draws the line between two items as a slanted border: a shape, so nothing reads it aloud and no direction mirrors it. A trail too long for its line wraps. | A separator in the markup or in `content`: a screen reader may read it, and `content` with an alternative text is not Widely available. The open page as plain text: a second shape of item to write. |
| U49 | Pagination | An `<ol>` of the links that the page or its server computes: each at least 2.5rem wide and tall with no frame, the page that is open framed and filled. Where there is no previous or no next page the item is left out, and an item with no link is a gap in the numbers. A row too long for its line wraps. | An element that renders the links from `page` and `total`: script, options and a rule for the URL of a page, which is the application's. A disabled link: HTML has none, and one made of `role` and `aria-disabled` is a link that goes nowhere. |
| U50 | The navigation bar | The link of the site, a `<ul>` of links and, at the end of the bar, what the page writes after the list. A list too long scrolls inside the bar with a thin scrollbar, as a tab list does (U23), and leaves around its links the room of a focus ring. The bar draws a line under itself and has no position: where it sits is the page's layout. Nothing folds into a menu. | A menu button under some width: script, an overlay, which waits for popover (Browsers), and a query of the viewport, which a component may not make. Wrapping: a bar of two lines that pushes the page down. |
| U51 | The pointer in the tests | One setup file wraps the pointer actions of the test runner and, after a test that used one, parks the pointer at the middle of the start edge, where no example is rendered. No test parks it by itself. | Parking after every test: 45 ms each, 1.3 s of the check with 220 tests. Parking in each file that hovers, as before: a file that forgets leaves the pointer on the next file's example. |
| U52 | A content component | A class on a native element around content that the page writes freely, with no script, no option and no token besides a role or the radius: `m-table`, `m-card`, `m-alert` and `m-prose`. The examples of such a class have no tag in common, so the page check (U46) asks nothing of what it holds, and a test of each holds that. A link in text is drawn in the ink with a 1px underline, as in a breadcrumb (U48), with a padding that makes it a target of 24px in a line of text. | A class on every part (`m-table__cell`): 252 tokens for the first table, against 159. An element that renders from data: the page or its server already has the markup. |
| U53 | The table | A class on `<table>`: as wide as its place, a 1px line under every row and none between columns, headers at weight 500, text at the start, digits of one width. Cells wrap. A table wider than its place and the alignment of a column are the page's. | A wrapper that scrolls: it needs `tabindex`, a `role` and a name to be reached by keyboard, three things for the page to forget, and a second element for the class. An option for the alignment of a column: the cell's own style says it in fewer tokens. A fill on every other row: no fill at rest (U21). |
| U54 | The card | A class on the element that fits what it frames, `<article>` in the examples: a frame of 1px, a padding and the radius up to 0.75rem. The margins of its first and last child do not add to the padding. | Parts for a header, a body and a footer: the page's own headings and paragraphs say it. A card that is one link: a frame around a link is a button (U21), and a link inside the card does it. A shadow: the look has no depth. |
| U55 | The alert | A class on a `<div>` in the flow of the page: a frame and the accent strip of the selected tab (U22), one look. The page writes `role="status"` or `role="alert"` only on a message that a script adds; a message that leaves is a toast. | Kinds for information, success, warning and danger: they need colours the look does not have (U36), and the words of the message already say which it is. A close button: it needs a script, and what closes is a toast. A `role` on every alert: a message that is in the page when it loads is not announced, and the role would make it a live region for nothing. |
| U56 | Prose | A class on the box around running text that people wrote: 70 characters wide at most, its direct children `spacing.4` apart, a heading `spacing.5` after what comes before, sizes of 2, 1.5, 1.25 and 1rem. A `<pre>` wraps its lines, a quote has a 1px line at its start, a rule is 1px of the ink, an image never exceeds the measure. | Styling bare elements in the base layer: a page's own markup would change look by loading the library. A `<pre>` that scrolls: no keyboard reaches it in every browser without a `tabindex` the writer forgets. A table inside prose styled by it: it takes `m-table`. |

## Kinds of component

| Kind | Root | Ships | Built |
|---|---|---|---|
| Styled native element | A class on the element: `<button class="m-button">` | A block in the stylesheet | button, field, select, checkbox, radio, switch, breadcrumb, pagination, navbar, table, card, alert, prose |
| Behaviour over markup | A custom element around the markup: `<m-tabs>` | A block and a module | tabs, dialog |
| Rendered from data | A custom element that clones a `<template>` from the page with `bindList` | A block and a module | toasts |

## Verification

`npm run check` keeps the core's steps, order and rules: lint (Biome, which also covers CSS and HTML), tests in
Chromium, size, context. `check:full` adds WebKit and Firefox, which runs one file at a time (U44), and CI runs it
in the dev container.

Shared tests cover every component without being written again. Each also runs on seeded faults, so a rule that
stops catching its fault fails the check.

| File | What it holds |
|---|---|
| `src/examples.test.js` | Every `html` example of a reference page starts with no error, adds no element and moves no box. It passes axe-core in the light and in the dark scheme. Every Tab stop shows the focus ring, and every interactive element measures at least 24 by 24 CSS pixels. |
| `src/contract.test.js` | A reference page, its element and its block agree on names, parts, options, values and the tokens of its own, and the element rejects a value outside its list with an error that names the valid ones. |
| `src/stylesheet.test.js` | The stylesheet, read through the CSSOM: the two layers, one block per documented component, no token that is not declared, every role read through the component's own name (U9), no `!important` (inside a layer it would beat the page), logical properties only, motion only under `prefers-reduced-motion: no-preference` and only of properties that cause no layout, no viewport query. |
| `src/gallery.test.js` | Real pages served as plain files, where the browser resolves the import map itself: the gallery renders every example, the page setup of `docs/components.md` works as written, no request waits for another, and the page check finds nothing, run as the index tells a test outside the page to run it. |
| `src/check.test.js` | The page check (U30 to U33, U43, U46) finds nothing in any example of any reference page, and gives the exact line for each kind of fault it knows, each seeded. |
| `scripts/check.js` | The budgets below, the peer pin, and a component module that imports only the core and reads no layout. |

| Budget, enforced by `check` | Limit | Measured |
|---|---|---|
| Component module as written, gzip -9 | 1500 bytes each | `tabs.js`: 1480 |
| The stylesheet as written, gzip -9 | 14 000 bytes, about what one round trip carries | 4403: the base layer and sixteen blocks |
| A component's block in the stylesheet | 60 lines | `m-tabs`, `m-checkbox` and `m-switch`: 60, with no blank line (`m-tabs` has 72 with one between rules) |
| Reference page | 60 lines each | `tabs.md`: 59 |
| `docs/components.md` | 71 lines and one for each component, 120 columns (U45). It was 60, then 80 from 2026-12-16 | 87 of 87 with sixteen components |
| `AGENTS.md` | 60 lines, 120 columns | 60 |
| The whole `check` | 10 seconds | 5.5 to 6.6 s (Known limits) |

Sizes count the file as written because that is what a page with no build downloads. An agent never reads the
stylesheet whole: it reads the block of the component it works on.

## Policies

### Components

What no tool enforces:

- The same option and value mean the same in every component.
- An interactive component implements its WAI-ARIA Authoring Practices pattern, with a test for each key.
- A reference page starts with the smallest valid example.
- Nothing observes or listens on the whole document without a decision here.

### Browsers

The core's policy applies as written: Baseline Widely available with no fallback, and for anything newer, feature
detection, a fallback of at most 20 lines, no polyfill, tests for both paths and a row below.

CSS adds a case the core does not have: a declaration that an older browser skips. It may use a Baseline Newly
available feature when the component is complete without it (same content, same function, same layout), and it
gets a row below. No test can take the other path, so the row is the review.

| Feature | Status on 2026-12-12 | Use |
|---|---|---|
| Nesting, `:has()`, `light-dark()`, `color-mix()`, `oklch()`, system colours, cascade layers, container size queries, logical properties, `:focus-visible`, `:user-invalid`, `:dir()`, `:where()`, `appearance`, `forced-colors`, `conic-gradient()`, `text-decoration-thickness`, `text-underline-offset`, `font-variant-numeric`, `overflow-wrap: anywhere`, subgrid, `<dialog>`, `inert`, import maps, `modulepreload` | Widely available; `light-dark()` since 2026-11-13 is the newest | Free to use. |
| `@starting-style`, `transition-behavior` | Newly; widely in 2027-02 | `transition-behavior`: the exit of a dialog, with `overlay` below. `@starting-style` is not used: a state arrives at once (U26). |
| `overlay` | Limited: Chromium only | The exit of a dialog, inside `@supports (overlay: auto)` and with a test for each path: elsewhere the dialog leaves at once. |
| `<details name>` | Newly; widely in 2027-03 | Not used. |
| Popover | Newly; widely in 2027-07 | Not used. Menus, tooltips and other overlays wait for it. |
| Invoker commands (`commandfor`) | Newly; widely in 2028-06 | Not used: a dialog is opened by its element's script. |
| `@scope` | Newly; widely in 2028-09 | Not used. See Known limits. |
| `scrollbar-width`, `scrollbar-color` | Newly; widely from 2027-06 at the earliest | The thin bar of a tab list or of the list of a navigation bar that scrolls, as enhancement only: without them the bar is the browser's own. |
| `resize` | Limited: not in Safari on iOS | The handle of a `<textarea>`, kept to the block axis, as enhancement only: without it a textarea keeps the height of its `rows`. |
| Anchor positioning, `closedby`, `interpolate-size`, customizable `<select>`, `accent-color`, CSS module scripts | Limited | Not used. |

### Development dependencies

Four of the core's five, at the same versions and for the same reasons: Biome, Vitest, its Playwright provider
and Playwright. Not esbuild: sizes here count the file as written, so nothing needs a minifier. And one more:

| Package | Why it is needed |
|---|---|
| `axe-core` 4.14.1 | Accessibility rules (names, roles, contrast) on every documented example. No dependencies of its own; MPL-2.0, used only in tests. One audit takes 22 ms, the first 89 ms. It needs a real browser to compute contrast, which the tests already have. |

### Look

The visual language is U21, approved by the maintainer on 2026-12-13: taste is not machine-verifiable, so tests
hold only what must survive any theme. The legacy look (flat palette, Marvel) is not carried over. What no tool
enforces:

- Ink before colour. Lines, frames and the focus ring take `--m-text`; the accent marks only the primary action
  and the selected item.
- A state is never told by colour alone: the selected tab has its flap, a disabled button its dashed frame, a
  choice that is made its mark and a control that fails a second pixel of frame (U36).
- A border exists only where a line is drawn, because forced colours paint a transparent one. A mark that must
  survive forced colours is a border, an outline or text, not a background or a shadow.
- A state arrives at once and leaves in the time of `--m-motion`.
- What sits in a box that scrolls draws its focus ring inside itself, or the box leaves the room of the ring
  around it.
- What lies over the page is the page's sheet with a frame of ink: no shadow, and no veil darker than the
  surface (U29).

## Plan

Each phase ends with a stop, the measured numbers and the open questions.

- Done on 2026-12-12: the legacy is removed from this branch (it stays on `master`, and `gh-pages` is not
  touched), and Phase 2, the foundation: the toolchain, the core as a peer, the shared tests, the gallery,
  `AGENTS.md`, `docs/components.md` and `m-tabs` with the markup of U4 and a structural block.
- Done on 2026-12-13: Phase 3, the visual language. Five directions were drawn on the two components and reviewed;
  the one chosen (U21) became the tokens of the base layer, `m-button` and the styled `m-tabs`.
- Done on 2026-12-13: Phase 4, the rest of the first wave. `m-dialog` adds to `<dialog>` what it lacks on the
  Baseline floor: opening from a trigger, closing by a click outside, a page that stays still and an exit (U24 to
  U27). `m-toasts` is the first component rendered from data: it clones the page's template with `bindList`, and
  each toast owns a timer that the effect of its item clears (U28). Neither needed a change in the core.
- Done on 2026-12-17: Phase 5, the page check. `mantis-ui/check.js` gives a page's own test the list of what is
  wrong in a document, each line with its fix (U30 to U33). It reads the reference pages with the parser the tests
  use, `src/reference.js`, which ships with the package since then. It is to markup what a type checker is to code.
- Done on 2026-12-17: the forms wave. `m-field`, `m-select`, `m-checkbox`, `m-radio` and `m-switch` are styled
  native elements with no script; validation, its messages and the list of a select stay the platform's. A form
  with fields works in `m-dialog`, and the page check reports a class on the wrong element (U34 to U44). The
  core is not changed.
- Done on 2026-12-17: the navigation wave. `m-breadcrumb`, `m-pagination` and `m-navbar` are classes on the native
  `<nav>` with no script, and the page marks the page that is open with `aria-current` (U47 to U50). The page
  check reports a class that lacks what it holds (U46), and the list of `docs/components.md` has a budget that
  grows with it (U45). The core's tests run Firefox one file at a time as well (D21).
- Done on 2026-12-18: the content wave. `m-table`, `m-card`, `m-alert` and `m-prose` are classes on a native
  element with no script and no option, around content the page writes freely (U52 to U56). The tests park the
  pointer only after a test that moved it (U51).
- Later, approved on its own: overlays (menu, tooltip), after popover is Widely available in 2027-07.

## Measurements

On 2026-12-12, on 2026-12-13 where a row gives more than one number (before and after Phases 3 and 4), and on
2026-12-17 for the page check, the forms wave and the navigation wave, and on 2026-12-18 for the content wave.
Chromium 158, Firefox 155, WebKit 26.6; 4
vCPUs, wall-clock. Round trips and the first paint times of U8 were measured in scratch projects, in Chromium, with
every request delayed 100 ms; the page itself is the first round trip. U8 compares a library of 30 components on a
page that uses 5.

| What | Result |
|---|---|
| A page with no build that uses tabs downloads, besides itself | 6426 bytes in 3 requests, gzip -9: the core 4361, `tabs.js` 1441, the stylesheet 624. After Phase 3, 7288: `tabs.js` 1480 and the stylesheet 1447. After Phase 4, 7846: the stylesheet is 2005, of 14 000. After the forms wave, 8989: the stylesheet is 3148. All three are requested before any of them is answered. |
| `tabs.js`, 1441 bytes before Phase 3 | About 200 are comments and 250 the text of its five errors. |
| `dialog.js` and `toasts.js` | 942 and 964 bytes, of 1500. Their blocks are 54 and 24 lines, of 60; their pages 47 and 40 lines, of 60. With forms (U42) `dialog.js` is 1061 and its page 51 lines. |
| The five form components | No module. Their blocks are 56, 47, 60, 54 and 60 lines, and add 1130 bytes to the stylesheet; their pages are 57, 43, 41, 45 and 39 lines. |
| Round trips until a component works | 2 with the core preloaded, about 220 ms. 3 without the preload, about 325 ms. |
| The import map after the preload instead of before it | Works in Chromium and WebKit. Firefox ignores the import map, and no module loads. The page setup test fails on it. |
| Tokens an agent writes | Three tabs: 118, against 268 with every attribute. The page setup, once per page: 103. Stylesheet links for four components: 93 one by one, 19 for one stylesheet. A form with a field, a select, two radios in a group and a checkbox: 137, against 267 with a wrapper, ids and classes on every part. |
| Tokens an agent reads to use tabs, before the Tokens table | 1171: `docs/components.md` 564 and `tabs.md` 607. |
| Tokens an agent reads to write a form | `docs/components.md` is now 1214; then the pages it needs: `field.md` 609, `select.md` 375, `checkbox.md` 419, `radio.md` 532, `switch.md` 395. |
| The three navigation components | No module. Their blocks are 46, 49 and 58 lines and add 644 bytes to the stylesheet; their pages are 25, 40 and 40 lines. |
| Tokens an agent reads to write navigation | `docs/components.md` is now 1287; then the pages it needs: `breadcrumb.md` 272, `navbar.md` 431, `pagination.md` 456. The three first examples are 265 tokens as written. |
| The four content components | No module. Their blocks are 21 (table), 12 (card), 22 (alert) and 59 (prose) lines and add 611 bytes to the stylesheet; their pages are 54, 30, 26 and 35 lines. |
| Tokens an agent reads to write content | `docs/components.md` is now 1372; then the pages it needs: `alert.md` 309, `card.md` 243, `prose.md` 374, `table.md` 486. The four first examples are 333 tokens as written. |
| `check`, warm, 42 tests, then 63, then 101, then 112, then 180, then 220 | 2.8 to 2.9 s, then 3.1 to 3.4 s, then 4.3 to 4.6 s, then 3.8 to 4.2 s, then 5.4 to 5.5 s, then 6.9 to 8.2 s: the same commit took 6.9 s and, an hour later, 7.7 to 8.0 s On 2026-12-18 the same 220 tests took 6.4 to 6.5 s, and 5.0 to 5.3 s with the pointer parked only after a test that moved it (U51); with the 265 tests of sixteen components, 5.5 to 6.6 s. |
| `check:full`, warm, 126 tests on three engines, then 189, then 303, then 336, then 540, then 660 | 6.7 to 7.4 s, then 9.0 s, then 12.8 to 13.0 s, then 11.4 to 12.2 s, then 24.7 to 25.6 s with the files of Firefox one at a time (15.3 to 15.9 s with them in parallel, U44), then 32.7 to 34.6 s On 2026-12-18, 24.9 s with the same 660 tests and U51, and 25.0 s with 795. |
| CI on a GitHub runner, from nothing: the image, `npm ci` and `check:full` | 106 s, of which 90 s build the image and 10.2 s are the check. With the forms wave, 90 s: 51 s build the image and 24.7 s are the check. With the navigation wave, 91 s: 54 s and 30.5 s. With the content wave, 85 s: 51 s and 24.2 s. |
| Faults seeded by hand in the real files, beyond the ones the tests seed themselves | All caught: 14 in the component, its page and its block; 8 against the rules of `check`; 4 in the page setup. |
| axe-core and the dark scheme | With no background on the root, axe-core assumes a white page: a fault that only fails in the dark scheme passed. With the base layer painting the page, it is caught on the three engines. |
| A native modal `<dialog>` on the three engines | Focus goes in and comes back to the trigger, Escape closes, and a click on the backdrop has the dialog as its target. With `overflow: hidden` on the root a wheel does not scroll the page. Only Chromium has `overlay`: there a closing dialog fades in place, elsewhere it is gone at once. In Chromium a button with no `value` keeps the `returnValue` of the close before. |
| What the tests of Phase 4 found in the tools | The pointer and an emulated media feature outlive a test file. WebKit keeps an emulated `reducedMotion` that is reset with `null`: reset it by name. The test runner moves a faked clock while it waits for the pointer. Each made a test fail only with the three engines together; then four full runs in a row passed. |
| What the tests of the forms wave found in the platform | Radios with one `name` and no form are one group across the document: a test mounts each group in a form. WebKit does not wrap the arrow keys from the last radio to the first. In `<form method="dialog">` Enter in a field presses the first submit button, and a submit button with no `value` checks the fields before it closes (U42). A disabled checkbox with `appearance: none` keeps a white veil at 50% in one engine until its background is set. |
| Firefox and the focus of the window (U44) | With its files in parallel, 38 of 180 tests lost the focus of their window in one run, some with no input of their own; on Chromium and WebKit, one: the test that left its document with Shift+Tab. With one file at a time and a stop for that Tab, none on any engine. Under load (four busy loops on the 4 vCPUs) three full runs of four failed before, each in another keyboard test of Firefox, and none of six after. Before, 19 idle runs in a row passed after 2 had failed. |
| What the tests of the navigation wave found in the tools | Playwright's Firefox reports `scrollbar-width: none` on every element, so a test compares a thin scrollbar with what the browser reports for one. Firefox gives an edge a fraction of a pixel. Biome's `noDescendingSpecificity` compares the links of unrelated blocks, hence the `:where()` of U47. |
| What the tests of the content wave found | A browser gives an `<hr>` a grey of its own, and a link in a line of text is a target under 24px: each failed a test before its declaration. The engines serialise a computed `background-size` differently, so a test compares the strip of an alert with what the browser reports for a probe. |
| The page check | `check.js` is 2251 bytes with gzip -9 and `reference.js` 1089: a test downloads them, a page does not. A call makes 5 requests, the index and the four pages, and takes 4 to 6 ms on the gallery (65 elements, Chromium, a local server); the first one also imports the module, 12 ms. An agent reads 198 tokens to use it, the section of `docs/components.md`, which is 1104 whole. With nine components and U43, `check.js` is 2363 bytes and a call makes 10 requests and takes 9 to 16 ms on the gallery (140 elements); the first, 17 ms. With U46 and twelve pages it is 2741 bytes, a call makes 13 requests and takes 17 to 29 ms on the gallery of 199 elements. With sixteen pages a call makes 17 requests and takes 13 to 32 ms on the gallery of 276 elements. |
| The check run from outside the page | An `import()` of `mantis-ui/check.js` inside Playwright's `page.evaluate` resolves through the import map of the page on the three engines. |
| A native `<button>` with the browser's own style | 21 to 23 CSS pixels tall on the three engines, under the 24 that the tests require: a button needs its block. |

Token counts use a local tokenizer as a proxy, so only the ratios matter.

## Known limits

- A page that forgets to import a module gets an element that does nothing, with no error. The page check reports
  it in the page's own test: a page with no test still gets nothing.
- The page check reads markup, not behaviour. An element that threw when it started is defined, and the check
  finds nothing wrong: the browser reports that error. It does not look inside a shadow root, at the attributes of
  a part or at a `data-*` attribute that is no option. Of a class it asks only what every example holds (U46):
  an attribute the page must write, such as `aria-label` or `aria-current`, is not checked. Its list of the
  attributes any element takes is written by hand: one the platform adds later is reported as an option until
  the list gets it.
- A `data-ref` inside an element of the library is read by that element alone: the core's `ref()` never enters a
  nested custom element. A component of the page cannot name a field inside `m-dialog` from outside; the field
  goes in a custom element of the page, inside the body. The check says so.
- Until its module runs, `m-tabs` shows only what `hidden` says: the right panel, and the rail under every tab.
  The flap of the selected tab is drawn on a box of its own, so nothing moves when it appears.
- In forced colours the strip of the selected tab and every hover tint are gone; the flap's lines and the dashed
  frame of a disabled button remain. On a touch screen a hover tint stays until the next tap.
- A radius written without a unit, `--m-radius: 0`, is invalid inside the `min()` that limits the tabs: they get
  square corners, which is what it asked for.
- Nobody has looked at the result in Safari on a Mac, in a high-contrast theme on Windows, or at the scrollbar of
  a tab list: the tests run WebKit and emulate forced colours, and a headless browser hides scrollbars. Nobody
  has used the forms on a phone, with autofill, or with a screen reader.
- `DESIGN.md` and `.impeccable/design.json` repeat the stylesheet. A test holds their token values to the base
  layer; nobody compares their prose or the sidecar's copies of the blocks: after a block changes, write them again.
- A tab list that scrolls gives no sign of the tabs it hides where scrollbars lie over the content (macOS, touch
  screens) and the cut falls between two tabs. A mark at the edge needs script or CSS that is not Baseline.
  The maintainer accepted this limit and the next on 2026-12-13.
- `::selection` and the `accent-color` of native controls stay the platform's.
- Light DOM has no style boundary: a component's selectors reach a component nested inside it. Selectors use
  child combinators to stay narrow (U20). `@scope` closes this and is not Widely available before 2028-09.
- A styled native element has no script: only the page check holds a page's markup to its contract.
- axe-core finds part of the accessibility problems. Keyboard behaviour is covered by tests written per
  component; what a screen reader announces is not tested.
- `m-tabs` implements horizontal tabs only: no `aria-orientation="vertical"`, no Delete key. Right to left:
  logical properties make layout follow the direction; arrow keys do not swap yet.
- `m-dialog`: where scrollbars take space, the page gets wider by one scrollbar while a dialog is open (U25). A
  click on the 1px frame counts as outside. Only Chromium has the exit (U26).
- A form in a dialog (U42): a button with no `value` only closes, so a second button that submits needs a `value`.
  The fields keep what was typed when the dialog closes: the page resets its form.
- The mark of a checkbox, a radio and a switch is the `::before` of an `<input>`. No specification promises one
  there; the three engines draw it once `appearance` is `none`, and a test on each holds it.
- A hint is part of the name of its control (U35): a screen reader reads it each time it names the control.
- What a control that fails says is the browser's: its words and its bubble. The frame comes only once the user
  has tried the control or the form, and a required switch gets the message of a checkbox.
- `m-select` is for one choice, and its open list is the platform's. A browser's autofill paints a field as it
  likes. A choice that is made has no hover tint (U39).
- Firefox runs its test files one at a time (U44): 9 s of `check:full` with the forms wave. It has no budget.
- `check` takes 5.5 to 6.6 s of its 10 with sixteen components, on a machine whose speed changes by a second
  within an hour: with twelve it took 6.9 to 8.2 s one day and 6.4 to 6.5 s the next. A component adds 0.3 to
  0.5 s, most of it the start of its test file, so about seven more fit.
- A table with more columns than fit is wider than its place: the page writes the box that scrolls around it,
  and aligns a column of numbers with its own style. `m-table` has no option (U53).
- `m-alert` has one look: what a message is must be in its words. A page that adds one by script writes its
  `role`, and nothing closes an alert (U55).
- `m-prose` spaces its direct children only and styles no table: text that a tool nests in wrappers keeps the
  browser's margins. Its 70 characters are 70 times the width of the font's `0` (U56).
- The page check asks nothing of what a table, a card, an alert or prose holds, because their examples have
  no tag in common (U52): a test of each holds that, and a new example can break it.
- Nobody has used the four with a screen reader or on a phone.
- A navigation with no `aria-label` or with no page marked as open is still a valid one: no test and no check
  reports it. With no script the library cannot write either.
- `m-navbar` folds nothing into a menu. On a narrow screen its list scrolls, and where scrollbars lie over the
  content only a link cut at the edge shows that there is more. Nobody has used the three on a phone or with a
  screen reader, which may read the character a page writes for a gap of `m-pagination`.
- A toast that comes while a dialog is open stays under its veil, out of reach, and its time runs. A toast closed
  from the keyboard leaves the focus on no element: the browser keeps the place, so the next Tab goes on from the
  list. Nothing limits how many toasts show at once.
- Nobody has checked on a phone that the page stays still behind a dialog, or heard a toast in a screen reader.
- Sizes count comments: what explains a module to an agent also travels to the browser.
- Both packages are `0.0.0` and private, pinned by commit. The pin names a commit of the core's pull request 7:
  it moves to a commit of `master` once that merges. A release needs a version above the legacy ones
  (`mantis-js` 0.20.1, `mantis-ui` 0.34.3), and the name `mantis-ui` on npm needs npm's support to recover.
- Neither repository has a `LICENSE` file; the legacy `package.json` here said MIT.
- In the agent's cloud session the container runs on the core's image, which has the same Node and browsers; the
  `Dockerfile` here is built by CI.
