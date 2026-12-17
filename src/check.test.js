import { afterEach, expect, test, vi } from "vitest";
import { check } from "./check.js";
import stylesheet from "./mantis-ui.css?raw";
import { reference } from "./reference.js";

// The page check, on the document of this file. The tests run in order: nothing of the library is loaded until
// the third one loads all of it. A fault on a custom element is seeded inside a <template>, which the check reads
// and the browser leaves inert, so that the element does not throw for it first.

const pages = import.meta.glob("./*/*.md", { query: "?raw", import: "default", eager: true });
const modules = import.meta.glob(["./*/*.js", "!./*/*.test.js"]);
const contracts = Object.keys(pages)
	.sort()
	.map((path) => reference(pages[path]));
const names = contracts.map(({ name }) => name).join(", ");
// The test server has the repository as its root, and check.js names paths from where it is served.
const STYLESHEET = "/src/mantis-ui.css";
const INDEX = "/docs/components.md";

afterEach(() => {
	document.body.replaceChildren();
	vi.restoreAllMocks();
});

function found(markup) {
	document.body.innerHTML = markup;
	return check(document);
}

test("a page with nothing of the library has nothing wrong, even with no stylesheet", async () => {
	expect(await found('<main class="card m-4"><x-card data-ref="card"><p>Text</p></x-card></main>')).toEqual([]);
});

test("a page that loaded nothing is told to link the stylesheet and to import each module", async () => {
	const elements = contracts.filter(({ module }) => module);

	expect(await found(contracts.map(({ examples }) => examples[0]).join(""))).toEqual([
		`The stylesheet of mantis-ui is not loaded. Add <link rel="stylesheet" href="${STYLESHEET}" /> to <head>.`,
		...elements.map(
			({ name, module }) =>
				`<${name}> is not defined: its module was not imported. Add import "${module}"; to a module script of the page.`,
		),
	]);
	expect(elements.length).toBeGreaterThan(0);
});

test("with the stylesheet and the modules loaded, every example of every page has nothing wrong", async () => {
	document.head.appendChild(document.createElement("style")).textContent = stylesheet;
	await Promise.all(Object.values(modules).map((load) => load()));

	expect(await found(contracts.flatMap(({ examples }) => examples).join(""))).toEqual([]);
});

test("a tag or a class that starts with m- and is not the library's is reported once, with its names", async () => {
	expect(await found('<m-tab></m-tab><m-tab></m-tab><p class="note m-btn"></p><p class="m-btn"></p>')).toEqual([
		`<m-tab> is not in mantis-ui, which has ${names}. Use one of them, or define your own element under another prefix.`,
		`class="m-btn" is not in mantis-ui, which has ${names}. ` +
			"Use one of them, or name your own class without the m- prefix.",
	]);
});

test("a class written as a tag and an element written as a class are told apart", async () => {
	expect(await found('<m-button>Save</m-button><div class="m-tabs"></div>')).toEqual([
		'<m-button> is a class of mantis-ui, not an element. Write <button class="m-button" type="button">.',
		'class="m-tabs" is an element of mantis-ui, not a class. Write <m-tabs>.',
	]);
});

test("a class on an element that its reference page does not show it on is reported, with the elements it goes on", async () => {
	const wrong = '<input type="checkbox" class="m-checkbox" /><div class="m-field"></div>';
	const right =
		'<fieldset class="m-field"><legend>Plan</legend><label>Free</label></fieldset><label class="m-field"></label>';

	expect(await found(wrong + right)).toEqual([
		'<input type="checkbox" class="m-checkbox">: m-checkbox goes on <label>, not on <input>. Write <label class="m-checkbox">.',
		'<div class="m-field">: m-field goes on <label> or <fieldset>, not on <div>. Write <label class="m-field">.',
	]);
});

test("a class on an element that lacks what every example of it holds is reported, with what is missing", async () => {
	const wrong = '<label class="m-switch"><input type="checkbox" /> Wi-Fi</label><select class="m-select"></select>';
	const right = '<label class="m-switch"><input type="checkbox" role="switch" checked /> Wi-Fi</label>';

	expect(await found(wrong + right)).toEqual([
		'<label class="m-switch">: m-switch holds <input type="checkbox" role="switch">, and none is inside. ' +
			"Write it as the reference page of m-switch shows.",
		'<select class="m-select">: m-select holds <option>, and none is inside. ' +
			"Write it as the reference page of m-select shows.",
	]);
});

