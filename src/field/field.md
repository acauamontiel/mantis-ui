# m-field

A field: a label and a hint for a control. It is a class on the native `<label>` around a text control, or on the
`<fieldset>` around a group of choices. It has no script, so the stylesheet is all it needs.

```html
<label class="m-field">
	Email
	<input type="email" name="email" autocomplete="email" />
</label>
```

Write only this. The label wraps its control, so neither needs an `id`. The control is an `<input>` of a type that
takes text, a `<textarea>` or an [`m-select`](../select/select.md). A field is as wide as the place it is in, and
the space between two fields is the page's.

A hint is a `<small>` between the label's text and the control. It is inside the label, so it is read with it:

```html
<label class="m-field">
	Password
	<small>At least 12 characters.</small>
	<input type="password" name="password" autocomplete="new-password" minlength="12" required />
</label>
```

```html
<label class="m-field">
	Notes
	<textarea name="notes" rows="3" placeholder="What the team should know"></textarea>
</label>
<label class="m-field">
	Invoice number
	<input name="invoice" value="2026-0042" disabled />
</label>
```

A group of choices is a `<fieldset>` with the same class. Its `<legend>` is the label, a hint is a `<small>` inside
the legend, and each choice is an [`m-checkbox`](../checkbox/checkbox.md), an [`m-radio`](../radio/radio.md) or an
[`m-switch`](../switch/switch.md):

```html
<fieldset class="m-field">
	<legend>Notify me about <small>One email a day at most.</small></legend>
	<label class="m-checkbox"><input type="checkbox" name="notify" value="comments" checked /> Comments</label>
	<label class="m-checkbox"><input type="checkbox" name="notify" value="mentions" /> Mentions</label>
</fieldset>
```

## API

- Validation is the platform's: `required`, `type`, `minlength`, `pattern`. The browser names the problem when the
  form is submitted. A control that fails gets a frame of 2px once the user has tried it.
- State to style: `:focus-visible`, `:user-invalid`, `::placeholder` and `:disabled`, which turns the frame into
  dashes and dims the control. The label stays in ink: it still says what the value is. A `<fieldset disabled>`
  disables every choice of its group.
- Tokens: `--m-field-radius`. A `<textarea>` takes it up to `0.75rem`.
