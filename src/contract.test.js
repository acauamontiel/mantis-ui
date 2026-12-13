import { expect, test } from "vitest";
import stylesheet from "./mantis-ui.css?raw";
import { reference } from "./reference.js";

// The reference page is the contract (docs/spec.md, U11). These tests fail when a page, its element and its block
// in the stylesheet disagree about a name, a part or an option. The last ones seed each fault and expect its line.

const pages = import.meta.glob("./*/*.md", { query: "?raw", import: "default", eager: true });
const modules = import.meta.glob(["./*/*.js", "!./*/*.test.js"]);

// Attributes a custom element's tag may carry in an example without being an option.
const GLOBAL = /^(id|class|hidden|lang|dir|data-ref|aria-.+)$/;
const INVALID = "not-in-the-list";

function* selectors(rule) {
	if (rule.selectorText) yield rule.selectorText;
	for (const inner of rule.cssRules ?? []) yield* selectors(inner);
}

// The block of a component in the stylesheet, or undefined.
function blockOf(css, root) {
	const sheet = new CSSStyleSheet();
	sheet.replaceSync(css);
	const layer = [...sheet.cssRules].find((rule) => rule.name === "mantis.components");
	return [...(layer?.cssRules ?? [])].find((rule) => rule.selectorText === root);
}

