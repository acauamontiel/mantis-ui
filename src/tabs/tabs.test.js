import { afterEach, beforeEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { reference } from "../reference.js";
import page from "./tabs.md?raw";
import "./tabs.js";

// The tests run on the examples of the reference page, so the page cannot drift from what is verified.
const [automaticExample, manualExample] = reference(page).examples;

let automatic;
let manual;

beforeEach(() => {
	document.body.innerHTML = automaticExample + manualExample;
	const [first, second] = document.querySelectorAll("m-tabs");
	automatic = parts(first);
	manual = parts(second);
});

afterEach(() => {
	document.body.innerHTML = "";
});

function parts(host) {
	return {
		host,
		list: host.querySelector('[data-ref="list"]'),
		tabs: [...host.querySelectorAll('[data-ref="tab"]')],
		panels: [...host.querySelectorAll('[data-ref="panel"]')],
	};
}

// What a user perceives: which tab is selected, which tabs are in the Tab sequence, which panels are visible.
function state({ tabs, panels }) {
	return {
		selected: tabs.map((tab) => tab.getAttribute("aria-selected")),
		tabindex: tabs.map((tab) => tab.getAttribute("tabindex")),
		visible: panels.map((panel) => !panel.hidden),
	};
}

const second = { selected: ["false", "true", "false"], tabindex: ["-1", null, "-1"], visible: [false, true, false] };

// An element that is not on the page, so that the error of connect() reaches the test instead of the window.
function detached(markup) {
	const host = document.createElement("m-tabs");
	host.innerHTML = markup;
	return host;
}

test("the element adds the roles, ids and references that the page leaves out", () => {
	expect(automatic.list.getAttribute("role")).toBe("tablist");
	// Firefox makes a box that scrolls a Tab stop of its own, and the list scrolls when its tabs do not fit.
	expect(automatic.list.getAttribute("tabindex")).toBe("-1");
	automatic.tabs.forEach((tab, index) => {
		const panel = automatic.panels[index];
		expect(tab.getAttribute("role")).toBe("tab");
		expect(panel.getAttribute("role")).toBe("tabpanel");
		expect(tab.id).not.toBe("");
		expect(tab.getAttribute("aria-controls")).toBe(panel.id);
		expect(panel.getAttribute("aria-labelledby")).toBe(tab.id);
		expect(panel.getAttribute("tabindex")).toBe("0");
	});

	const ids = [...document.querySelectorAll("[id]")].map((element) => element.id);
	expect(ids).toHaveLength(10);
	expect(new Set(ids).size).toBe(10);
});

test("an id that the page gives a tab or a panel is kept", () => {
	const template = document.createElement("template");
	template.innerHTML = automaticExample;
	template.content.querySelector('[data-ref="tab"]').id = "overview";
	template.content.querySelector('[data-ref="panel"]').id = "overview-panel";
	document.body.replaceChildren(template.content);
	const { tabs, panels } = parts(document.querySelector("m-tabs"));

	expect(tabs[0].getAttribute("aria-controls")).toBe("overview-panel");
	expect(panels[0].getAttribute("aria-labelledby")).toBe("overview");
});

test("the panel that is not hidden in the markup is the initial state", () => {
	expect(state(automatic)).toEqual({
		selected: ["true", "false", "false"],
		tabindex: [null, "-1", "-1"],
		visible: [true, false, false],
	});
	expect(automatic.host.selected.get()).toBe(0);

	const template = document.createElement("template");
	template.innerHTML = automaticExample;
	const panels = template.content.querySelectorAll('[data-ref="panel"]');
	panels[0].hidden = true;
	panels[1].hidden = false;
	document.body.replaceChildren(template.content);

	expect(state(parts(document.querySelector("m-tabs")))).toEqual(second);
	expect(document.querySelector("m-tabs").selected.get()).toBe(1);
});

test("clicking a tab selects it and shows its panel", async () => {
	await userEvent.click(automatic.tabs[1]);

	expect(state(automatic)).toEqual(second);
	expect(document.activeElement).toBe(automatic.tabs[1]);
});

test("a tab never submits the form around it", async () => {
	const form = document.createElement("form");
	form.innerHTML = automaticExample;
	let submitted = 0;
	form.addEventListener("submit", (event) => {
		event.preventDefault();
		submitted++;
	});
	document.body.replaceChildren(form);
	const inForm = parts(form.querySelector("m-tabs"));

	await userEvent.click(inForm.tabs[1]);

	expect(submitted).toBe(0);
	expect(state(inForm)).toEqual(second);
});

test("ArrowRight and ArrowLeft move focus and select, wrapping at both ends", async () => {
	automatic.tabs[0].focus();

	await userEvent.keyboard("{ArrowRight}");
	expect(document.activeElement).toBe(automatic.tabs[1]);
	expect(state(automatic)).toEqual(second);

	await userEvent.keyboard("{ArrowRight}{ArrowRight}");
	expect(document.activeElement).toBe(automatic.tabs[0]);
	expect(state(automatic).selected).toEqual(["true", "false", "false"]);

	await userEvent.keyboard("{ArrowLeft}");
	expect(document.activeElement).toBe(automatic.tabs[2]);
	expect(state(automatic).visible).toEqual([false, false, true]);
});

test("Home and End go to the first and the last tab", async () => {
	automatic.tabs[1].focus();

	await userEvent.keyboard("{End}");
	expect(document.activeElement).toBe(automatic.tabs[2]);
	expect(state(automatic).selected).toEqual(["false", "false", "true"]);

	await userEvent.keyboard("{Home}");
	expect(document.activeElement).toBe(automatic.tabs[0]);
	expect(state(automatic).selected).toEqual(["true", "false", "false"]);
});

test("Tab leaves the tab list for the visible panel, and Shift+Tab returns to the selected tab only", async () => {
	// A stop before the tabs: a Tab that leaves the document moves the focus to the browser, some time later.
	automatic.host.insertAdjacentHTML("beforebegin", '<button type="button">before</button>');
	await userEvent.click(automatic.tabs[1]);

	await userEvent.tab();
	expect(document.activeElement).toBe(automatic.panels[1]);

	await userEvent.tab({ shift: true });
	expect(document.activeElement).toBe(automatic.tabs[1]);

	await userEvent.tab({ shift: true });
	expect(document.activeElement).toBe(automatic.host.previousElementSibling);
});

test("other keys are left to the browser", async () => {
	automatic.tabs[0].focus();
	let prevented = true;
	automatic.host.addEventListener("keydown", (event) => {
		prevented = event.defaultPrevented;
	});

	await userEvent.keyboard("{ArrowDown}");

	expect(prevented).toBe(false);
	expect(document.activeElement).toBe(automatic.tabs[0]);
	expect(state(automatic).selected).toEqual(["true", "false", "false"]);
});

test("with activation=manual the arrow keys only move focus; Enter and Space select", async () => {
	manual.tabs[0].focus();

	await userEvent.keyboard("{ArrowRight}");
	expect(document.activeElement).toBe(manual.tabs[1]);
	expect(state(manual)).toEqual({ selected: ["true", "false"], tabindex: [null, "-1"], visible: [true, false] });

	await userEvent.keyboard("{Enter}");
	expect(state(manual)).toEqual({ selected: ["false", "true"], tabindex: ["-1", null], visible: [false, true] });

	await userEvent.keyboard("{Home}");
	await userEvent.keyboard(" ");
	expect(state(manual).selected).toEqual(["true", "false"]);
});

test("changing the activation attribute takes effect at once", async () => {
	manual.host.removeAttribute("activation");
	manual.tabs[0].focus();

	await userEvent.keyboard("{ArrowRight}");

	expect(state(manual).selected).toEqual(["false", "true"]);
});

test("selecting dispatches tabs-change with the index, once per change", async () => {
	const indexes = [];
	const listening = new AbortController();
	document.body.addEventListener("tabs-change", (event) => indexes.push(event.detail.index), listening);

	await userEvent.click(automatic.tabs[2]);
	await userEvent.click(automatic.tabs[2]);
	automatic.host.select(0);
	listening.abort();

	expect(indexes).toEqual([2, 0]);
});

test("select() and the read-only selected signal are the component's public API", () => {
	automatic.host.select(1);

	expect(state(automatic)).toEqual(second);
	expect(automatic.host.selected.get()).toBe(1);
	expect(automatic.host.selected.set).toBeUndefined();
	expect(() => automatic.host.select(3)).toThrow(
		"[m-tabs] select(3): there are 3 tabs, so the index goes from 0 to 2.",
	);
});

test("a disconnected component does nothing, and reconnecting keeps the selection", async () => {
	automatic.host.select(1);
	const parent = automatic.host.parentNode;
	const next = automatic.host.nextSibling;
	const ids = automatic.tabs.map((tab) => tab.id);

	automatic.host.remove();
	automatic.tabs[2].click();
	expect(state(automatic)).toEqual(second);

	parent.insertBefore(automatic.host, next);
	expect(state(automatic)).toEqual(second);
	expect(automatic.tabs.map((tab) => tab.id)).toEqual(ids);

	await userEvent.click(automatic.tabs[2]);
	expect(state(automatic).selected).toEqual(["false", "false", "true"]);
});

test("the tab list is required, and every tab needs one panel", () => {
	const tab = '<button data-ref="tab" type="button">One</button>';

	expect(() => detached(tab).connectedCallback()).toThrow(
		'[mantis] ref("list") in M-TABS: expected 1 element with data-ref="list", found 0.',
	);
	expect(() => detached(`<div data-ref="list">${tab}</div>`).connectedCallback()).toThrow(
		"[m-tabs] found 1 tabs and 0 panels. Write one panel for each tab, in the same order.",
	);
	expect(() => detached('<div data-ref="list"></div>').connectedCallback()).toThrow(
		"[m-tabs] found 0 tabs and 0 panels. Write one panel for each tab, in the same order.",
	);
});

test("the list and the panels are children of the element, and the tabs children of the list", () => {
	const wrapped = detached(
		automaticExample
			.replace(/<\/?m-tabs>/g, "")
			.replace(/^/, "<section>")
			.concat("</section>"),
	);
	const deep = detached(
		automaticExample
			.replace(/<\/?m-tabs>/g, "")
			.replace(/<button/, "<span><button")
			.replace("</button>", "</button></span>"),
	);
	const message =
		"[m-tabs] the list and every panel must be a child of <m-tabs>, and every tab a child of the list. Remove the element in between.";

	expect(() => wrapped.connectedCallback()).toThrow(message);
	expect(() => deep.connectedCallback()).toThrow(message);
});

test("exactly one panel starts visible", () => {
	const none = detached(
		automaticExample.replace(/<\/?m-tabs>/g, "").replace('data-ref="panel">', 'data-ref="panel" hidden>'),
	);
	const all = detached(automaticExample.replace(/<\/?m-tabs>/g, "").replaceAll(" hidden", ""));

	expect(() => none.connectedCallback()).toThrow(
		"[m-tabs] 0 panels are visible. Leave only the panel that starts selected without hidden.",
	);
	expect(() => all.connectedCallback()).toThrow(
		"[m-tabs] 3 panels are visible. Leave only the panel that starts selected without hidden.",
	);
});

test("activation takes manual or nothing", () => {
	const host = detached(automaticExample.replace(/<\/?m-tabs>/g, ""));
	host.setAttribute("activation", "auto");

	expect(() => host.connectedCallback()).toThrow(
		'[m-tabs] activation="auto" is not valid. Use activation="manual", or remove the attribute for automatic activation.',
	);
});
