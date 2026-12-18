# m-table

A table of data: a class on the native `<table>`. It has no script, so the stylesheet is all it needs.

```html
<table class="m-table">
	<caption>Invoices of 2026</caption>
	<thead>
		<tr>
			<th scope="col">Number</th>
			<th scope="col">Client</th>
			<th scope="col">Total</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td>2026-0041</td>
			<td>Northwind</td>
			<td>1,200.00</td>
		</tr>
		<tr>
			<td>2026-0042</td>
			<td>Contoso</td>
			<td>980.50</td>
		</tr>
	</tbody>
</table>
```

Write only this: the head in a `<thead>`, the rows in a `<tbody>`, and `scope` on each `<th>`, which tells a screen
reader what a header is the header of. The `<caption>` names the table: leave it out only when a heading right
before the table already does. A row may start with its own header, and totals go in a `<tfoot>`:

```html
<table class="m-table">
	<thead>
		<tr><th scope="col">Plan</th><th scope="col">Seats</th></tr>
	</thead>
	<tbody>
		<tr><th scope="row">Team</th><td>12</td></tr>
		<tr><th scope="row">Guests</th><td>3</td></tr>
	</tbody>
	<tfoot>
		<tr><th scope="row">Total</th><td>15</td></tr>
	</tfoot>
</table>
```

## API

- A table is as wide as the place it is in, and a text too long for its cell wraps. One with more columns than
  fit needs a box of the page that scrolls around it.
- Text starts at the start edge of its cell, and digits are all as wide as one another. Which column is set to
  the end edge is the page's style.
