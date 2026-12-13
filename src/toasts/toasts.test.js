import axe from "axe-core";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { commands, userEvent } from "vitest/browser";
import stylesheet from "../mantis-ui.css?raw";
import { reference } from "../reference.js";
import page from "./toasts.md?raw";
import "./toasts.js";

// The example renders nothing until the page calls add(), so the shared tests (src/examples.test.js) see an
// empty list. These add toasts: what the element renders, when a toast leaves, the look, and what the shared
// tests check on a page. Only the interval that a toast waits on is faked.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

const [example] = reference(page).examples;
const STAY = 6000;

let before;
let list;

// The example after a button of the page, in a region with the given inline style.
function mount(style = "") {
	document.body.innerHTML = `<button type="button">Before</button><div style="${style}">${example}</div>`;
	before = document.body.firstElementChild;
	list = document.querySelector("m-toasts");
}

const shown = () => [...list.querySelectorAll('[data-ref="toast"]')];
const texts = () => shown().map((toast) => toast.querySelector('[data-ref="text"]').textContent);
const close = (toast) => toast.querySelector('[data-ref="close"]');

// An element that is not on the page, so that the error of connect() reaches the test instead of the window.
function detached(markup) {
	const host = document.createElement("m-toasts");
	host.innerHTML = markup;
	return host;
}

// The pointer stays where a test leaves it, for the next test and the next file: over the list it would keep the
// toasts, and over the corner where examples render it would hover them. The middle of the start edge is neither.
const park = () => userEvent.hover(document.documentElement, { position: { x: 1, y: innerHeight / 2 } });

beforeEach(async () => {
	vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
	mount();
	await park();
});

afterEach(async () => {
	document.body.innerHTML = "";
	await park();
	document.documentElement.removeAttribute("dir");
	vi.useRealTimers();
	await commands.emulateMedia({ colorScheme: null });
});

test("the list starts empty, as a log that a screen reader follows", () => {
	expect(list.getAttribute("role")).toBe("log");
	expect([...list.children].map((child) => child.localName)).toEqual(["template"]);
});

test("add() renders a copy of the template for each toast, the newest last", () => {
	list.add("Project saved");
	list.add("Invitation sent");

	expect(texts()).toEqual(["Project saved", "Invitation sent"]);
	expect([...list.children].map((child) => child.dataset.ref)).toEqual(["template", "toast", "toast"]);
	expect(shown().map((toast) => close(toast).type)).toEqual(["button", "button"]);
});

test("the close button of a toast removes that toast and no other", async () => {
	for (const text of ["One", "Two", "Three"]) list.add(text);
	await userEvent.click(close(shown()[1]));

	expect(texts()).toEqual(["One", "Three"]);
});

test("a toast leaves 6 seconds after it came", () => {
	list.add("One");
	vi.advanceTimersByTime(STAY / 2);
	list.add("Two");
	vi.advanceTimersByTime(STAY / 2 - 1);

	expect(texts()).toEqual(["One", "Two"]);

	vi.advanceTimersByTime(1);

	expect(texts()).toEqual(["Two"]);

	vi.advanceTimersByTime(STAY / 2);

	expect(texts()).toEqual([]);
});

test("no toast leaves while the focus is on the list: each waits 6 seconds more", () => {
	list.add("One");
	close(shown()[0]).focus();
	vi.advanceTimersByTime(STAY);

	expect(texts()).toEqual(["One"]);

	before.focus();
	vi.advanceTimersByTime(STAY - 1);

	expect(texts()).toEqual(["One"]);

	vi.advanceTimersByTime(1);

	expect(texts()).toEqual([]);
});

// The runner moves a faked clock while it waits for the pointer, so this test counts whole periods only.
test("no toast leaves while the pointer is on the list", async () => {
	list.add("One");
	await userEvent.hover(shown()[0]);
	vi.advanceTimersByTime(STAY);

	expect(texts()).toEqual(["One"]);

	await park();
	vi.advanceTimersByTime(STAY);

	expect(texts()).toEqual([]);
});

test("a toast that goes takes its timer with it, and so does a list that leaves the page", async () => {
	list.add("One");
	list.add("Two");

	expect(vi.getTimerCount()).toBe(2);

	await userEvent.click(close(shown()[0]));

	expect(vi.getTimerCount()).toBe(1);

	list.remove();

	expect(vi.getTimerCount()).toBe(0);
});

