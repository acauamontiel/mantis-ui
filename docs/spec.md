# Spec: decisions and rationale

Status: **proposed on 2026-12-12, waiting for the maintainer.** No production code is written before it is
approved. Once the code exists, it, its tests and the reference pages say what the library does, and this file
shrinks to what they cannot say: why, the cost of each alternative, and the policies that no tool enforces.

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

All proposed. `U` numbers belong to this library, `D` numbers to the core.

| | Decision | Proposed | Cost of the alternative |
|---|---|---|---|
| U1 | Link to the core | `mantis-js` is a peer dependency pinned by full commit id; npm installs it here and in any project that installs the library. To update it: change the id, `npm install`, `check`, one commit. Until the core has versions, a project uses the core commit the library names. | A normal dependency: a project that pins another core commit gets two cores without a word, and a signal from one never notifies an effect from the other. As a peer, that install fails with `ERESOLVE`. A branch, tag or short id: npm then needs `git`, which the dev image lacks. The registry: `mantis-js` on npm is still the 2015 library. |
| U2 | Build | None. A page maps `mantis-js` and `mantis-ui/` with an import map, preloads the core, links one stylesheet and imports the modules it uses from an inline script, so that no request waits for another: a component works after 2 round trips instead of 4, about 220 ms against 430 at 100 ms per request. | A bundle: fewer bytes (the core is 2317 bytes minified against 5067 as written), for a build step and code that is no longer what the repository shows. A page may still minify; nothing here depends on it. |
| U3 | What a component is | A markup contract, a block in the stylesheet, and a custom element only when the platform lacks the behaviour. Markup is never generated in JavaScript; repeated markup is a `<template>` in the page (core D3). | Elements that render their own markup: shorter pages, but HTML that the server, the page's CSS and the reader cannot see. |
| U4 | Markup a page writes | Only what first paint and meaning need: structure, text, labels and initial state (`hidden`). The element fills in what follows from them: roles, ids, ARIA references, `tabindex`. Three tabs take 103 tokens instead of 233. | Every ARIA attribute in the page, as in the core's example: the standard pattern, complete before any script, for 2.3 times the tokens and ids that must be unique and matched by hand. |
| U5 | Loading behaviour | Importing `mantis-ui/tabs/tabs.js` defines `<m-tabs>` and exports its class, which the core's `ref()` takes as the type. A module does nothing else at import. No index module and no loader. | The page calls `define`: free tag names, but the stylesheet selects by tag, and every page repeats the registration. An index: one import that downloads every component. A loader that imports what it finds in the page: no import to forget, for one more round trip before behaviour and an observer on the whole document. |
| U6 | Names | `m-` on everything the library owns: tags (`m-tabs`), classes (`m-button`), custom properties (`--m-accent`). | `mantis-`: unmistakable, and five characters more at every use. No prefix on classes: collisions with the page's CSS. |
| U7 | Options and state | Options are attributes with a closed list of values: plain on a custom element (`activation="manual"`), `data-*` on a native one (`data-variant="primary"`). An element throws on a value outside its list. State is styled through the attribute that carries it (`[aria-selected="true"]`, `:disabled`, `[open]`), so the look cannot drift from what assistive technology reads. | Modifier and state classes: familiar, but a second vocabulary to keep in step with ARIA, and combinations nobody defined. |
| U8 | CSS | One stylesheet, `mantis-ui.css`: native CSS, one nested block per component inside `@layer mantis.components`, so page CSS outside a layer always wins. A page links it once, with 19 tokens, and no component's styles can be forgotten. | One file per component, linked by the page: the same first paint (236 ms against 224), for 93 tokens of links for four components and unstyled markup when one is missed. An index of `@import`s: one round trip more (348 ms). Concatenating files: a build step and a generated file to keep fresh. A preprocessor: variables and nesting the platform now has. |
| U9 | Tokens | Custom properties in the stylesheet's base layer, semantic names only (`--m-surface`, `--m-text`, `--m-accent`), no raw palette. A component takes every colour, space, radius and duration from them. | Custom properties per component as the theming API: finer control, and a public surface that grows with every component. Added one at a time, when a page needs it (rule 4 of the core: stop and ask). |
| U10 | Light and dark | `color-scheme: light dark` on `:root` and `light-dark()` in the tokens. A page forces a scheme with `color-scheme` on any element. | A `.dark` class or `data-theme`: one more switch, which can disagree with the browser's. |
| U11 | The contract | The reference page is the contract. Tests read its option tables and fail when the stylesheet or the element disagrees with them. | A manifest file per component: read without parsing a table, and a second place to keep in step with the page an agent reads. |
| U12 | Verifying the look | Tests assert what must hold: axe-core on every documented example in both schemes, the focus ring, the target size, reduced motion and the stylesheet contract. No screenshots. | Screenshot comparison: it catches unintended visual change, for binary baselines per engine, an update at every intended change, and identical fonts, which only the container gives. |
| U13 | Gallery | One page renders the `html` examples of every reference page: documentation, tests and demo share one source of markup. Served as plain files with its import map, it is also the smoke test of the path with no build. | A hand-written demo page per component, as `examples/tabs` in the core: no script of its own, and a second copy of every example to keep in step. |
| U14 | Tooling | The core's `check`, hook, container and CI, copied and adapted. | A shared tooling package: one place to fix, and a third repository to version. Here a fix to `check.js` is made twice. |
| U15 | Tabs | `m-tabs` starts from the core's `examples/tabs` and changes here, first to the markup of U4. The example stays in the core. | Moving it: one implementation, but the core loses its only integration tests and the example its `AGENTS.md` points at. |
| U16 | Core changes | The library never patches or wraps the core. A missing capability stops the work and becomes a proposal in the core's spec. Two so far. Ship `docs/api.md` in the core's package, so that agents here read the reference of the pinned version in `node_modules`. And make the core one module, which a page preloads with one line: 4277 bytes instead of 5067, 1 request instead of 4, and 3 round trips instead of 4 for a page that forgets the hint. | Copying the reference here: two files that drift apart. Preloading the core's four files from every page: the same speed, and every page tied to the core's internal layout. |
| U17 | Icons | Not part of the library. A component that needs a glyph takes inline `<svg>` or text from the page's markup. The 944 legacy SVG files went with the legacy. | An icon set: a second product to curate, and bytes that no budget here could hold. |
| U18 | Fonts | The system font stack. No font files. | A typeface of its own: the legacy one is 25.7 kB for two weights in WOFF2, five times the core as a page downloads it. The design phase may reopen this with a number. |

