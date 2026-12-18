# m-card

A card: a class on the native `<article>` that frames one thing among others, such as a project, a plan or a
person. It has no script, so the stylesheet is all it needs.

```html
<article class="m-card">
	<h3>Atlas</h3>
	<p>Maps for the delivery team. Updated two days ago.</p>
	<button class="m-button" type="button">Open</button>
</article>
```

Write only this. What a card holds is the page's, in the page's order: the first thing starts at the top of the
card and the last ends at its bottom, whatever margins they bring.

```html
<article class="m-card">
	<h4>Storage</h4>
	<ul>
		<li>12 GB used</li>
		<li>38 GB free</li>
	</ul>
</article>
```

## API

- A card is as wide as the place it is in. A row or a grid of cards is the layout of the page.
- Tokens: `--m-card-radius`, up to `0.75rem`.
