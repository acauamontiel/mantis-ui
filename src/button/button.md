# m-button

A button: a class on the native element. It has no script, so the stylesheet is all it needs.

```html
<button class="m-button" type="button">Save</button>
```

Write only this, with a text that names the action. `type="button"` keeps it from submitting a form: leave it out
on the button that submits. `disabled` is the native attribute.

## Options

| Attribute | Values | Effect |
|---|---|---|
| `data-variant` | `primary` | Filled with the accent: the main action of a view. Absent: a frame in the text colour. |

```html
<button class="m-button" data-variant="primary" type="button">Publish</button>
<button class="m-button" type="button" disabled>Archive</button>
```

## API

- State to style: `:hover`, `:active`, `:focus-visible` and `:disabled`, which also turns the frame into dashes.
- Tokens: `--m-button-radius`, `--m-button-accent`, `--m-button-on-accent`, `--m-button-motion` and
  `--m-button-text`, the frame of the primary.

A region that sets the page's tokens themes what is inside it. It paints itself with two of them, and names the
scheme its fixed colours belong to:

```html
<div
	style="color-scheme: light; --m-surface: oklch(0.92 0.1 95); --m-text: oklch(0.27 0.05 280);
		--m-accent: oklch(0.45 0.19 280); --m-on-accent: white; --m-radius: 0.5rem; padding: 1rem;
		background: var(--m-surface); color: var(--m-text)"
>
	<button class="m-button" data-variant="primary" type="button">Upgrade</button>
	<button class="m-button" type="button">Dismiss</button>
</div>
```
