# m-pagination

Pagination: a class on the native `<nav>` around an ordered list of links to the pages of one list. It has no
script, so the stylesheet is all it needs.

```html
<nav class="m-pagination" aria-label="Pagination">
	<ol>
		<li><a href="?page=1">Previous</a></li>
		<li><a href="?page=1">1</a></li>
		<li><a href="?page=2" aria-current="page">2</a></li>
		<li><a href="?page=3">3</a></li>
		<li><a href="?page=3">Next</a></li>
	</ol>
</nav>
```

Write only this: the links that your server or your page computes, in order. `aria-label` names the landmark in the
language of the page, and `aria-current="page"` marks the link of the page that is open. Where there is no previous
or no next page, leave that item out. An item with no link is a gap in the numbers:

```html
<nav class="m-pagination" aria-label="Pages of results">
	<ol>
		<li><a href="?page=1" aria-current="page">1</a></li>
		<li><a href="?page=2">2</a></li>
		<li>…</li>
		<li><a href="?page=12">12</a></li>
		<li><a href="?page=2">Next</a></li>
	</ol>
</nav>
```

## API

- A row too long for its line wraps. Which numbers to show is the page's choice.
- State to style: `[aria-current="page"]`, framed and filled with the accent, and `:hover`, `:active` and
  `:focus-visible` on the other links.
- Tokens: `--m-pagination-accent`, `--m-pagination-on-accent`, `--m-pagination-motion`, `--m-pagination-radius`
  and `--m-pagination-text`, the frame of the page that is open.
