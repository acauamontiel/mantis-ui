# m-tabs

Tabs that show one panel at a time: the WAI-ARIA Authoring Practices tabs pattern. Import
`mantis-ui/tabs/tabs.js` to define the element.

```html
<m-tabs>
	<div data-ref="list" aria-label="Project">
		<button data-ref="tab">Overview</button>
		<button data-ref="tab">Activity</button>
		<button data-ref="tab">Settings</button>
	</div>
	<div data-ref="panel"><p>What the project is about.</p></div>
	<div data-ref="panel" hidden><p>What happened recently.</p></div>
	<div data-ref="panel" hidden><p>How the project is configured.</p></div>
</m-tabs>
```

Write only this. The element adds the roles, the ids, `aria-controls`, `aria-labelledby`, `aria-selected`,
`tabindex` and `type="button"`, and keeps an `id` that a tab or a panel already has.

## Parts

| `data-ref` | Element | The page writes |
|---|---|---|
| `list` | any, child of `m-tabs` | `aria-label` or `aria-labelledby`: what the tabs are about |
| `tab` | `<button>`, child of `list` | its text; one tab for each panel, in the same order |
| `panel` | any, child of `m-tabs` | its content, and `hidden` on every panel but the one that starts selected |

## Options

| Attribute | Values | Effect |
|---|---|---|
| `activation` | `manual` | Arrow keys only move focus; Enter or Space selects. Absent: arrow keys select too. |

```html
<m-tabs activation="manual">
	<div data-ref="list" aria-label="Account">
		<button data-ref="tab">Profile</button>
		<button data-ref="tab">Billing</button>
	</div>
	<div data-ref="panel"><p>Name and contact details.</p></div>
	<div data-ref="panel" hidden><p>Invoices and payment method.</p></div>
</m-tabs>
```

## API

- `select(index)` selects the tab at that position, counting from 0.
- `selected` is a read-only signal with the position of the selected tab: `tabs.selected.get()`.
- `tabs-change` is dispatched when the selection changes. It bubbles, and `event.detail.index` is the new position.
- State to style: `[aria-selected="true"]` on the selected tab, `[hidden]` on the other panels.
- Tokens: `--m-tabs-accent`, `--m-tabs-motion`, `--m-tabs-radius` (up to `0.75rem`). Tabs that do not fit scroll.

## Keys

- Right arrow, Left arrow: focus the next or the previous tab, wrapping at the ends.
- Home, End: focus the first or the last tab.
- Tab: leaves the tab list for the selected panel.
