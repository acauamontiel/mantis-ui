import axe from "axe-core";
import { afterEach, expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import stylesheet from "./mantis-ui.css?raw";
import { reference } from "./reference.js";

// What holds for every example of every reference page, so that no component has to test it again:
// its elements start with no error and move nothing, it passes axe-core in both schemes, every Tab stop shows
// the focus ring and every target is large enough. The last three tests seed each fault and expect its line.

const pages = import.meta.glob("./*/*.md", { query: "?raw", import: "default", eager: true });
const modules = import.meta.glob(["./*/*.js", "!./*/*.test.js"]);

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

afterEach(() => {
	document.body.replaceChildren();
});

function mount(markup) {
	const container = document.body.appendChild(document.createElement("div"));
	container.innerHTML = markup;
	return container;
}

const tag = (element) => element.outerHTML.slice(0, element.outerHTML.indexOf(">") + 1);

function box(element) {
	const { x, y, width, height } = element.getBoundingClientRect();
	return `${x},${y} ${width}x${height}`;
}

// The browser reports an error thrown by connectedCallback to the window, not to the code that started the element.
async function errorsDuring(run) {
	const messages = [];
	const listener = (event) => {
		messages.push(event.error?.message ?? event.message);
		event.preventDefault();
		event.stopImmediatePropagation();
	};
	window.addEventListener("error", listener, true);
	try {
		await run();
	} finally {
		window.removeEventListener("error", listener, true);
	}
	return messages;
}

// What goes wrong when the elements of the examples start: `define` runs after the markup is on the page, as the
// module of a real page does.
async function starting(examples, define) {
	const containers = examples.map(mount);
	const elements = containers.flatMap((container) => [...container.querySelectorAll("*")]);
	const before = elements.map(box);

	const found = (await errorsDuring(define)).map((message) => `An element threw while starting: ${message}`);
	for (const container of containers)
		for (const element of container.querySelectorAll(":not(:defined)"))
			found.push(`${tag(element)} is not defined. Import its module, or fix the name in the example.`);
	const now = containers.flatMap((container) => [...container.querySelectorAll("*")]);
	if (now.length !== elements.length)
		found.push(
			`Starting changed the number of elements from ${elements.length} to ${now.length}. Markup stays in HTML.`,
		);
	const moved = elements.filter((element, index) => box(element) !== before[index]);
	if (moved.length)
		found.push(
			`${tag(moved[0])} was at ${before[elements.indexOf(moved[0])]} and is at ${box(moved[0])} once its element started, ` +
				`with ${moved.length - 1} more. What first paint depends on belongs in the markup and the stylesheet.`,
		);
	return found;
}

async function violations(markup) {
	const { violations: found } = await axe.run(mount(markup), { resultTypes: ["violations"] });
	return found.map(({ id, help, nodes }) => `${id}: ${help}. ${nodes.map((node) => node.html).join(" ")}`);
}

const TARGET = "button, a[href], input, select, textarea, summary, [tabindex]";

// What is hard to reach in an example: a Tab stop that shows no focus ring, walking from a button before the
// example to a button after it, and anything a pointer aims at that is smaller than 24 by 24 px.
async function hardToReach(markup) {
	const edge = '<button type="button">edge</button>';
	const container = mount(`${edge}<div>${markup}</div>${edge}`);
	const [first, example, last] = container.children;
	const found = [];
	first.focus();
	for (let guard = 0; guard < 50; guard++) {
		await userEvent.tab();
		const stop = document.activeElement;
		if (stop === last || !container.contains(stop)) break;
		const { outlineStyle, outlineWidth } = getComputedStyle(stop);
		if (outlineStyle === "none" || Number.parseFloat(outlineWidth) < 2)
			found.push(`${tag(stop)} shows no focus ring. Keep the outline that the base layer gives :focus-visible.`);
	}
	for (const target of example.querySelectorAll(TARGET)) {
		const { width, height } = target.getBoundingClientRect();
		if ((width || height) && (width < 24 || height < 24))
			found.push(
				`${tag(target)} measures ${Math.round(width)} by ${Math.round(height)} px. A target is at least 24 by 24: add padding or a minimum size.`,
			);
	}
	return found;
}

for (const [path, page] of Object.entries(pages)) {
	const { name, examples } = reference(page);
	const load = modules[path.replace(".md", ".js")] ?? (() => {});

	test(`${name}: the elements of its examples start with no error and move nothing`, async () => {
		expect(customElements.get(name), "this test must run before anything imports the module").toBeUndefined();
		expect(examples.length).toBeGreaterThan(0);

		expect(await starting(examples, load)).toEqual([]);
	});

	test(`${name}: its examples pass axe-core in the light and in the dark scheme`, async () => {
		await load();
		for (const colorScheme of ["light", "dark"]) {
			await commands.emulateMedia({ colorScheme });
			for (const example of examples) expect(await violations(example), colorScheme).toEqual([]);
		}
		await commands.emulateMedia({ colorScheme: null });
	});

	test(`${name}: every Tab stop of its examples shows the focus ring, and every target is large enough`, async () => {
		await load();
		for (const example of examples) expect(await hardToReach(example)).toEqual([]);
	});
}

test("an element that throws, one that nobody defined and a box that moves are reported", async () => {
	const examples = [
		"<x-throws></x-throws>",
		'<x-grows><button type="button">Save</button></x-grows>',
		"<x-missing></x-missing>",
	];
	const define = () => {
		customElements.define(
			"x-throws",
			class extends HTMLElement {
				connectedCallback() {
					throw new Error("[x-throws] found 0 parts.");
				}
			},
		);
		customElements.define(
			"x-grows",
			class extends HTMLElement {
				connectedCallback() {
					this.style.display = "block";
					this.style.padding = "8px";
					this.append(document.createElement("hr"));
				}
			},
		);
	};

	expect(await starting(examples, define)).toEqual([
		"An element threw while starting: [x-throws] found 0 parts.",
		"<x-missing> is not defined. Import its module, or fix the name in the example.",
		"Starting changed the number of elements from 4 to 5. Markup stays in HTML.",
		expect.stringMatching(/^<x-grows style=".*"> was at .* and is at .* once its element started, with 2 more\. /),
	]);
});

test("an accessibility violation is reported, in the scheme where it happens", async () => {
	const unnamed = '<button type="button"></button>';
	const darkOnDark = '<p style="color: #444">Dark grey text.</p>';

	expect(await violations(unnamed)).toEqual([expect.stringMatching(/^button-name: /)]);
	await commands.emulateMedia({ colorScheme: "light" });
	expect(await violations(darkOnDark)).toEqual([]);
	await commands.emulateMedia({ colorScheme: "dark" });
	expect(await violations(darkOnDark)).toEqual([expect.stringMatching(/^color-contrast: /)]);
	await commands.emulateMedia({ colorScheme: null });
});

test("a Tab stop with no focus ring and a target smaller than 24 by 24 px are reported", async () => {
	const fine = "min-block-size: 24px";
	const small = "padding: 0; border: 0; inline-size: 10px; block-size: 12px";

	expect(
		await hardToReach(
			`<button type="button" style="${fine}">Fine</button>
			<button type="button" style="${fine}; outline: none">No ring</button>
			<button type="button" tabindex="-1" style="${small}"></button>
			<button type="button" style="${small}" hidden></button>`,
		),
	).toEqual([
		`<button type="button" style="${fine}; outline: none"> shows no focus ring. Keep the outline that the base layer gives :focus-visible.`,
		`<button type="button" tabindex="-1" style="${small}"> measures 10 by 12 px. A target is at least 24 by 24: add padding or a minimum size.`,
	]);
});