## Anatomy

```
src/mantis-ui.css        the stylesheet: tokens, page defaults, the focus ring, one block per component
src/tabs/tabs.md         reference page and contract: markup, options, API, keys; its examples run as tests
src/tabs/tabs.js         the custom element, only when there is behaviour to add
src/tabs/tabs.test.js    keyboard and contract tests
docs/components.md       how to set a page up, then one line per component
index.html               the gallery
```

```html
<script type="importmap">
	{ "imports": { "mantis-js": "/node_modules/mantis-js/src/index.js", "mantis-ui/": "/node_modules/mantis-ui/src/" } }
</script>
<link rel="modulepreload" href="/node_modules/mantis-js/src/index.js" />
<link rel="stylesheet" href="/node_modules/mantis-ui/src/mantis-ui.css" />
<script type="module">
	import "mantis-ui/tabs/tabs.js";
</script>
```

Until the core is one module (U16), the page preloads its four files.

| Kind | Root | Ships | First wave |
|---|---|---|---|
| Styled native element | A class on the element: `<button class="m-button">` | A block in the stylesheet | button |
| Behaviour over markup | A custom element around the markup: `<m-tabs>` | A block and a module | tabs, dialog |
| Rendered from data | A custom element that clones a `<template>` from the page with `bindList` | A block and a module | toasts |

One way for each thing:

- In: attributes for options, public methods for commands and data (`select(index)`).
- Out: public read-only signals (`selected`) and bubbling events named `<component>-<event>` (`tabs-change`).
- A part is named once, with `data-ref`. The stylesheet and the script both use that name.
- The same option and value mean the same in every component.
- An element checks its markup and its options in `connect()` and throws `[m-tabs] …` in one line that names the
  fix. Every `throw` has a test.
- An interactive component implements its WAI-ARIA Authoring Practices pattern, tested with trusted keyboard input.
- A reference page starts with the smallest valid example.

For speed:

- State that first paint depends on is in the markup, and the stylesheet is linked in `<head>`, never added by
  script. An element that starts moves nothing.
- A module only defines its element at import. `connect()` reads no layout (`getBoundingClientRect`,
  `offsetWidth`, `getComputedStyle`), and nothing observes or listens on the whole document without a decision here.
- A transition names its properties, none of them a layout property.

## Verification

