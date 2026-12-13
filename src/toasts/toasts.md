# m-toasts

Short messages that show over the page and leave by themselves, such as "Project saved". Import
`mantis-ui/toasts/toasts.js` to define the element.

```html
<m-toasts>
	<template data-ref="template">
		<div data-ref="toast">
			<p data-ref="text"></p>
			<button class="m-button" data-ref="close">Dismiss</button>
		</div>
	</template>
</m-toasts>
```

Write only this, once in a page. The element adds `role="log"`, so that a screen reader says each toast as it
comes, and renders one copy of the template for each toast, with `type="button"` on its `close`.

```js
document.querySelector("m-toasts").add("Project saved");
```

## Parts

| `data-ref` | Element | The page writes |
|---|---|---|
| `template` | `<template>`, child of `m-toasts` | one element, the toast |
| `toast` | any, the only child of `template` | the two parts below |
| `text` | any, child of `toast` | nothing: it takes the text of the toast |
| `close` | `<button>`, child of `toast` | its text, or an `<svg>` and an `aria-label` |

## API

- `add(text)` shows a toast with that text, under the ones already there. A text that is empty throws.
- A toast leaves 6 seconds after it came, or when its `close` is pressed. While the pointer or the focus is on
  the list no toast leaves: each one waits 6 seconds more.
- A toast is for what the page can afford to lose: it carries no action, and nothing tells the page that it left.
- The list sits at the end corner of the window, over the page and under an open dialog.
- Tokens: `--m-toasts-surface`, `--m-toasts-text`, `--m-toasts-radius` (up to `0.75rem`).
