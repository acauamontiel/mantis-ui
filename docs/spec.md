# Spec: decisions and rationale

Status: **proposed on 2026-12-12, waiting for the maintainer.** Nothing below is built, and no production code is
written before it is approved. Once the code exists, it, its tests and the reference pages say what the library
does, and this file shrinks to what they cannot say: why, the cost of each alternative, and the policies that no
tool enforces.

`mantis-ui` is the component library of `mantis-js`. The core gives signals, a component base class and bindings;
the library gives components built with them and adds nothing to the core's API. The core is its only runtime
dependency. Working names, as in the core.

## Principles

The six principles of the core hold here unchanged (`mantis-js`, `docs/spec.md`). A component library adds three:

7. The platform first. A component starts from the native element (`<button>`, `<dialog>`, `<details>`) and adds
   only what that element lacks. A component with no behaviour to add ships no JavaScript.
8. The markup is the API. A page writes the HTML that the reference page documents. An element whose contract is
   broken says in one line what it found and how to fix it.
9. A page pays for what it uses: one stylesheet and at most one module per component, and no index that loads all.

Out of scope for now: an icon set, a theme builder, SSR, a scaffold CLI, skills, MCP, publishing to npm.

## Decisions

All proposed. `U` numbers belong to this library, `D` numbers to the core.

| | Decision | Proposed | Cost of the alternative |
|---|---|---|---|
| U1 | Link to the core | `mantis-js` is a peer dependency pinned by full commit id; npm installs it here and in any project that installs the library. To update it: change the id, `npm install`, `check`, one commit. Until the core has versions, a project uses the core commit the library names. | A normal dependency: a project that pins another core commit gets two cores without a word, and a signal from one never notifies an effect from the other. As a peer, that install fails with `ERESOLVE`. A branch, tag or short id: npm then needs `git`, which the dev image lacks. The registry: `mantis-js` on npm is still the 2015 library. |
| U2 | Build | None. A page maps `mantis-js` and `mantis-ui/` with an import map and links the stylesheets it uses. | A bundle per component: one request fewer, for a build step and code that is no longer what the repository shows. |
| U3 | What a component is | A markup contract, a stylesheet, and a custom element only when the platform lacks the behaviour. Markup is never generated in JavaScript; repeated markup is a `<template>` in the page (core D3). | Elements that render their own markup: shorter pages, but HTML that the server, the page's CSS and the reader cannot see. |
| U4 | Loading | Importing `mantis-ui/tabs/tabs.js` defines `<m-tabs>` and exports its class, which the core's `ref()` takes as the type. No index module. | The page calls `define`: free tag names, but the stylesheet selects by tag, and every page repeats the registration. An index: one import that downloads every component. |
| U5 | Names | `m-` on everything the library owns: tags (`m-tabs`), classes (`m-button`), custom properties (`--m-accent`). | `mantis-`: unmistakable, and five characters more at every use. No prefix on classes: collisions with the page's CSS. |
| U6 | Options and state | Options are attributes with a closed list of values: plain on a custom element (`activation="manual"`), `data-*` on a native one (`data-variant="primary"`). State is styled through the attribute that carries it (`[aria-selected="true"]`, `:disabled`, `[open]`), so the look cannot drift from what assistive technology reads. | Modifier and state classes: familiar, but a second vocabulary to keep in step with ARIA, and combinations nobody defined. |
| U7 | CSS | Native CSS, one file per component, nested under the component's root selector, inside `@layer mantis.components`. Every file starts with `@layer mantis.base, mantis.components;`, so the order holds whatever loads first, and page CSS outside a layer always wins. | A preprocessor or CSS in JavaScript: variables and nesting the platform now has, for a build step. No layers: a page overrides with higher specificity or `!important`. |
| U8 | Tokens | Custom properties in `base.css`, semantic names only (`--m-surface`, `--m-text`, `--m-accent`), no raw palette. A component takes every colour, space, radius and duration from them. | Custom properties per component as the theming API: finer control, and a public surface that grows with every component. Added one at a time, when a page needs it (rule 4 of the core: stop and ask). |
| U9 | Light and dark | `color-scheme: light dark` on `:root` and `light-dark()` in the tokens. A page forces a scheme with `color-scheme` on any element. | A `.dark` class or `data-theme`: one more switch, which can disagree with the browser's. |
| U10 | Verifying the look | Tests assert what must hold: axe-core on every documented example in both schemes, the focus ring, the target size, reduced motion and the stylesheet contract. No screenshots. | Screenshot comparison: it catches unintended visual change, for binary baselines per engine, an update at every intended change, and identical fonts, which only the container gives. |
| U11 | Gallery | One page renders the `html` examples of every reference page: documentation, tests and demo share one source of markup. Served as plain files with its import map, it is also the smoke test of the path with no build. | A hand-written demo page per component, as `examples/tabs` in the core: no script of its own, and a second copy of every example to keep in step. |
| U12 | Tooling | The core's `check`, hook, container and CI, copied and adapted. | A shared tooling package: one place to fix, and a third repository to version. Here a fix to `check.js` is made twice. |
| U13 | Tabs | `m-tabs` starts as a copy of the core's `examples/tabs` and grows here. The example stays in the core. | Moving it: one implementation, but the core loses its only integration tests and the example its `AGENTS.md` points at. |
| U14 | Core changes | The library never patches or wraps the core. A missing capability stops the work and becomes a proposal in the core's spec. The first: ship `docs/api.md` in the core's package, so that agents here read the reference of the pinned version in `node_modules`. | Copying the reference here: two files that drift apart. |
| U15 | Icons | Not part of the library. A component that needs a glyph takes inline `<svg>` or text from the page's markup. The 944 legacy SVG files went with the legacy. | An icon set: a second product to curate, and bytes that no budget here could hold. |
| U16 | Fonts | The system font stack. No font files. | A typeface of its own: the legacy one is 25.7 kB for two weights in WOFF2, eleven times the core. The design phase may reopen this with a number. |