`npm run check` keeps the core's steps, order and rules: lint (Biome, which also covers CSS and HTML), tests in
Chromium, size, context. `check:full` adds Firefox and WebKit, and CI runs it in the dev container.

Shared tests cover every component without being written again:

- Examples: each `html` block of a reference page is mounted, must upgrade with no error and pass axe-core, in the
  light and in the dark scheme. It must also occupy the same box before and after its element is defined.
- Contract: every option and value in a reference page's table exists in the stylesheet or the element, and
  nothing else does.
- Stylesheet, read through the CSSOM: one block per component, each under the root of a component that has a
  reference page. It rejects a `var()` that the base layer or the block does not declare; `!important`, which
  inside a layer would beat the page; a physical direction (`margin-left`, `right`); a `transition` or `animation`
  outside `@media (prefers-reduced-motion: no-preference)`, or of `all`; and a viewport size query, because a
  component adapts to its container.
- Tab sequence: every stop in an example shows the focus ring and measures at least 24 by 24 CSS pixels.
- Smoke: the gallery, served as files, renders with no console error and no undefined element.
- Modules: `check` rejects a layout read in a component module.

Each interactive component adds its own keyboard and contract tests. Prototyped so far (Measurements): the
stylesheet rules for layer, root, `var()`, direction and motion; axe-core; scheme emulation; the smoke test.
The other shared tests are not prototyped.

| Budget, enforced by `check` | Limit | Measured today |
|---|---|---|
| Component module as written, gzip -9 | 1500 bytes each | tabs: 1270, or 951 without its comments |
| The stylesheet as written, gzip -9 | 14 000 bytes, about what one round trip carries | prototype: 607 for the base and a button |
| A component's block in the stylesheet | 60 lines | prototype button: 30 |
| Reference page | 60 lines each | none yet |
| `docs/components.md`, `AGENTS.md` | 60 lines each, 120 columns | none yet |
| The whole `check` | 10 seconds | core: 2.0 to 2.4 s |

Sizes count the file as written because that is what a page with no build downloads. An agent never reads the
stylesheet whole: it reads the block of the component it works on.

## Policies

### Browsers

The core's policy applies as written: Baseline Widely available with no fallback, and for anything newer, feature
detection, a fallback of at most 20 lines, no polyfill, tests for both paths and a row below.

CSS adds a case the core does not have: a declaration that an older browser skips. Proposed rule: it may use a
Baseline Newly available feature when the component is complete without it (same content, same function, same
layout), and it gets a row below. No test can take the other path, so the row is the review.

| Feature | Status on 2026-12-12 | Use |
|---|---|---|
| Nesting, `:has()`, `light-dark()`, `color-mix()`, `oklch()`, cascade layers, container size queries, logical properties, `:focus-visible`, `:user-invalid`, subgrid, `<dialog>`, `inert`, import maps, `modulepreload` | Widely available; `light-dark()` since 2026-11-13 is the newest | Used. |
| `@starting-style`, `transition-behavior` | Newly; widely in 2027-02 | Enter and exit transitions, as enhancement only. |
| `<details name>` | Newly; widely in 2027-03 | Not used. |
| Popover | Newly; widely in 2027-07 | Not used. Menus, tooltips and other overlays wait for it. |
| Invoker commands (`commandfor`) | Newly; widely in 2028-06 | Not used: a dialog is opened by its element's script. |
| `@scope` | Newly; widely in 2028-09 | Not used. See Known limits. |
| Anchor positioning, `closedby`, `interpolate-size`, customizable `<select>`, `accent-color`, CSS module scripts | Limited | Not used. |

### Development dependencies

The core's five, at the same versions and for the same reasons, plus one:

| Package | Why it is needed |
|---|---|
| `axe-core` 4.14.1 | Accessibility rules (names, roles, contrast) on every documented example. No dependencies of its own; MPL-2.0, used only in tests. One audit takes 22 ms, the first 89 ms. It needs a real browser to compute contrast, which the tests already have. |

### Look

The visual language is designed in Phase 3 and approved by the maintainer: taste is not machine-verifiable. The
legacy look (flat palette, Marvel) is not carried over. The design works inside this spec: tokens only, both
schemes, WCAG 2.2 AA contrast, the system font stack, the budgets.

## Plan

Each phase ends with a stop, the measured numbers and the open questions.

