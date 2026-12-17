# m-checkbox

A checkbox: a class on the native `<label>` around an `<input type="checkbox">`. It has no script, so the
stylesheet is all it needs.

```html
<label class="m-checkbox">
	<input type="checkbox" name="updates" />
	Send me product updates
</label>
```

Write only this: the input first, then its text. The label wraps the input, so neither needs an `id`, and a click
on the text checks the box. `checked` starts it checked, and `disabled` is the native attribute:

```html
<label class="m-checkbox">
	<input type="checkbox" name="terms" required />
	I accept the terms of service
</label>
<label class="m-checkbox">
	<input type="checkbox" name="backup" checked disabled />
	Keep a daily backup, which your plan includes
</label>
```

## API

- Several checkboxes under one label are a group: a `<fieldset>` that [`m-field`](../field/field.md) styles.
- `required` makes it mandatory. Validation is the platform's, and a box that fails gets a frame of 2px once the
  user has tried it.
- A script that sets `indeterminate` on the input gets a dash: a box that stands for a group only part of which
  is checked.
- State to style: `:checked`, `:indeterminate`, `:hover`, `:active`, `:focus-visible`, `:user-invalid` and
  `:disabled`, which turns the frame into dashes, dims the text and takes the fill from a checked box.
- Tokens: `--m-checkbox-accent`, `--m-checkbox-on-accent`, `--m-checkbox-motion`, `--m-checkbox-text`, the frame
  of a checked box, and `--m-checkbox-radius` (up to `0.375rem`: a box never rounds into a radio).

## Keys

- Space: checks or unchecks the box.
