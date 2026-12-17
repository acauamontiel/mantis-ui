# m-dialog

A modal dialog: the native `<dialog>`, opened from a trigger, closed by a click outside it, with the page held
still behind it. Import `mantis-ui/dialog/dialog.js` to define the element.

```html
<m-dialog>
	<button class="m-button" data-ref="trigger">Archive project</button>
	<dialog data-ref="dialog">
		<form data-ref="body" method="dialog">
			<h2 data-ref="title">Archive the project?</h2>
			<p>It leaves the list. You can bring it back from the archive.</p>
			<div data-ref="actions">
				<button class="m-button">Cancel</button>
				<button class="m-button" data-variant="primary" value="archive">Archive</button>
			</div>
		</form>
	</dialog>
</m-dialog>
```

Write only this. The element adds `aria-labelledby` to the dialog, and `type="button"` to the trigger and to each
button with no `value`, which then only closes. The rest is the platform's: a button of `<form method="dialog">`
closes the dialog, focus goes in and comes back to the trigger.

## Parts

| `data-ref` | Element | The page writes |
|---|---|---|
| `trigger` | `<button>`, child of `m-dialog` | its text. Leave it out when only a script opens the dialog |
| `dialog` | `<dialog>`, child of `m-dialog` | nothing else, and no `open` |
| `body` | any, the only child of `dialog` | the content; `<form method="dialog">` when its buttons close the dialog |
| `title` | any, child of `body` | the heading that names the dialog |
| `actions` | any, child of `body` | the buttons, the main one last |

## API

- To open from a script, call `showModal()` on the `<dialog>`: the element has no method of its own.
- `close`, the native event of the `<dialog>`, says that it closed. The dialog's `returnValue` is then the `value`
  of the button that closed it, and empty when the button has none, after Escape and after a click outside.
- A form with fields works as anywhere. Enter in a field presses the first button with a `value`, the platform
  checks the fields, and `submit` reaches the page before the dialog closes: `new FormData(event.target)` holds
  the values. A button with no `value` closes without checking them.
- While a dialog is open the page does not scroll, and nothing outside the dialog can be reached.
- State to style: `[open]` on the `<dialog>`.
- Tokens: `--m-dialog-surface`, `--m-dialog-text`, `--m-dialog-motion`, `--m-dialog-radius` (up to `0.75rem`).

## Keys

- Escape: closes the dialog.
- Tab, Shift+Tab: move through what the dialog holds, never through the page behind it.
