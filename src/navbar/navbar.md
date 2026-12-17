# m-navbar

A navigation bar: a class on the native `<nav>` around the link of the site and the list of its sections. It has
no script, so the stylesheet is all it needs.

```html
<nav class="m-navbar" aria-label="Main">
	<a href="/">Mantis</a>
	<ul>
		<li><a href="/docs" aria-current="page">Docs</a></li>
		<li><a href="/components">Components</a></li>
		<li><a href="/blog">Blog</a></li>
	</ul>
</nav>
```

Write only this: the link of the site first, then the list. `aria-label` names the landmark in the language of the
page, and `aria-current="page"` marks the link of the page that is open. What comes after the list stays at the end
of the bar:

```html
<nav class="m-navbar" aria-label="Account">
	<a href="/">Mantis</a>
	<ul>
		<li><a href="/projects">Projects</a></li>
		<li><a href="/team">Team</a></li>
	</ul>
	<button class="m-button" type="button">Sign out</button>
</nav>
```

## API

- A list too long for the bar scrolls inside it, with a thin scrollbar: the link of the site and what comes after
  the list stay in place. Nothing folds into a menu.
- The bar draws a line under itself. Where it sits, and whether it sticks, is the layout of the page.
- State to style: `[aria-current="page"]`, framed and filled with the accent, and `:hover`, `:active` and
  `:focus-visible` on the other links of the list.
- Tokens: `--m-navbar-accent`, `--m-navbar-on-accent`, `--m-navbar-motion`, `--m-navbar-radius` and
  `--m-navbar-text`, the frame of the page that is open.