test("a template that cannot be rendered and a text that says nothing are refused, with the fix", () => {
	const start = (markup) => () => detached(markup).connectedCallback();
	const template = (inner) => `<template data-ref="template">${inner}</template>`;
	const parts = '<p data-ref="text"></p><button data-ref="close">Dismiss</button>';

	expect(start(template(`<div>${parts}</div>`))).toThrow(
		'[m-toasts] the element of the template is not the toast. Write data-ref="toast" on it.',
	);
	expect(start(template(`<div data-ref="toast"><div>${parts}</div></div>`))).toThrow(
		"[m-toasts] the text and the close button must be children of the toast. Remove the element in between.",
	);
	expect(start(template(`<div data-ref="toast">${parts}</div><p></p>`))).toThrow(/exactly 1 root/);
	expect(start(template('<div data-ref="toast"><p data-ref="text"></p></div>'))).toThrow(/close/);
	expect(start(template('<div data-ref="toast"><a data-ref="close"></a><p data-ref="text"></p></div>'))).toThrow(
		/HTMLButtonElement/,
	);
	expect(start("")).toThrow(/template/);
	for (const [text, found] of [
		["", '""'],
		["  ", '"  "'],
		[undefined, "undefined"],
		[5, "5"],
	])
		expect(() => list.add(text)).toThrow(
			`[m-toasts] add() got ${found}. Pass the text of the toast, a string that is not empty.`,
		);
	expect(texts()).toEqual([]);
});

test("a toast is a sheet of the surface framed in the ink, in the tokens of its region or its own", () => {
	mount("--m-surface: rgb(1, 1, 1); --m-text: rgb(2, 2, 2)");
	list.add("One");
	const sheet = getComputedStyle(shown()[0]);

	expect([sheet.backgroundColor, sheet.color, sheet.borderTopColor]).toEqual([
		"rgb(1, 1, 1)",
		"rgb(2, 2, 2)",
		"rgb(2, 2, 2)",
	]);
	expect([sheet.borderTopStyle, sheet.borderTopWidth, sheet.boxShadow]).toEqual(["solid", "1px", "none"]);

	mount("--m-surface: rgb(1, 1, 1); --m-toasts-surface: rgb(3, 3, 3); --m-toasts-text: rgb(4, 4, 4)");
	list.add("One");

	expect(getComputedStyle(shown()[0]).backgroundColor).toBe("rgb(3, 3, 3)");
	expect(getComputedStyle(shown()[0]).borderTopColor).toBe("rgb(4, 4, 4)");
});

test("the corners follow the radius of the theme or the toasts' own, and stop at 0.75rem", () => {
	const corner = (style) => {
		mount(style);
		list.add("One");
		return getComputedStyle(shown()[0]).borderTopLeftRadius;
	};

	expect(corner("")).toBe("0px");
	expect(corner("--m-radius: 8px")).toBe("8px");
	expect(corner("--m-radius: 999px")).toBe("12px");
	expect(corner("--m-radius: 999px; --m-toasts-radius: 4px")).toBe("4px");
});

test("the list sits at the end corner of the window, over the page, and is never wider than the window", () => {
	const { clientWidth, clientHeight } = document.documentElement;
	list.add("One");
	const box = list.getBoundingClientRect();

	expect(getComputedStyle(list).position).toBe("fixed");
	expect(getComputedStyle(list).zIndex).toBe("1");
	expect([clientWidth - box.right, clientHeight - box.bottom]).toEqual([16, 16]);
	expect(box.width).toBe(Math.min(384, clientWidth - 32));
	expect(shown()[0].getBoundingClientRect().width).toBe(box.width);

	document.documentElement.dir = "rtl";

	expect(list.getBoundingClientRect().left).toBe(16);
});

test("rendered toasts pass axe-core in both schemes, show the focus ring and have targets of 24 px", async () => {
	for (const colorScheme of ["light", "dark"]) {
		await commands.emulateMedia({ colorScheme });
		mount();
		list.add("Project saved");
		const { violations } = await axe.run(list, { resultTypes: ["violations"] });

		expect(
			violations.map(({ id, help }) => `${id}: ${help}`),
			colorScheme,
		).toEqual([]);
	}
	before.focus();
	await userEvent.tab();
	const target = close(shown()[0]);
	const ring = getComputedStyle(target);
	const { width, height } = target.getBoundingClientRect();

	expect(document.activeElement).toBe(target);
	expect(ring.outlineStyle).toBe("solid");
	expect(Number.parseFloat(ring.outlineWidth)).toBeGreaterThanOrEqual(2);
	expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
});
