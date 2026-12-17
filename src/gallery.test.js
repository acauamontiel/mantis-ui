import { expect, test } from "vitest";
import { commands } from "vitest/browser";
import index from "../docs/components.md?raw";
import { listed, reference } from "./reference.js";

// The path with no build, on real pages: `visit` (scripts/visit.js) opens them in a new tab, served as plain
// files, where the browser resolves the import map itself. Every other test gets its modules through Vite.

const pages = import.meta.glob("./*/*.md", { query: "?raw", import: "default", eager: true });
const CORE = "/node_modules/mantis-js/src/index.js";
const LIBRARY = "/node_modules/mantis-ui/src";
const clean = { errors: [], check: [], waiting: [], late: [] };
// The page check, as docs/components.md tells a test outside the page to run it.
const [, check] = /`await page\.evaluate\((.+)\)`/.exec(index);

const document = (head, body) =>
	`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Test</title>${head}</head><body>${body}</body></html>`;

test("docs/components.md lists every reference page and nothing else", () => {
	expect(listed(index).sort()).toEqual(
		Object.keys(pages)
			.map((path) => path.replace("./", "src/"))
			.sort(),
	);
});

test("the gallery renders every example of every reference page, with no error", async () => {
	const examples = Object.values(pages).flatMap((page) => reference(page).examples);

	const result = await commands.visit({ ready: "main > section", count: "main > section > div", check });

	expect(result).toEqual({ ...clean, count: examples.length });
});

test("the page setup of docs/components.md works as written, and no request waits for another", async () => {
	const [setup] = reference(index).examples;
	const [tabs] = reference(pages["./tabs/tabs.md"]).examples;

	const result = await commands.visit({
		html: document(setup, tabs),
		ready: '[role="tab"]',
		count: '[role="tab"]',
		check,
		together: [CORE, `${LIBRARY}/mantis-ui.css`, `${LIBRARY}/tabs/tabs.js`],
	});

	expect(result).toEqual({ ...clean, count: 3 });
});

test("a request that waits for another, a fault in the markup, a missing file and an error are reported", async () => {
	const names = listed(index).map((path) => reference(pages[path.replace("src/", "./")]).name);

	const head = `
		<script type="importmap">{ "imports": { "mantis-js": "${CORE}", "mantis-ui/": "${LIBRARY}/" } }</script>
		<link rel="stylesheet" href="${LIBRARY}/mantis-ui.css">
		<link rel="stylesheet" href="/missing.css">
		<script type="module">
			import "mantis-ui/tabs/tabs.js";
			throw new Error("seeded");
		</script>`;

	const result = await commands.visit({
		html: document(head, "<m-tabs></m-tabs><m-missing></m-missing>"),
		ready: "m-tabs",
		check,
		together: [CORE, `${LIBRARY}/mantis-ui.css`, `${LIBRARY}/tabs/tabs.js`],
		patience: 300,
	});

	expect(result).toEqual({
		errors: [
			"404 /missing.css",
			'[mantis] ref("list") in M-TABS: expected 1 element with data-ref="list", found 0. Add the attribute, or use refs() for zero or many.',
			"seeded",
		],
		check: [
			`<m-missing> is not in mantis-ui, which has ${names.join(", ")}. ` +
				"Use one of them, or define your own element under another prefix.",
		],
		// Without the preload, the core is only requested once the module that imports it has arrived.
		waiting: [CORE],
		late: [CORE],
		count: 0,
	});
});
