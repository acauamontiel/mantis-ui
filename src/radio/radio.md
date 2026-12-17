# m-radio

One choice of a group: a class on the native `<label>` around an `<input type="radio">`. It has no script, so the
stylesheet is all it needs.

```html
<fieldset class="m-field">
	<legend>Plan</legend>
	<label class="m-radio">
		<input type="radio" name="plan" value="free" checked />
		Free
	</label>
	<label class="m-radio">
		<input type="radio" name="plan" value="team" />
		Team
	</label>
</fieldset>
```

Write only this. The radios of a group share a `name`, and the group needs a label of its own: the `<legend>` of a
`<fieldset>`, which [`m-field`](../field/field.md) styles. In each label the input comes first, then its text, so
neither needs an `id`. `required` on one radio makes the group mandatory, and `disabled` is the native attribute:

```html
<fieldset class="m-field">
	<legend>Billing <small>You can change it at any time.</small></legend>
	<label class="m-radio"><input type="radio" name="billing" value="month" required /> Every month</label>
	<label class="m-radio"><input type="radio" name="billing" value="year" /> Every year</label>
	<label class="m-radio"><input type="radio" name="billing" value="invoice" disabled /> By invoice</label>
</fieldset>
```

## API

- It is for one choice out of a few that all show. For a long list, use an [`m-select`](../select/select.md).
- Validation is the platform's: the radios of a group that fails get a frame of 2px once the user has tried it.
- State to style: `:checked`, `:hover`, `:active`, `:focus-visible`, `:user-invalid` and `:disabled`, which turns
  the frame into dashes, dims the text and takes the fill from a checked radio.
- Tokens: `--m-radio-accent`, `--m-radio-on-accent`, `--m-radio-motion` and `--m-radio-text`, the frame of the
  checked radio. A radio is always round: no radius reaches it.

## Keys

- Arrow keys: move the choice to the next or the previous radio of the group.
- Tab: enters and leaves the group, which is one stop.
