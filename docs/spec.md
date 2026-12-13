# Spec: decisions and rationale

The code, its tests and the reference pages say what the library does. This file keeps what they cannot say: why
it is this way, what each alternative would have cost, the policies that no tool enforces, and the plan for what
is not built yet. The foundation, the look, `m-button` and `m-tabs` are built (Phases 2 and 3); 4 and 5 are proposed.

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

U1 to U18 were approved by the maintainer on 2026-12-12. On 2026-12-13 they revised U9 and approved U21 to U23. U19
and U20 were made while building the foundation and wait for review. `U` numbers belong to this library, `D` numbers
to the core.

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
| U14 | Tooling | The core's `check`, hook, container and CI, copied and adapted. | A shared tooling package: one place to fix, and a third repository to version. Here a fix to `check.js` is made twice. |
| U15 | Tabs | `m-tabs` started from the core's `examples/tabs` and changes here, first to the markup of U4. The example stays in the core. | Moving it: one implementation, but the core loses its only integration tests and the example its `AGENTS.md` points at. |
| U16 | Core changes | The library never patches or wraps the core. A missing capability stops the work and becomes a proposal in the core's spec. Two so far, both made (core D19 and D20): `docs/api.md` ships in the core's package, so that agents here read the reference of the pinned version in `node_modules`, and the core is one module, which a page preloads with one line. | Copying the reference here: two files that drift apart. Preloading the core file by file: the same speed, and every page tied to the core's internal layout. |
| U17 | Icons | Not part of the library. A component that needs a glyph takes inline `<svg>` or text from the page's markup. The 944 legacy SVG files went with the legacy. | An icon set: a second product to curate, and bytes that no budget here could hold. |
| U18 | Fonts | The system font stack. No font files. | A typeface of its own: the legacy one is 25.7 kB for two weights in WOFF2, almost six times the core as a page downloads it. The design phase may reopen this with a number. |
| U19 | Imports of a component module | Only `mantis-js`; `check` rejects any other. The page preloads the core, so no module makes the browser wait for a file the document did not name. | A helper module shared by components: less repeated code, for a request that starts only when the module that imports it has arrived, which is one round trip more or one more preload line for every page to remember. |
| U20 | Where parts sit | Where the reference page shows them, as direct children: the list and the panels of `m-tabs`, the tabs of the list. The stylesheet selects them with child combinators, and the element throws on a wrapper in between. | Parts at any depth: a page may wrap them freely, and a component's selectors then reach the parts of a component nested inside it, or every part needs a class of its own. |
| U21 | The look | One sheet: every control is drawn in the page's ink on the page's own surface, with 1px lines and square corners, and one accent is spent on the primary action and the selected item. A button is a frame; a tab is a flap of the sheet, open to its panel. `DESIGN.md` records it. | Four other directions were drawn on the same two components and reviewed with the maintainer: a wall with labels (bars under plain text: the safe alternative), acetate over board (the most characteristic, with a leaf at 1.18:1 against its ground), a signal colour that fills the selected tab (the heaviest base to theme), and the category's standard of chips on a grey track. |
| U22 | Radius of a tab | A tab takes `--m-radius` up to 0.75rem, also when `--m-tabs-radius` asks for more. The strip in the accent keeps to the straight part of the flap's top edge, so no radius bends it. | No limit: a theme with pill buttons turns a tab into an arch with no straight edge. A limit on the global token only: an explicit pill radius still breaks the shape. |
| U23 | Tabs that do not fit | One row that scrolls, with the platform's thin scrollbar in the colour of the text. The element takes the list out of the Tab sequence, where Firefox would put a box that scrolls. | A hidden scrollbar: cleaner, and the only sign of more tabs is a label cut at the edge. Wrapping: every tab visible, but a flap cannot join its panel from a second row. |

## Kinds of component

| Kind | Root | Ships | First wave |
|---|---|---|---|
| Styled native element | A class on the element: `<button class="m-button">` | A block in the stylesheet | button (built) |
| Behaviour over markup | A custom element around the markup: `<m-tabs>` | A block and a module | tabs (built), dialog |
| Rendered from data | A custom element that clones a `<template>` from the page with `bindList` | A block and a module | toasts |

## Verification

`npm run check` keeps the core's steps, order and rules: lint (Biome, which also covers CSS and HTML), tests in
Chromium, size, context. `check:full` adds Firefox and WebKit, and CI runs it in the dev container.

Shared tests cover every component without being written again. Each also runs on seeded faults, so a rule that
stops catching its fault fails the check.

