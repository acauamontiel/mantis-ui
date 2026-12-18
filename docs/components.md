# Components

`mantis-ui` is the component library of `mantis-js`. A page uses it with no build: it maps the two packages,
preloads the core, links the stylesheet and imports one module for each component with behaviour that it uses.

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

Put the four in `<head>`, in this order, with the paths where your server exposes the two packages. Firefox ignores
an import map that comes after a preload. The preload makes the core download together with the modules instead
of after them, and a module script with no `async` runs when the markup it works on is already parsed.

## Conventions

Every component follows them, so a reference page only says what is its own.

- Write the markup of the reference page and nothing else. The element adds roles, ids, ARIA references and
  `tabindex` itself.
- A component with behaviour is a custom element, `<m-tabs>`, and the page imports its module. One without is a
  class on a native element and needs only the stylesheet.
- Parts are named with `data-ref`, in the place the reference page shows.
- Options are attributes with a closed list of values: plain on a custom element, `data-*` on a native one.
- State lives in ARIA and native attributes, and CSS selects it there: `[aria-selected="true"]`, `[hidden]`.
- An element that finds its markup or an option wrong throws `[m-tabs] …`: what it found and how to fix it.
- In: attributes and public methods. Out: read-only signals and bubbling events named `<component>-<event>`.
- A module exports its element's class, the type that the core's `ref()` takes:
  `import { MTabs } from "mantis-ui/tabs/tabs.js"`.
- To restyle, set a token on `:root` or on any element, or write CSS outside a layer: it wins over the library's.
  Light and dark follow `color-scheme`; set it on an element to force one.

## Tokens

| Token | Default | What takes it |
|---|---|---|
| `--m-surface` | near white; deep green in the dark scheme | the page's background |
| `--m-text` | deep green; near white in the dark scheme | text, lines, frames and the focus ring |
| `--m-accent` | lime, in both schemes | the primary action and the selected item |
| `--m-on-accent` | deep green, in both schemes | text on the accent |
| `--m-radius` | `0px` | corners |
| `--m-motion` | `200ms` | the time a state takes to settle |
| `--m-space-1`, `--m-space-2`, `--m-space-3`, `--m-space-4`, `--m-space-5` | 0.25, 0.5, 0.75, 1, 1.5rem | spacing |

On a region that sets `--m-surface` or `--m-text`, also write `background: var(--m-surface); color: var(--m-text)`.
A component reads a role through its own name first: `--m-tabs-radius` rounds the tabs alone. Its reference page
names the ones it reads. Spaces are a scale and have no such name.

## List

- [`m-alert`](../src/alert/alert.md): a message in the page that the reader should not miss.
- [`m-breadcrumb`](../src/breadcrumb/breadcrumb.md): the way from the home page to the page that is open.
- [`m-button`](../src/button/button.md): a button, framed or filled with the accent.
- [`m-card`](../src/card/card.md): a frame around one thing among others.
- [`m-checkbox`](../src/checkbox/checkbox.md): a box to check, with its text.
- [`m-dialog`](../src/dialog/dialog.md): a modal dialog opened from a trigger.
- [`m-field`](../src/field/field.md): a label and a hint for a text control or for a group of choices.
- [`m-navbar`](../src/navbar/navbar.md): the bar with the link of the site and the list of its sections.
- [`m-pagination`](../src/pagination/pagination.md): links to the pages of one list.
- [`m-prose`](../src/prose/prose.md): running text that people wrote, such as rendered Markdown.
- [`m-radio`](../src/radio/radio.md): one choice of a group.
- [`m-select`](../src/select/select.md): one choice from a list that opens.
- [`m-switch`](../src/switch/switch.md): a setting that is on or off.
- [`m-table`](../src/table/table.md): a table of data.
- [`m-tabs`](../src/tabs/tabs.md): tabs that show one panel at a time.
- [`m-toasts`](../src/toasts/toasts.md): short messages that leave by themselves.

## Check

`mantis-ui/check.js` is to a page's markup what a type checker is to code: it lists the stylesheet or a module the
page did not load, a tag, class, part, option or value the library does not have, and a class on the wrong element
or without what it holds, each with its fix. A name that starts with `m-` is the library's. Run it in the page's test:

```js
import { check } from "mantis-ui/check.js";
const found = await check(document); // [] when nothing is wrong
```

A test that drives the page from outside runs it in the page. With Playwright:
`await page.evaluate(async () => (await import("mantis-ui/check.js")).check(document))`. The check reads the
reference pages from where the library is served, so serve the package's `docs/` and `src/` as they are.