test("a value outside the list of an option is reported, on a custom element and on a native one", async () => {
	const markup = `<template><m-tabs activation="auto"></m-tabs></template>
		<button class="m-button" data-variant="secondary" type="button">Save</button>`;

	expect(await found(markup)).toEqual([
		'<m-tabs activation="auto">: activation takes "manual", not "auto". Fix the value, or remove the attribute.',
		'<button class="m-button" data-variant="secondary" type="button">: data-variant takes "primary", not "secondary". ' +
			"Fix the value, or remove the attribute.",
	]);
});

test("an attribute that is not an option is reported, and so is an option spelt the other way", async () => {
	const markup = `<template>
			<m-tabs variant="pills"></m-tabs>
			<m-dialog open></m-dialog>
			<m-tabs data-activation="manual"></m-tabs>
		</template>
		<button class="m-button" variant="primary" type="button">Save</button>`;

	expect(await found(markup)).toEqual([
		'<m-tabs variant="pills">: variant is not an option of m-tabs, which has activation. Remove the attribute.',
		'<m-dialog open="">: open is not an option of m-dialog, which has none. Remove the attribute.',
		'<m-tabs data-activation="manual">: m-tabs reads activation, not data-activation. Rename the attribute.',
		'<button class="m-button" variant="primary" type="button">: m-button reads data-variant, not variant. ' +
			"Rename the attribute.",
	]);
});

test("a data-ref that only an element of the library can read must be one of its parts", async () => {
	const markup = `<template>
		<m-tabs>
			<div data-ref="tabs"><button data-ref="tab">One</button></div>
			<div data-ref="panel"><x-form><input data-ref="name" /></x-form><input data-ref="email" /></div>
		</m-tabs>
	</template>`;
	const fix = "Rename it, or move what is the page's into a custom element of the page.";

	expect(await found(markup)).toEqual([
		`<div data-ref="tabs">: tabs is not a part of m-tabs, which has list, tab, panel. ${fix}`,
		`<input data-ref="email">: email is not a part of m-tabs, which has list, tab, panel. ${fix}`,
	]);
});

test("the page's own elements, refs and data are left alone, and so are the attributes any element takes", async () => {
	customElements.define("m-own", class extends HTMLElement {});
	const markup = `<m-own></m-own>
		<x-card class="card m-4 m-0.5" data-ref="card" data-id="7">
			<button class="m-button" data-ref="save" data-test="save" title="Save" onclick="" type="button">Save</button>
		</x-card>
		<template>
			<m-tabs id="project" class="wide" title="Project" tabindex="0" role="region" aria-label="Project"
				data-anything="1" data-constructor="1" hidden lang="en" style="margin: 0" onclick=""></m-tabs>
		</template>`;

	expect(await found(markup)).toEqual([]);
});

test("anything but the document of an open page is refused, with what to pass", async () => {
	const fix = "not the document of an open page. Call check(document) in the page.";

	await expect(check()).rejects.toThrow(`[mantis-ui] check() got undefined, ${fix}`);
	await expect(check(document.body)).rejects.toThrow(`[mantis-ui] check() got [object HTMLBodyElement], ${fix}`);
	await expect(check(new DOMParser().parseFromString("<p></p>", "text/html"))).rejects.toThrow(
		`[mantis-ui] check() got [object HTMLDocument], ${fix}`,
	);
});

test("a reference page that the server does not give is reported with its path", async () => {
	const fix = "Serve the docs/ and src/ folders of the package as they are.";
	const fetching = vi.spyOn(globalThis, "fetch");

	fetching.mockResolvedValue(new Response("Not found", { status: 404 }));
	await expect(check(document)).rejects.toThrow(`[mantis-ui] check() could not read ${INDEX} (404). ${fix}`);

	fetching.mockRejectedValue(new TypeError("Failed to fetch"));
	await expect(check(document)).rejects.toThrow(`[mantis-ui] check() could not read ${INDEX} (no answer). ${fix}`);
});