| File | What it holds |
|---|---|
| `src/examples.test.js` | Every `html` example of a reference page starts with no error, adds no element and moves no box. It passes axe-core in the light and in the dark scheme. Every Tab stop shows the focus ring, and every interactive element measures at least 24 by 24 CSS pixels. |
| `src/contract.test.js` | A reference page, its element and its block agree on names, parts, options, values and the tokens of its own, and the element rejects a value outside its list with an error that names the valid ones. |
| `src/stylesheet.test.js` | The stylesheet, read through the CSSOM: the two layers, one block per documented component, no token that is not declared, every role read through the component's own name (U9), no `!important` (inside a layer it would beat the page), logical properties only, motion only under `prefers-reduced-motion: no-preference` and only of properties that cause no layout, no viewport query. |
| `src/gallery.test.js` | Real pages served as plain files, where the browser resolves the import map itself: the gallery renders every example, the page setup of `docs/components.md` works as written, and no request waits for another. |
| `scripts/check.js` | The budgets below, the peer pin, and a component module that imports only the core and reads no layout. |

| Budget, enforced by `check` | Limit | Measured |
|---|---|---|
| Component module as written, gzip -9 | 1500 bytes each | `tabs.js`: 1480 |
| The stylesheet as written, gzip -9 | 14 000 bytes, about what one round trip carries | 1447: the base layer and two blocks |
| A component's block in the stylesheet | 60 lines | `m-tabs`: 60, written with no blank line (72 with one between rules); `.m-button`: 50 |
| Reference page | 60 lines each | `tabs.md`: 59 |
| `docs/components.md`, `AGENTS.md` | 60 lines each, 120 columns | 58 and 60 |
| The whole `check` | 10 seconds | 3.1 to 3.4 s |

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
| Nesting, `:has()`, `light-dark()`, `color-mix()`, `oklch()`, system colours, cascade layers, container size queries, logical properties, `:focus-visible`, `:user-invalid`, subgrid, `<dialog>`, `inert`, import maps, `modulepreload` | Widely available; `light-dark()` since 2026-11-13 is the newest | Free to use. |
| `@starting-style`, `transition-behavior` | Newly; widely in 2027-02 | Enter and exit transitions, as enhancement only. |
| `<details name>` | Newly; widely in 2027-03 | Not used. |
| Popover | Newly; widely in 2027-07 | Not used. Menus, tooltips and other overlays wait for it. |
| Invoker commands (`commandfor`) | Newly; widely in 2028-06 | Not used: a dialog is opened by its element's script. |
| `@scope` | Newly; widely in 2028-09 | Not used. See Known limits. |
| `scrollbar-width`, `scrollbar-color` | Newly; widely from 2027-06 at the earliest | The thin bar of a tab list that scrolls, as enhancement only: without them the bar is the browser's own. |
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
- A state is never told by colour alone: the selected tab has its flap, a disabled button its dashed frame.
- A border exists only where a line is drawn, because forced colours paint a transparent one. A mark that must
  survive forced colours is a border, an outline or text, not a background or a shadow.
- A state arrives at once and leaves in the time of `--m-motion`.
- What sits in a box that scrolls draws its focus ring inside itself.

## Plan

Each phase ends with a stop, the measured numbers and the open questions.

- Done on 2026-12-12: the legacy is removed from this branch (it stays on `master`, and `gh-pages` is not
  touched), and Phase 2, the foundation: the toolchain, the core as a peer, the shared tests, the gallery,
  `AGENTS.md`, `docs/components.md` and `m-tabs` with the markup of U4 and a structural block.
- Done on 2026-12-13: Phase 3, the visual language. Five directions were drawn on the two components and reviewed;
  the one chosen (U21) became the tokens of the base layer, `m-button` and the styled `m-tabs`.
- Phase 4, the rest of the first wave. `m-dialog` adds to `<dialog>` what it lacks on the Baseline floor: opening
  from a trigger, light dismiss, page scroll lock and an enter and exit transition. `m-toasts` is the first
  component rendered from data: its data cannot exist as server HTML, its shape is the component's own, and it
  exercises what the core has only unit-tested, `bindList` with effects per item that clean up after themselves.
- Phase 5, page check. `mantis-ui/check.js` gives a page's own test the list of what is wrong in a document, each
  item with its fix: a component whose module was not imported, a name the library does not have, an option outside
  its list. It reads the same reference pages, with the parser the tests already use (`src/reference.js`, which
  stays out of the package until then). It is to markup what a type checker would be to code.
- Later waves, each approved on its own: forms (field, checkbox, radio, switch, select), navigation (breadcrumb,
  navbar, pagination), content (table, card, alert, prose). Overlays after popover is Widely available.

## Measurements

