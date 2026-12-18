# m-alert

An alert: a class on a `<div>` around a message that the reader should not miss, in the place of the page it is
about. It has no script, so the stylesheet is all it needs.

```html
<div class="m-alert">
	<p><strong>Your trial ends in three days.</strong></p>
	<p>Choose a plan to keep your projects.</p>
</div>
```

Write only this: the message, in the words that say how serious it is. There is one look and no colour for an
error or a success. A message already in the page when it loads needs no role. One that a script adds while the
page is open takes `role="status"`, or `role="alert"` when it cannot wait, so that a screen reader reads it:

```html
<div class="m-alert" role="status">The export is ready. <a href="/exports/42">Download it</a>.</div>
```

## API

- An alert is as wide as the place it is in. What it holds starts at its top and ends at its bottom, whatever
  margins it brings, and a link in it takes the colour of the text.
- For a message that leaves by itself, use [`m-toasts`](../toasts/toasts.md).
- Tokens: `--m-alert-accent`, the strip under the top line, and `--m-alert-radius`, up to `0.75rem`.
