import axe from "axe-core";
import { afterEach, beforeEach, expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import stylesheet from "../mantis-ui.css?raw";
import { reference } from "../reference.js";
import page from "./dialog.md?raw";
import "./dialog.js";

// The dialog of the example is closed, so the shared tests (src/examples.test.js) see only its trigger. These
// open it: what the element adds to <dialog>, the keys, the look, and what the shared tests check on a page.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

const [example] = reference(page).examples;
// The example with a field to fill in its form.
const withField = example.replace("</p>", '</p><label class="m-field">Reason <input name="reason" required /></label>');

let before;
let trigger;
let dialog;
let title;
let cancel;
let archive;

// The example after a button of the page, in a region with the given inline style.
function mount(style = "", markup = example) {
	document.body.innerHTML = `<button type="button">Before</button><div style="${style}">${markup}</div>`;
	const part = (name) => document.querySelector(`m-dialog [data-ref="${name}"]`);
	before = document.body.firstElementChild;
	[trigger, dialog, title] = ["trigger", "dialog", "title"].map(part);
	[cancel, archive] = part("actions").children;
}

// Opens with the keyboard from a focused trigger, so that every engine knows where the focus came from.
async function open() {
	trigger.focus();
	await userEvent.keyboard("{Enter}");
}

// An element that is not on the page, so that the error of connect() reaches the test instead of the window.
function detached(markup) {
	const host = document.createElement("m-dialog");
	host.innerHTML = markup;
	return host;
}

beforeEach(() => mount());

afterEach(async () => {
	document.body.innerHTML = "";
	// The pointer stays where a test leaves it, also for the next file: away from where examples render.
	await userEvent.hover(document.documentElement, { position: { x: 1, y: innerHeight / 2 } });
	// Named, not null: WebKit keeps an emulated "reduce" when it is reset with null, also for the files after this.
	await commands.emulateMedia({ colorScheme: null, reducedMotion: "no-preference" });
});

test("the element adds what the page leaves out, and keeps an id the title already has", () => {
	expect(trigger.type).toBe("button");
	expect(title.id).toMatch(/^m-dialog-\d+-title$/);
	expect(dialog.getAttribute("aria-labelledby")).toBe(title.id);

	document.body.innerHTML = example.replace('data-ref="title"', 'data-ref="title" id="mine"');

	expect(document.querySelector("dialog").getAttribute("aria-labelledby")).toBe("mine");
});

test("the trigger opens the dialog as a modal with the focus inside, and Escape gives the focus back", async () => {
	await open();

	expect(dialog.matches(":modal")).toBe(true);
	expect(document.activeElement).toBe(cancel);

	await userEvent.keyboard("{Escape}");

	expect(dialog.open).toBe(false);
	expect(document.activeElement).toBe(trigger);
});

test("a click on the trigger opens the dialog too, and a dialog with no trigger opens from a script", async () => {
	await userEvent.click(trigger);

	expect(dialog.matches(":modal")).toBe(true);

	document.body.innerHTML = example.replace(/<button[^>]*data-ref="trigger".*\n/, "");
	document.querySelector("dialog").showModal();

	expect(document.querySelector("dialog").matches(":modal")).toBe(true);
});

test("Tab and Shift+Tab move through the dialog, and nothing outside it takes the focus", async () => {
	await open();
	await userEvent.tab();

	expect(document.activeElement).toBe(archive);

	await userEvent.tab({ shift: true });

	expect(document.activeElement).toBe(cancel);

	before.focus();
	trigger.focus();

	expect(document.activeElement).toBe(cancel);
});

test("a button of the form closes the dialog, and returnValue is the value of that button or empty", async () => {
	const closed = [];
	dialog.addEventListener("close", () => closed.push(dialog.returnValue));
	await open();
	await userEvent.click(archive);
	await open();
	await userEvent.click(cancel);

	await expect.poll(() => closed).toEqual(["archive", ""]);
});

test("a button with no value becomes a plain button: it closes a form that is not valid, and sends no submit", async () => {
	mount("", withField);
	let submits = 0;
	dialog.parentElement.addEventListener("submit", () => submits++);
	dialog.returnValue = "left by an earlier close";
	await open();
	await userEvent.click(cancel);

	expect([cancel.type, archive.type]).toEqual(["button", "submit"]);
	expect(dialog.open).toBe(false);
	expect(dialog.returnValue).toBe("");
	expect(submits).toBe(0);
});

test("Enter in a field presses the button with a value: the fields are checked, then submit reaches the page", async () => {
	mount("", withField);
	const sent = [];
	dialog.parentElement.addEventListener("submit", (event) => sent.push(new FormData(event.target).get("reason")));
	await open();
	dialog.querySelector("input").focus();
	await userEvent.keyboard("{Enter}");

	expect(dialog.open).toBe(true);
	expect(sent).toEqual([]);

	await userEvent.keyboard("moved{Enter}");

	expect(sent).toEqual(["moved"]);
	expect(dialog.open).toBe(false);
	expect(dialog.returnValue).toBe("archive");
});

test("Escape and a click outside close the dialog with an empty returnValue", async () => {
	dialog.returnValue = "left by an earlier close";
	await open();
	await userEvent.keyboard("{Escape}");

	expect(dialog.returnValue).toBe("");

	dialog.returnValue = "left by an earlier close";
	await open();
	// Above the dialog, on its backdrop.
	await userEvent.click(dialog, { position: { x: 10, y: -30 } });

	expect(dialog.open).toBe(false);
	expect(dialog.returnValue).toBe("");
});

test("a click inside leaves the dialog open, and so does a press that starts inside and ends outside", async () => {
	await open();
	await userEvent.click(title);

	expect(dialog.open).toBe(true);

	// Text selected with the pointer and released over the backdrop: the browser sends the click to the dialog.
	title.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
	dialog.dispatchEvent(new MouseEvent("click", { bubbles: true }));

	expect(dialog.open).toBe(true);
});

test("the page does not scroll while a dialog is open, however it was opened", async () => {
	const root = getComputedStyle(document.documentElement);

	expect(root.overflowY).toBe("visible");

	await open();

	expect(root.overflowY).toBe("hidden");

	await userEvent.keyboard("{Escape}");

	expect(root.overflowY).toBe("visible");

	dialog.showModal();

	expect(root.overflowY).toBe("hidden");
});

test("markup that the click outside or the stylesheet cannot work with is refused, with the fix", () => {
	const body = '<form data-ref="body"><h2 data-ref="title">Title</h2></form>';
	const start = (markup) => () => detached(markup).connectedCallback();

	expect(start(`<dialog data-ref="dialog"><p>Text</p>${body}</dialog>`)).toThrow(
		'[m-dialog] the dialog has 2 children. Wrap its content in one element with data-ref="body".',
	);
	const between =
		"[m-dialog] the trigger and the dialog must be children of <m-dialog>, the body the child of the dialog, " +
		"and the title and the actions children of the body. Remove the element in between.";
	expect(start(`<div><dialog data-ref="dialog">${body}</dialog></div>`)).toThrow(between);
	expect(start(`<dialog data-ref="dialog"><div>${body}</div></dialog>`)).toThrow(between);
	expect(
		start(`<dialog data-ref="dialog">${body.replace("<h2", "<div><h2").replace("</h2>", "</h2></div>")}</dialog>`),
	).toThrow(between);
	expect(start(`<p><button data-ref="trigger">Open</button></p><dialog data-ref="dialog">${body}</dialog>`)).toThrow(
		between,
	);
	expect(start('<dialog data-ref="dialog"><form data-ref="body"></form></dialog>')).toThrow(/title/);
	expect(start('<div data-ref="dialog"></div>')).toThrow(/dialog/);
});

test("the dialog is a sheet of the surface framed in the ink, in the tokens of its region or its own", async () => {
	mount("--m-surface: rgb(1, 1, 1); --m-text: rgb(2, 2, 2)");
	await open();
	const sheet = getComputedStyle(dialog);

	expect([sheet.backgroundColor, sheet.color, sheet.borderTopColor]).toEqual([
		"rgb(1, 1, 1)",
		"rgb(2, 2, 2)",
		"rgb(2, 2, 2)",
	]);
	expect([sheet.borderTopStyle, sheet.borderTopWidth, sheet.paddingTop, sheet.boxShadow]).toEqual([
		"solid",
		"1px",
		"0px",
		"none",
	]);

	mount(
		"--m-surface: rgb(1, 1, 1); --m-text: rgb(2, 2, 2); --m-dialog-surface: rgb(3, 3, 3); --m-dialog-text: rgb(4, 4, 4)",
	);
	await open();

	expect(getComputedStyle(dialog).backgroundColor).toBe("rgb(3, 3, 3)");
	expect(getComputedStyle(dialog).borderTopColor).toBe("rgb(4, 4, 4)");
});

test("the page behind is veiled with the surface of the dialog, not with a colour of its own", async () => {
	mount("--m-surface: rgb(0, 0, 255)");
	await open();
	const veil = getComputedStyle(dialog, "::backdrop").backgroundColor;
	const probe = document.body.appendChild(document.createElement("i"));
	probe.style.color = "color-mix(in oklab, rgb(0, 0, 255) 80%, transparent)";

	expect(veil).toBe(getComputedStyle(probe).color);
});

test("the corners follow the radius of the theme or the dialog's own, and stop at 0.75rem", () => {
	const corner = (style) => {
		mount(style);
		return getComputedStyle(dialog).borderTopLeftRadius;
	};

	expect(corner("")).toBe("0px");
	expect(corner("--m-radius: 8px")).toBe("8px");
	expect(corner("--m-radius: 999px")).toBe("12px");
	expect(corner("--m-radius: 999px; --m-dialog-radius: 4px")).toBe("4px");
	expect(corner("--m-radius: 0")).toBe("0px");
});

test("the dialog comes at once and, where the browser keeps it on top, leaves in the time of the motion token", async () => {
	mount("--m-dialog-motion: 1s");
	await open();
	const style = getComputedStyle(dialog);

	expect(style.opacity).toBe("1");

	dialog.close();

	if (CSS.supports("overlay", "auto")) {
		expect(style.transitionProperty).toBe("opacity, display, overlay");
		expect(style.transitionDuration).toBe("1s");
		expect(style.display).toBe("flex");
	} else expect(style.display).toBe("none");
});

test("content taller than the window scrolls in the body, so that no scrollbar belongs to the dialog", async () => {
	title.style.blockSize = "200vh";
	await open();
	const body = title.parentNode;

	expect(dialog.scrollHeight).toBe(dialog.clientHeight);
	expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
	expect(dialog.getBoundingClientRect().bottom).toBeLessThan(innerHeight);
});

test("with reduced motion the dialog leaves at once", async () => {
	await commands.emulateMedia({ reducedMotion: "reduce" });
	await open();
	dialog.close();

	expect(getComputedStyle(dialog).display).toBe("none");
});

test("the open dialog passes axe-core in both schemes, shows the focus ring and has targets of 24 px", async () => {
	for (const colorScheme of ["light", "dark"]) {
		await commands.emulateMedia({ colorScheme });
		mount();
		await open();
		const { violations } = await axe.run(dialog, { resultTypes: ["violations"] });

		expect(
			violations.map(({ id, help }) => `${id}: ${help}`),
			colorScheme,
		).toEqual([]);
	}
	await userEvent.tab();
	const ring = getComputedStyle(document.activeElement);

	expect(document.activeElement).toBe(archive);
	expect(ring.outlineStyle).toBe("solid");
	expect(Number.parseFloat(ring.outlineWidth)).toBeGreaterThanOrEqual(2);
	for (const button of [cancel, archive]) {
		const { width, height } = button.getBoundingClientRect();

		expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
	}
});
