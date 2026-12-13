import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import stylesheet from "../mantis-ui.css?raw";
import { reference } from "../reference.js";
import page from "./tabs.md?raw";
import "./tabs.js";

// What must hold of the look of the tabs whatever the theme. Behaviour is in tabs.test.js, and the shared tests
// (src/examples.test.js) run the examples of the reference page.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

const [example] = reference(page).examples;

afterEach(() => {
	document.body.replaceChildren();
});

// The first example in a region with the given inline style, after a button to Tab from.
function mount(style = "") {
	const region = document.body.appendChild(document.createElement("div"));
	region.style.cssText = style;
	region.innerHTML = `<button type="button">Before</button>${example}`;
	const host = region.querySelector("m-tabs");
	return {
		host,
		before: region.querySelector("button"),
		list: host.querySelector('[data-ref="list"]'),
		tabs: [...host.querySelectorAll('[data-ref="tab"]')],
		panels: [...host.querySelectorAll('[data-ref="panel"]')],
	};
}

function box(element) {
	const { x, y, width, height } = element.getBoundingClientRect();
	return `${x},${y} ${width}x${height}`;
}

// The widths of the lines around a tab: block-start, inline-start, inline-end, block-end.
function lines(tab) {
	const { borderBlockStartWidth, borderInlineStartWidth, borderInlineEndWidth, borderBlockEndWidth } = getComputedStyle(
		tab,
		"::after",
	);
	return [borderBlockStartWidth, borderInlineStartWidth, borderInlineEndWidth, borderBlockEndWidth].join(" ");
}

const FLAP = "1px 1px 1px 0px";
const RAIL = "0px 0px 0px 1px";

test("the selected tab is a flap open to its panel, drawn with lines, which forced colours keep", () => {
	const { host, tabs } = mount();

	expect(tabs.map(lines)).toEqual([FLAP, RAIL, RAIL]);
	host.select(2);
	expect(tabs.map(lines)).toEqual([RAIL, RAIL, FLAP]);
});

test("selecting a tab moves no tab and resizes nothing", () => {
	const { host, list, tabs } = mount();
	const before = [list, ...tabs].map(box);
	host.select(1);

	expect([list, ...tabs].map(box)).toEqual(before);
});

test("the corners of the tabs follow --m-radius and --m-tabs-radius, and stop at 12px", () => {
	const corner = (style) => getComputedStyle(mount(style).tabs[0]).borderStartStartRadius;

	expect(corner("")).toBe("0px");
	expect(corner("--m-radius: 8px")).toBe("8px");
	expect(corner("--m-radius: 8px; --m-tabs-radius: 2px")).toBe("2px");
	expect(corner("--m-radius: 999px")).toBe("12px");
	expect(corner("--m-tabs-radius: 999px")).toBe("12px");
	expect(corner("--m-radius: 0")).toBe("0px");
	expect(getComputedStyle(mount("--m-radius: 8px").tabs[0]).borderEndStartRadius).toBe("0px");
});

test("the selected tab carries a strip in the accent, which keeps to the straight part of its flap", () => {
	const flap = (style) => getComputedStyle(mount(style).tabs[0], "::after");
	const { tabs } = mount();

	expect(flap("--m-accent: rgb(1, 1, 1)").backgroundImage).toContain("rgb(1, 1, 1)");
	expect(flap("--m-accent: rgb(1, 1, 1); --m-tabs-accent: rgb(2, 2, 2)").backgroundImage).toContain("rgb(2, 2, 2)");
	expect(flap("").backgroundClip).toBe("content-box");
	expect(flap("").paddingInlineStart).toBe("0px");
	expect(flap("--m-radius: 8px").paddingInlineStart).toBe("8px");
	expect(flap("--m-radius: 999px").paddingInlineEnd).toBe("12px");
	expect(getComputedStyle(tabs[1], "::after").backgroundImage).toBe("none");
});

test("a radius with no unit leaves the corners square and the strip in place", () => {
	const flap = getComputedStyle(mount("--m-accent: rgb(1, 1, 1); --m-radius: 0").tabs[0], "::after");

	expect(flap.backgroundImage).toContain("rgb(1, 1, 1)");
	expect(flap.paddingInlineStart).toBe("0px");
});

test("tabs that do not fit stay on one row that scrolls, and the page does not", async () => {
	const { before, list, tabs } = mount("inline-size: 10rem");

	expect(list.scrollWidth).toBeGreaterThan(list.clientWidth);
	expect(list.scrollHeight).toBeLessThanOrEqual(list.clientHeight);
	expect(new Set(tabs.map((tab) => tab.getBoundingClientRect().top)).size).toBe(1);
	expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth);

	before.focus();
	await userEvent.tab();
	await userEvent.keyboard("{End}");

	expect(document.activeElement).toBe(tabs.at(-1));
	expect(tabs.at(-1).getBoundingClientRect().right).toBeLessThanOrEqual(list.getBoundingClientRect().right + 1);
});

test("the focus ring of a tab is drawn inside it, and the ring of the panel stays clear of the tabs", async () => {
	const { before, list, tabs, panels } = mount();
	before.focus();
	await userEvent.tab();
	const tab = getComputedStyle(tabs[0]);

	expect(document.activeElement).toBe(tabs[0]);
	expect(tab.outlineStyle).toBe("solid");
	expect(Number.parseFloat(tab.outlineOffset) + Number.parseFloat(tab.outlineWidth)).toBeLessThanOrEqual(0);

	await userEvent.tab();
	const panel = getComputedStyle(panels[0]);
	const reach = Number.parseFloat(panel.outlineOffset) + Number.parseFloat(panel.outlineWidth);

	expect(document.activeElement).toBe(panels[0]);
	expect(reach).toBeGreaterThan(0);
	expect(panels[0].getBoundingClientRect().top - list.getBoundingClientRect().bottom).toBeGreaterThanOrEqual(reach);
});

test("a state arrives at once and leaves in the time of --m-motion, or of --m-tabs-motion", async () => {
	const { tabs } = mount();
	const slow = mount("--m-tabs-motion: 1s");

	expect(tabs.map((tab) => getComputedStyle(tab).transitionDuration)).toEqual(["0s", "0.2s", "0.2s"]);
	expect(getComputedStyle(slow.tabs[1]).transitionDuration).toBe("1s");
	await userEvent.hover(tabs[1]);
	expect(getComputedStyle(tabs[1]).transitionDuration).toBe("0s");
	await userEvent.unhover(tabs[1]);
});
