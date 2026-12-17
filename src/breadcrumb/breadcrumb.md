# m-breadcrumb

A breadcrumb: a class on the native `<nav>` around an ordered list of links, from the home page to the page that is
open. It has no script, so the stylesheet is all it needs.

```html
<nav class="m-breadcrumb" aria-label="Breadcrumb">
	<ol>
		<li><a href="/">Home</a></li>
		<li><a href="/components">Components</a></li>
		<li><a href="/components/tabs" aria-current="page">Tabs</a></li>
	</ol>
</nav>
```

Write only this: one item for each level, in order, each with its link. `aria-label` names the landmark in the
language of the page, and `aria-current="page"` marks the link of the page that is open, the last one. The
stylesheet draws the line between two items, so write no separator: a character would be read aloud.

## API

- A trail too long for its line wraps, and no name is cut.
- State to style: `[aria-current="page"]`, drawn as text with no underline, and `:hover`, `:active` and
  `:focus-visible` on the other links.
- Tokens: `--m-breadcrumb-motion`.