- Done on 2026-12-12: the legacy is removed from this branch. It stays on `master`, and `gh-pages` is not touched.
- Phase 2, foundation. Copy and adapt the core's toolchain, with the demo on port 8081 so that both containers run
  side by side. Install the core as a peer. Write the shared tests, the gallery, `AGENTS.md` and
  `docs/components.md`, and prove them with `m-tabs`: the markup of U4, the 12 keyboard tests of the core's
  example, a reference page and a structural block in the stylesheet.
- Phase 3, visual language. A design step proposes colour, type, space, shape and motion on the gallery. The result
  is the stylesheet's base layer, `m-button` and the styled `m-tabs`.
- Phase 4, the rest of the first wave. `m-dialog` adds to `<dialog>` what it lacks on the Baseline floor: opening
  from a trigger, light dismiss, page scroll lock and an enter and exit transition. `m-toasts` is the first
  component rendered from data: its data cannot exist as server HTML, its shape is the component's own, and it
  exercises what the core has only unit-tested, `bindList` with effects per item that clean up after themselves.
- Phase 5, page check. `mantis-ui/check.js` gives a page's own test the list of what is wrong in a document, each
  item with its fix: a component whose module was not imported, a name the library does not have, an option outside
  its list. It reads the same reference pages. It is to markup what a type checker would be to code.
- Later waves, each approved on its own: forms (field, checkbox, radio, switch, select), navigation (breadcrumb,
  navbar, pagination), content (table, card, alert, prose). Overlays after popover is Widely available.

## Measurements

On 2026-12-12, in scratch projects outside both repositories. Chromium 158, Firefox 155, WebKit 26.6. Times are
Chromium with every request delayed 100 ms; the page itself is the first round trip.

| What | Result |
|---|---|
| Bytes with no build, gzip -9 | Core: 5067 in 4 requests, 4277 as one file, 2317 minified and bundled. Tabs module: 1270, 808 minified. CSS hardly changes: 353 against 320. |
| Round trips until a component works | 4 with no hint, about 430 ms. 2 with the core preloaded, as four files or as one, about 220 ms. 3 with the core as one file and no hint, about 325 ms. |
| First paint, library of 30 components, page using 5 | One stylesheet: 224 ms, 2 requests. One link per component: 236 ms, 7 requests. An index of `@import`s: 348 ms, 32 requests. |
| Tokens an agent writes | Three tabs: 233 with every ARIA attribute, 103 when the element fills in the wiring. Stylesheet links for four components: 93 one by one, 19 for one stylesheet. |
| Page with an import map loading a component that imports `mantis-js` by name | Works on the three engines. As a smoke test: 0.4 s in Chromium, 2.2 s on the three. |
| Core installed by full commit id inside the dev image, which has no `git` | Works in 0.7 s and brings 6 files. By branch, tag or short id: fails. |
| Project that pins a different core commit | Core as a peer: `ERESOLVE`, nothing installed. Core as a dependency: installs two cores. |
| Stylesheet contract prototype | Passes on the three engines and catches each of 5 seeded faults. |
| A page rule outside any layer against a rule of the library | The page wins on the three engines, whatever loads first. |
| Scheme, reduced motion and forced colours emulated from a test | Works on the three engines. |
| axe-core on the tabs example, and on markup with 4 seeded faults | No violation; the 4 faults found: button name, image text, input label, contrast. |
| Legacy, before its removal | 1049 files, of which 944 SVG icons; 33 development dependencies; no tests. |
| npm registry | `mantis-ui` is a security holding package. `mantis-js` is the 2015 library at 0.20.1, owned by the maintainer. |

## Known limits

- A page that forgets to import a module gets an element that does nothing, with no error. The page check of
  Phase 5 reports it; until then nothing does.
- Light DOM has no style boundary: a component's selectors reach a component nested inside it. Selectors use
  child combinators to stay narrow. `@scope` closes this and is not Widely available before 2028-09.
- A styled native element has no script, so nothing checks a page's markup against its contract before Phase 5.
- axe-core finds part of the accessibility problems. Keyboard behaviour is covered by tests written per
  component; what a screen reader announces is not tested.
- Sizes count comments: what explains a module to an agent also travels to the browser.
- Both packages are `0.0.0` and private, pinned by commit. A release needs a version above the legacy ones
  (`mantis-js` 0.20.1, `mantis-ui` 0.34.3), and the name `mantis-ui` on npm needs npm's support to recover.
- Neither repository has a `LICENSE` file; the legacy `package.json` here said MIT.
- Right to left: logical properties make layout follow the direction; arrow keys do not swap yet.
