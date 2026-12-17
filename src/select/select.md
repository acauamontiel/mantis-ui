# m-select

A select: a class on the native `<select>`, which keeps the platform's list of options. It has no script, so the
stylesheet is all it needs.

```html
<label class="m-field">
	Country
	<select class="m-select" name="country" autocomplete="country">
		<option value="">Choose one</option>
		<option value="br">Brazil</option>
		<option value="pt">Portugal</option>
	</select>
</label>
```

Write only this. In a field the select takes its label and fills it. Alone it is as wide as its longest option,
and `aria-label` names it:

```html
<select class="m-select" aria-label="Sort by">
	<option>Newest first</option>
	<option>Oldest first</option>
</select>
<select class="m-select" aria-label="Plan" disabled>
	<option>Team</option>
</select>
```

It is for one choice from a list that opens. For several choices, use checkboxes.

## API

- `required`, with a first option whose `value` is empty, makes the choice mandatory. Validation is the platform's,
  and a select that fails gets a frame of 2px once the user has tried it.
- State to style: `:hover`, `:active`, `:focus-visible`, `:user-invalid` and `:disabled`, which turns the frame
  into dashes and dims the select.
- Tokens: `--m-select-radius`, `--m-select-motion`.
- Where the system forces its colours, the select is the platform's own, with its arrow.

## Keys

- The platform's: Space, Enter or an arrow opens the list or changes the choice, and typing goes to an option.
