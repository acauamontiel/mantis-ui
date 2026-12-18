import { afterEach, expect, test } from "vitest";
import { commands } from "vitest/browser";
import { check } from "../check.js";
import stylesheet from "../mantis-ui.css?raw";
import { reference } from "../reference.js";
import page from "./alert.md?raw";

// What must hold of an alert's look whatever the theme. The shared tests (src/examples.test.js) also run the
// examples of the reference page: axe-core in both schemes, the focus ring and the target size.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

const [textExample, linkExample] = reference(page).examples;

afterEach(() => document.body.replaceChildren());

// An example in a region 24rem wide with the given inline style.
function mount(markup, style = "") {
	const region = document.body.appendChild(document.createElement("div"));
	region.style.cssText = `inline-size: 24rem; ${style}`;
	region.innerHTML = markup;
	return region.firstElementChild;
}

const box = (element) => element.getBoundingClientRect();

test("an alert is a frame of 1px in the ink, as wide as its place, with a strip of the accent under its top line", () => {
	const alert = mount(textExample, "--m-accent: rgb(1, 2, 3)");
	const {
		borderBlockStartWidth,
		borderBlockStartStyle,
		borderBlockStartColor,
		backgroundImage,
		backgroundColor,
		color,
	} = getComputedStyle(alert);

	expect(`${borderBlockStartWidth} ${borderBlockStartStyle}`).toBe("1px solid");
	expect(borderBlockStartColor).toBe(color);
	expect(box(alert).width).toBeCloseTo(384, 1);
	expect(backgroundColor).toBe("rgba(0, 0, 0, 0)");
	expect(backgroundImage).toContain("linear-gradient(rgb(1, 2, 3) 4px");
});

test("--m-alert-accent colours the strip of the alerts alone", () => {
	const alert = mount(textExample, "--m-accent: rgb(1, 2, 3); --m-alert-accent: rgb(10, 11, 12)");

	expect(getComputedStyle(alert).backgroundImage).toContain("linear-gradient(rgb(10, 11, 12) 4px");
});

test("the message starts under the strip and ends 12px from the frame, whatever margins it brings", () => {
	const alert = mount(textExample);
	const { firstElementChild: first, lastElementChild: last } = alert;

	expect(box(first).top - box(alert).top).toBeCloseTo(17, 1);
	expect(box(alert).bottom - box(last).bottom).toBeCloseTo(13, 1);
	expect(box(first).left - box(alert).left).toBeCloseTo(17, 1);
});

test("the corners follow --m-radius, or --m-alert-radius for the alerts alone, up to 0.75rem, and the strip stays between them", () => {
	const look = (style) => {
		const { borderStartStartRadius, backgroundSize, backgroundRepeat } = getComputedStyle(mount(textExample, style));
		return [borderStartStartRadius, backgroundSize, backgroundRepeat];
	};
	// How this browser writes a strip that is so many pixels narrower than its box.
	const narrower = (pixels) => {
		const probe = document.body.appendChild(document.createElement("div"));
		probe.style.backgroundSize = `calc(100% - ${pixels}px)`;
		return getComputedStyle(probe).backgroundSize;
	};

	expect(look("")).toEqual(["0px", narrower(0), "no-repeat"]);
	expect(look("--m-radius: 4px; --m-alert-radius: 8px")).toEqual(["8px", narrower(16), "no-repeat"]);
	expect(look("--m-radius: 999px")).toEqual(["12px", narrower(24), "no-repeat"]);
});

test("a link in an alert takes the colour of the text and keeps a line under it", () => {
	const alert = mount(linkExample);
	const { color, textDecorationLine } = getComputedStyle(alert.querySelector("a"));

	expect(color).toBe(getComputedStyle(alert).color);
	expect(textDecorationLine).toBe("underline");
});

test("where the system forces its colours, the frame is still there", async () => {
	await commands.emulateMedia({ forcedColors: "active" });
	const width = getComputedStyle(mount(textExample)).borderBlockStartWidth;
	await commands.emulateMedia({ forcedColors: null });

	expect(width).toBe("1px");
});

test("the page check asks nothing of what an alert holds", async () => {
	mount('<div class="m-alert"></div>');

	expect(await check(document)).toEqual([]);
});