// Every attribute selector in a block, as { name, value }.
const selected = (block) =>
	[...(block ? selectors(block) : [])].flatMap((selector) =>
		[...selector.matchAll(/\[([\w-]+)(?:[~|^$*]?="?([^"\]]*)"?)?\]/g)].map(([, name, value]) => ({ name, value })),
	);

// The tokens of its own that a block reads, such as --m-tabs-radius, without the properties it declares itself.
function scoped(block, name) {
	const text = block?.cssText ?? "";
	const names = (pattern) => [...text.matchAll(pattern)].map((match) => match[1]);
	const declared = names(new RegExp(`(--${name}-[\\w-]+)\\s*:`, "g"));
	return [...new Set(names(new RegExp(`var\\(\\s*(--${name}-[\\w-]+)`, "g")))].filter(
		(token) => !declared.includes(token),
	);
}

// The elements of a fragment that name a part, with those inside a <template>: markup that an element clones.
const named = (fragment) =>
	[...fragment.querySelectorAll("[data-ref], template")].flatMap((element) => [
		...(element.dataset.ref ? [element] : []),
		...(element instanceof HTMLTemplateElement ? named(element.content) : []),
	]);

// Starts the element of an example away from the page with one attribute set. Returns the message of the error
// it throws, or null.
function startWith(example, name, attribute, value) {
	const host = document.createElement("div");
	host.innerHTML = example;
	const element = host.querySelector(name);
	element.setAttribute(attribute, value);
	try {
		element.connectedCallback();
		element.disconnectedCallback();
		return null;
	} catch (error) {
		return error.message;
	}
}

// What a component breaks of its own contract, one line each. `directory` is its folder in src/, `hasModule`
// whether src/<directory>/<directory>.js exists, `css` the stylesheet.
function broken(directory, page, hasModule, css) {
	const { name, module, root, examples, parts, options, tokens } = reference(page);
	const found = [];
	const say = (text) => found.push(`${name}: ${text}`);
	const file = `mantis-ui/${directory}/${directory}.js`;

	if (name !== `m-${directory}`) say(`the page is in src/${directory}/, so its title must be "# m-${directory}".`);
	if (hasModule && module !== file) say(`write \`${file}\` where the page says what to import.`);
	if (!hasModule && module) say(`the page names ${module}, but src/${directory}/${directory}.js does not exist.`);

	const markup = document.createElement("template");
	markup.innerHTML = examples.join("");
	const used = named(markup.content).map((element) => element.dataset.ref);
	const block = blockOf(css, root);
	const styled = selected(block);
	for (const part of new Set(used))
		if (!parts.includes(part)) say(`data-ref="${part}" is in an example but not in the Parts table.`);
	for (const part of parts)
		if (!used.includes(part)) say(`the part "${part}" is in the Parts table but in no example.`);
	for (const { name: attribute, value } of styled) {
		if (attribute === "data-ref") {
			if (!parts.includes(value)) say(`[data-ref="${value}"] is in the stylesheet but not in the Parts table.`);
		} else if (attribute in options) {
			if (options[attribute].length && !options[attribute].includes(value))
				say(`[${attribute}="${value}"] is in the stylesheet but not in the Options table.`);
		} else if (attribute.startsWith("data-")) say(`[${attribute}] is in the stylesheet but not in the Options table.`);
	}

	const observed = customElements.get(name)?.observedAttributes ?? [];
	for (const attribute of observed)
		if (!(attribute in options)) say(`the element observes "${attribute}", which the Options table does not list.`);
	for (const [attribute, values] of Object.entries(options)) {
		if (!observed.includes(attribute)) {
			const read = styled.filter((each) => each.name === attribute).map((each) => each.value);
			for (const value of values.length ? values : [""])
				if (!read.includes(value) && !(values.length === 0 && read.length))
					say(
						`${attribute}${value && `="${value}"`} is in the Options table, but nothing reads it: ` +
							`the element does not observe ${attribute} and the stylesheet does not select it.`,
					);
			continue;
		}
		for (const value of values) {
			const error = startWith(examples[0], name, attribute, value);
			if (error !== null) say(`${attribute}="${value}" is in the Options table, but the element throws: ${error}`);
		}
		if (values.length) {
			const error = startWith(examples[0], name, attribute, INVALID);
			const valid = values.map((value) => `${attribute}="${value}"`);
			if (error === null)
				say(`${attribute}="${INVALID}" starts with no error. The element must throw on a value outside the list.`);
			else if (!error.startsWith(`[${name}] ${attribute}="${INVALID}"`) || valid.some((each) => !error.includes(each)))
				say(
					`${attribute}="${INVALID}" throws "${error}". ` +
						`The message must start with [${name}] ${attribute}="…" and name every valid value.`,
				);
		}
	}

	for (const element of markup.content.querySelectorAll(root))
		for (const { name: attribute, value } of element.attributes) {
			if (attribute in options) {
				if (options[attribute].length && !options[attribute].includes(value))
					say(`an example sets ${attribute}="${value}", which the Options table does not list.`);
			} else if (module ? !GLOBAL.test(attribute) : attribute.startsWith("data-") && attribute !== "data-ref")
				say(`an example sets ${attribute}, which the Options table does not list.`);
		}

	const read = scoped(block, name);
	for (const token of read)
		if (!tokens.includes(token)) say(`the stylesheet reads ${token}, which the page does not name.`);
	for (const token of tokens)
		if (!read.includes(token)) say(`the page names ${token}, but the stylesheet does not read it.`);
	return found;
}

test("a component is a folder in src/ with a reference page of the same name", () => {
	const misplaced = Object.keys(pages).filter((path) => !/^\.\/([a-z-]+)\/\1\.md$/.test(path));
	const undocumented = Object.keys(modules).filter((path) => !(path.replace(".js", ".md") in pages));

	expect(misplaced, "name each page src/<name>/<name>.md").toEqual([]);
	expect(undocumented, "each module needs its reference page next to it").toEqual([]);
});

for (const [path, page] of Object.entries(pages)) {
	const load = modules[path.replace(".md", ".js")];

	test(`${reference(page).name}: the page, the element and the stylesheet agree`, async () => {
		await load?.();

		expect(broken(path.split("/")[1], page, Boolean(load), stylesheet)).toEqual([]);
	});
}

const lines = (...text) => text.join("\n");
const fenced = (...markup) => lines("```html", ...markup, "```", "");

test("a page whose names do not match its folder or its module is reported", () => {
	const misnamed = lines("# m-other", "", fenced("<m-other></m-other>"));
	const missing = lines("# m-sample", "", "Import `mantis-ui/sample/sample.js`.", "", fenced("<m-sample></m-sample>"));

	expect(broken("sample", misnamed, true, "")).toEqual([
		'm-other: the page is in src/sample/, so its title must be "# m-sample".',
		"m-other: write `mantis-ui/sample/sample.js` where the page says what to import.",
	]);
	expect(broken("sample", missing, false, "")).toEqual([
		"m-sample: the page names mantis-ui/sample/sample.js, but src/sample/sample.js does not exist.",
	]);
});

test("an element that disagrees with its page about parts or options is reported", () => {
	customElements.define(
		"m-flawed",
		class extends HTMLElement {
			static observedAttributes = ["size", "tone", "mode", "secret"];
			connectedCallback() {
				const size = this.getAttribute("size");
				if (size === "large") throw new Error("[m-flawed] large is not ready.");
				if (size !== null && size !== "small")
					throw new Error(`[m-flawed] size="${size}" is not valid. Use size="small" or size="large".`);
				if (this.getAttribute("mode") === INVALID) throw new Error("bad mode");
			}
			disconnectedCallback() {}
		},
	);
	const page = lines(
		"# m-flawed",
		"",
		"Import `mantis-ui/flawed/flawed.js`.",
		"",
		fenced(
			'<m-flawed id="one" tone="warm" colour="red">',
			'\t<i data-ref="icon"></i>',
			'\t<i data-ref="extra"></i>',
			'\t<template><i data-ref="cloned"></i></template>',
			"</m-flawed>",
		),
		"Tokens of its own: `--m-flawed-accent`, `--m-flawed-glow`.",
		"",
		"## Parts",
		"",
		"| `data-ref` | Element |",
		"|---|---|",
		"| `icon` | any |",
		"| `label` | any |",
		"",
		"## Options",
		"",
		"| Attribute | Values |",
		"|---|---|",
		"| `size` | `small`, `large` |",
		"| `tone` | `warm` |",
		"| `mode` | `a` |",
		"| `ghost` | `on` |",
		"",
	);
	const css = `@layer mantis.components {
		m-flawed {
			> [data-ref="icon"] { color: red; }
			> [data-ref="lable"] { color: red; }
			&[size="huge"] { color: red; }
			&[data-density="compact"] { color: red; }
			&[aria-busy="true"] { color: red; }
			--m-flawed-size: 1rem;
			padding: var(--m-flawed-size);
			color: var(--m-flawed-accent, var(--m-accent));
			border-radius: var(--m-flawed-radius, var(--m-radius));
		}
	}`;

	expect(broken("flawed", page, true, css)).toEqual([
		'm-flawed: data-ref="extra" is in an example but not in the Parts table.',
		'm-flawed: data-ref="cloned" is in an example but not in the Parts table.',
		'm-flawed: the part "label" is in the Parts table but in no example.',
		'm-flawed: [data-ref="lable"] is in the stylesheet but not in the Parts table.',
		'm-flawed: [size="huge"] is in the stylesheet but not in the Options table.',
		"m-flawed: [data-density] is in the stylesheet but not in the Options table.",
		'm-flawed: the element observes "secret", which the Options table does not list.',
		'm-flawed: size="large" is in the Options table, but the element throws: [m-flawed] large is not ready.',
		`m-flawed: tone="${INVALID}" starts with no error. The element must throw on a value outside the list.`,
		`m-flawed: mode="${INVALID}" throws "bad mode". The message must start with [m-flawed] mode="…" and name every valid value.`,
		'm-flawed: ghost="on" is in the Options table, but nothing reads it: the element does not observe ghost and the stylesheet does not select it.',
		"m-flawed: an example sets colour, which the Options table does not list.",
		"m-flawed: the stylesheet reads --m-flawed-radius, which the page does not name.",
		"m-flawed: the page names --m-flawed-glow, but the stylesheet does not read it.",
	]);
});

test("a styled native element that disagrees with its page about options is reported", () => {
	const page = lines(
		"# m-chip",
		"",
		fenced('<span class="m-chip" data-tone="loud" data-shape="round" title="New">New</span>'),
		"## Options",
		"",
		"| Attribute | Values |",
		"|---|---|",
		"| `data-tone` | `calm`, `bold` |",
		"| `data-wide` | |",
		"",
	);
	const css = '@layer mantis.components { .m-chip { &[data-tone="calm"] { color: red; } } }';

	expect(broken("chip", page, false, css)).toEqual([
		'm-chip: data-tone="bold" is in the Options table, but nothing reads it: the element does not observe data-tone and the stylesheet does not select it.',
		"m-chip: data-wide is in the Options table, but nothing reads it: the element does not observe data-wide and the stylesheet does not select it.",
		'm-chip: an example sets data-tone="loud", which the Options table does not list.',
		"m-chip: an example sets data-shape, which the Options table does not list.",
	]);
});
