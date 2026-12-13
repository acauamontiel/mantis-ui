import { expect, test } from "vitest";
import { listed, reference } from "./reference.js";

const page = [
	"# m-sample",
	"",
	"A sample. Import `mantis-ui/sample/sample.js` to define the element.",
	"",
	"```html",
	"<m-sample>",
	'\t<button data-ref="trigger" type="button">Open</button>',
	"</m-sample>",
	"```",
	"",
	"## Parts",
	"",
	"| `data-ref` | Element | The page writes |",
	"|---|---|---|",
	"| `trigger` | `<button>` | its text |",
	"| `body` | any | its content, and `hidden` |",
	"",
	"## Options",
	"",
	"| Attribute | Values | Effect |",
	"|---|---|---|",
	"| `size` | `small`, `large` | The size of the trigger. |",
	"| `open` | | Present while the body shows. |",
	"",
	"## API",
	"",
	"- `toggle()` opens or closes it.",
	"- Tokens of its own: `--m-sample-accent`, `--m-sample-radius`. They fall back to `--m-accent` and `--m-radius`.",
	"",
	"```html",
	'<m-sample size="small"></m-sample>',
	"```",
	"",
].join("\n");

test("a reference page gives the component's name, module and root", () => {
	expect(reference(page)).toMatchObject({
		name: "m-sample",
		module: "mantis-ui/sample/sample.js",
		root: "m-sample",
	});
});

test("a component that names no module is a class on a native element", () => {
	const styled = '# m-badge\n\nA label. It has no script.\n\n```html\n<span class="m-badge">New</span>\n```\n';

	expect(reference(styled)).toEqual({
		name: "m-badge",
		module: null,
		root: ".m-badge",
		examples: ['<span class="m-badge">New</span>\n'],
		parts: [],
		tokens: [],
		options: {},
	});
});

test("the html examples come out in order and as written", () => {
	expect(reference(page).examples).toEqual([
		'<m-sample>\n\t<button data-ref="trigger" type="button">Open</button>\n</m-sample>\n',
		'<m-sample size="small"></m-sample>\n',
	]);
});

test("the Parts and Options tables are read by their first columns", () => {
	const { parts, options } = reference(page);

	expect(parts).toEqual(["trigger", "body"]);
	expect(options).toEqual({ size: ["small", "large"], open: [] });
});

test("the tokens of its own are the ones the page names with the component in them", () => {
	expect(reference(page).tokens).toEqual(["--m-sample-accent", "--m-sample-radius"]);
});

test("the index lists reference pages as paths from the repository root", () => {
	const index = [
		"# Components",
		"",
		"- [`m-sample`](../src/sample/sample.md): a sample.",
		"- [`m-badge`](../src/badge/badge.md): a label.",
		"See [the spec](spec.md).",
	].join("\n");

	expect(listed(index)).toEqual(["src/sample/sample.md", "src/badge/badge.md"]);
});