On 2026-12-12, and on 2026-12-13 where a row gives two numbers (before and after Phase 3). Chromium 158, Firefox
155, WebKit 26.6; 4 vCPUs, wall-clock. Round trips and the first paint times of U8 were measured in scratch
projects, in Chromium, with every request delayed 100 ms; the page itself is the first round trip. U8 compares a
library of 30 components on a page that uses 5.

| What | Result |
|---|---|
| A page with no build that uses tabs downloads, besides itself | 6426 bytes in 3 requests, gzip -9: the core 4361, `tabs.js` 1441, the stylesheet 624. After Phase 3, 7288: `tabs.js` 1480 and the stylesheet 1447. All three are requested before any of them is answered. |
| `tabs.js`, 1441 bytes before Phase 3 | About 200 are comments and 250 the text of its five errors. |
| Round trips until a component works | 2 with the core preloaded, about 220 ms. 3 without the preload, about 325 ms. |
| The import map after the preload instead of before it | Works in Chromium and WebKit. Firefox ignores the import map, and no module loads. The page setup test fails on it. |
| Tokens an agent writes | Three tabs: 118, against 268 with every attribute. The page setup, once per page: 103. Stylesheet links for four components: 93 one by one, 19 for one stylesheet. |
| Tokens an agent reads to use tabs, before the Tokens table | 1171: `docs/components.md` 564 and `tabs.md` 607. |
| `check`, warm, 42 tests, then 63 | 2.8 to 2.9 s, then 3.1 to 3.4 s |
| `check:full`, warm, 126 tests on three engines, then 189 | 6.7 to 7.4 s, then 9.0 s |
| CI on a GitHub runner, from nothing: the image, `npm ci` and `check:full` | 106 s, of which 90 s build the image and 10.2 s are the check |
| Faults seeded by hand in the real files, beyond the ones the tests seed themselves | All caught: 14 in the component, its page and its block; 8 against the rules of `check`; 4 in the page setup. |
| axe-core and the dark scheme | With no background on the root, axe-core assumes a white page: a fault that only fails in the dark scheme passed. With the base layer painting the page, it is caught on the three engines. |
| A native `<button>` with the browser's own style | 21 to 23 CSS pixels tall on the three engines, under the 24 that the tests require: a button needs its block. |

Token counts use a local tokenizer as a proxy, so only the ratios matter.

## Known limits

- A page that forgets to import a module gets an element that does nothing, with no error. The page check of
  Phase 5 reports it; until then nothing does.
- Until its module runs, `m-tabs` shows only what `hidden` says: the right panel, and the rail under every tab.
  The flap of the selected tab is drawn on a box of its own, so nothing moves when it appears.
- In forced colours the strip of the selected tab and every hover tint are gone; the flap's lines and the dashed
  frame of a disabled button remain. On a touch screen a hover tint stays until the next tap.
- A radius written without a unit, `--m-radius: 0`, is invalid inside the `min()` that limits the tabs: they get
  square corners, which is what it asked for.
- Nobody has looked at the result in Safari on a Mac, in a high-contrast theme on Windows, or at the scrollbar of
  a tab list: the tests run WebKit and emulate forced colours, and a headless browser hides scrollbars.
- `DESIGN.md` and `.impeccable/design.json` repeat the stylesheet. A test holds their token values to the base
  layer; nobody compares their prose or the sidecar's copies of the blocks: after a block changes, write them again.
- A tab list that scrolls gives no sign of the tabs it hides where scrollbars lie over the content (macOS, touch
  screens) and the cut falls between two tabs. A mark at the edge needs script or CSS that is not Baseline.
  The maintainer accepted this limit and the next on 2026-12-13.
- `::selection` and the `accent-color` of native controls stay the platform's.
- Light DOM has no style boundary: a component's selectors reach a component nested inside it. Selectors use
  child combinators to stay narrow (U20). `@scope` closes this and is not Widely available before 2028-09.
- A styled native element has no script, so nothing checks a page's markup against its contract before Phase 5.
- axe-core finds part of the accessibility problems. Keyboard behaviour is covered by tests written per
  component; what a screen reader announces is not tested.
- `m-tabs` implements horizontal tabs only: no `aria-orientation="vertical"`, no Delete key. Right to left:
  logical properties make layout follow the direction; arrow keys do not swap yet.
- Sizes count comments: what explains a module to an agent also travels to the browser.
- Both packages are `0.0.0` and private, pinned by commit. The pin names a commit of the core's pull request 7:
  it moves to a commit of `master` once that merges. A release needs a version above the legacy ones
  (`mantis-js` 0.20.1, `mantis-ui` 0.34.3), and the name `mantis-ui` on npm needs npm's support to recover.
- Neither repository has a `LICENSE` file; the legacy `package.json` here said MIT.
- In the agent's cloud session the container runs on the core's image, which has the same Node and browsers; the
  `Dockerfile` here is built by CI.