## Anatomy

```
src/base.css             tokens, page defaults, the focus ring
src/tabs/tabs.md         reference page: markup contract, options, API, keys; its examples run as tests
src/tabs/tabs.css        styles
src/tabs/tabs.js         the custom element, only when there is behaviour to add
src/tabs/tabs.test.js    keyboard and contract tests
docs/components.md       how to set a page up, then one line per component
index.html               the gallery
```

```html
<script type="importmap">
	{ "imports": { "mantis-js": "/node_modules/mantis-js/src/index.js", "mantis-ui/": "/node_modules/mantis-ui/src/" } }
</script>
<link rel="stylesheet" href="/node_modules/mantis-ui/src/base.css" />
<link rel="stylesheet" href="/node_modules/mantis-ui/src/tabs/tabs.css" />
<script type="module">
	import "mantis-ui/tabs/tabs.js";
</script>
```

| Kind | Root | Ships | First wave |
|---|---|---|---|
| Styled native element | A class on the element: `<button class="m-button">` | CSS | button |
| Behaviour over markup | A custom element around the markup: `<m-tabs>` | CSS and JS | tabs, dialog |
| Rendered from data | A custom element that clones a `<template>` from the page with `bindList` | CSS and JS | toasts |

One way for each thing:

- In: attributes for options, public methods for commands and data (`select(index)`).
- Out: public read-only signals (`selected`) and bubbling events named `<component>-<event>` (`tabs-change`).
- CSS selects a part by the role or element the contract already requires (`[role="tab"]`, `> header`).
  `data-ref` is the script's hook, never a selector.
- An element checks its markup in `connect()` and throws `[m-tabs] …` in one line. Every `throw` has a test.
- An interactive component implements its WAI-ARIA Authoring Practices pattern, tested with trusted keyboard input.

## Verification

`npm run check` keeps the core's steps, order and rules: lint (Biome, which also covers CSS and HTML), tests in
Chromium, size, context. `check:full` adds Firefox and WebKit, and CI runs it in the dev container.

Shared tests cover every component without being written again:

- Examples: each `html` block of a reference page is mounted, must upgrade with no error and pass axe-core, in the
  light and in the dark scheme.
- Stylesheet contract, read through the CSSOM. It rejects a rule outside `@layer mantis.components` or outside the
  component's root selector; a `var()` that neither `base.css` nor the file declares; `!important`, which inside
  a layer would beat the page; a physical direction (`margin-left`, `right`); a `transition` or `animation`
  outside `@media (prefers-reduced-motion: no-preference)`; and a viewport size query, because a component adapts
  to its container.
- Tab sequence: every stop in an example shows the focus ring and measures at least 24 by 24 CSS pixels.
- Smoke: the gallery, served as files, renders with no console error and no undefined element.

Each interactive component adds its own keyboard and contract tests. Prototyped so far (Measurements): the
stylesheet contract without the `!important` and viewport checks, axe-core, scheme emulation and the smoke test.
The Tab sequence test is not prototyped.

