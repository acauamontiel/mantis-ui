# m-prose

Prose: a class on a `<div>` around running text that people wrote, such as rendered Markdown. It has no script, so
the stylesheet is all it needs.

```html
<div class="m-prose">
	<h2>Getting started</h2>
	<p>Install the package, then <a href="/docs/setup">set up the page</a>. It takes <strong>two files</strong>.</p>
	<ul>
		<li>The stylesheet, for every component.</li>
		<li>One module for each component with behaviour.</li>
	</ul>
</div>
```

Write only this: headings from `<h1>` to `<h4>`, paragraphs, lists, links, `<blockquote>`, `<pre>`, `<code>`,
`<hr>` and `<img>`, with no class on any of them. Prose gives them a measure, a rhythm and the lines of the library:

```html
<div class="m-prose">
	<h3>Install</h3>
	<blockquote>Every line an agent reads costs tokens.</blockquote>
	<pre><code>npm install mantis-ui</code></pre>
	<hr />
</div>
```

## API

- A line holds 70 characters at most, and prose is never wider than the place it is in. Code and images stay
  inside it: a line of code too long wraps.
- Prose spaces what it holds directly. A paragraph inside a list item or a quote keeps the browser's margins.
- A table in prose takes [`m-table`](../table/table.md), and a component inside prose keeps its own look.
- Tokens: `--m-prose-radius`, the corners of a `<pre>`, up to `0.75rem`.
