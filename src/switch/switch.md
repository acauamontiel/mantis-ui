# m-switch

A switch: a setting that is on or off and takes effect at once. It is a class on the native `<label>` around an
`<input type="checkbox" role="switch">`. It has no script, so the stylesheet is all it needs.

```html
<label class="m-switch">
	<input type="checkbox" role="switch" name="notifications" />
	Email notifications
</label>
```

Write only this: the input first, then its text. `role="switch"` makes it a switch: it is announced as on or off,
and without it the input stays the platform's checkbox. `checked` starts it on, and `disabled` is the native
attribute:

```html
<label class="m-switch">
	<input type="checkbox" role="switch" name="sync" checked />
	Sync over mobile data
</label>
<label class="m-switch">
	<input type="checkbox" role="switch" name="beta" disabled />
	Beta features, which your plan does not include
</label>
```

## API

- It is for a setting that applies as soon as it changes: the page acts on the `change` event of the input. In a
  form that a button sends, use an [`m-checkbox`](../checkbox/checkbox.md).
- State to style: `:checked`, `:hover`, `:active`, `:focus-visible`, `:user-invalid` and `:disabled`, which turns
  the frame into dashes, dims the text and takes the fill from a switch that is on.
- Tokens: `--m-switch-accent`, `--m-switch-on-accent`, `--m-switch-motion`, `--m-switch-text`, the frame of a
  switch that is on, and `--m-switch-radius`, which the thumb follows.

## Keys

- Space: turns the switch on or off.