| Budget, enforced by `check` | Limit | Measured today |
|---|---|---|
| Component module, core excluded, minified, gzip -9 | 1200 bytes each | tabs: 808 |
| Component stylesheet, minified, gzip -9 | 800 bytes each | prototype button: 367; tabs demo: 320 |
| `base.css`, minified, gzip -9 | 1500 bytes | prototype with 11 tokens: 324 |
| Reference page | 60 lines each | none yet |
| `docs/components.md`, `AGENTS.md` | 60 lines each, 120 columns | none yet |
| The whole `check` | 10 seconds | core: 2.0 to 2.4 s |

## Policies

### Browsers

The core's policy applies as written: Baseline Widely available with no fallback, and for anything newer, feature
detection, a fallback of at most 20 lines, no polyfill, tests for both paths and a row below.

CSS adds a case the core does not have: a declaration that an older browser skips. Proposed rule: it may use a
Baseline Newly available feature when the component is complete without it (same content, same function, same
layout), and it gets a row below. No test can take the other path, so the row is the review.

| Feature | Status on 2026-12-12 | Use |
|---|---|---|
| Nesting, `:has()`, `light-dark()`, `color-mix()`, `oklch()`, cascade layers, container size queries, logical properties, `:focus-visible`, `:user-invalid`, subgrid, `<dialog>`, `inert`, import maps | Widely available; `light-dark()` since 2026-11-13 is the newest | Used. |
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
  `docs/components.md`, and prove them with `m-tabs`: the core's example with its 12 keyboard tests, a reference
  page and structural CSS only.
- Phase 3, visual language. A design step proposes colour, type, space, shape and motion on the gallery. The result
  is `base.css`, `m-button` and the styled `m-tabs`.
- Phase 4, the rest of the first wave. `m-dialog` adds to `<dialog>` what it lacks on the Baseline floor: opening
  from a trigger, light dismiss, page scroll lock and an enter and exit transition. `m-toasts` is the first
  component rendered from data: its data cannot exist as server HTML, its shape is the component's own, and it
  exercises what the core has only unit-tested, `bindList` with effects per item that clean up after themselves.
- Later waves, each approved on its own: forms (field, checkbox, radio, switch, select), navigation (breadcrumb,
  navbar, pagination), content (table, card, alert, prose). Overlays after popover is Widely available.

## Measurements

On 2026-12-12, in scratch projects outside both repositories. Chromium 158, Firefox 155, WebKit 26.6.

| What | Result |
|---|---|
| Page with an import map loading a component that imports `mantis-js` by name | Works on the three engines. As a smoke test: 0.4 s in Chromium, 2.2 s on the three. |
| Core installed by full commit id inside the dev image, which has no `git` | Works in 0.7 s and brings 6 files. By branch, tag or short id: fails. |
| Project that pins a different core commit | Core as a peer: `ERESOLVE`, nothing installed. Core as a dependency: installs two cores. |
| Stylesheet contract prototype | Passes on the three engines and catches each of 5 seeded faults. |
| Layer order with the component stylesheet loaded before the base | Holds on the three engines; an unlayered page rule wins. |
| Scheme, reduced motion and forced colours emulated from a test | Works on the three engines. |
| axe-core on the tabs example, and on markup with 4 seeded faults | No violation; the 4 faults found: button name, image text, input label, contrast. |
| Legacy, before its removal | 1049 files, of which 944 SVG icons; 33 development dependencies; no tests. |
| npm registry | `mantis-ui` is a security holding package. `mantis-js` is the 2015 library at 0.20.1, owned by the maintainer. |

## Known limits

- Light DOM has no style boundary: a component's selectors reach a component nested inside it. Selectors name a
  role or an element to stay narrow. `@scope` closes this and is not Widely available before 2028-09.
- A styled native element has no script, so nothing checks a page's markup against its contract. Only the
  library's own examples are verified.
- axe-core finds part of the accessibility problems. Keyboard behaviour is covered by tests written per
  component; what a screen reader announces is not tested.
- Both packages are `0.0.0` and private, pinned by commit. A release needs a version above the legacy ones
  (`mantis-js` 0.20.1, `mantis-ui` 0.34.3), and the name `mantis-ui` on npm needs npm's support to recover.
- Neither repository has a `LICENSE` file; the legacy `package.json` here said MIT.
- Right to left: logical properties make layout follow the direction; arrow keys do not swap yet.
