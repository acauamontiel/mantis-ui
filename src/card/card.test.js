import { afterEach, expect, test } from "vitest";
import { check } from "../check.js";
import stylesheet from "../mantis-ui.css?raw";
import { reference } from "../reference.js";
import page from "./card.md?raw";

// What must hold of a card's look whatever the theme. The shared tests (src/examples.test.js) also run the
// examples of the reference page: axe-core in both schemes, the focus ring and the target size.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

const [actionExample, listExample] = reference(page).examples;

afterEach(() => document.body.replaceChildren());

// An example in a region 20rem wide with the given inline style.
function mount(markup, style = "") {
	const region = document.body.appendChild(document.createElement("div"));
	region.style.cssText = `inline-size: 20rem; ${style}`;
	region.innerHTML = markup;
	return region.firstElementChild;
}

const box = (element) => element.getBoundingClientRect();

test("a card is a frame of 1px in the ink with no fill, as wide as its place", () => {
	const card = mount(actionExample);
	const { borderBlockStartWidth, borderBlockStartStyle, borderBlockStartColor, backgroundColor, color } =
		getComputedStyle(card);

	expect(`${borderBlockStartWidth} ${borderBlockStartStyle}`).toBe("1px solid");
	expect(borderBlockStartColor).toBe(color);
	expect(backgroundColor).toBe("rgba(0, 0, 0, 0)");
	expect(box(card).width).toBeCloseTo(320, 1);
});

test("what it holds starts 16px from the frame and ends 16px from it, whatever margins it brings", () => {
	for (const example of [actionExample, listExample]) {
		const card = mount(example);
		const { firstElementChild: first, lastElementChild: last } = card;

		expect(box(first).top - box(card).top).toBeCloseTo(17, 1);
		expect(box(card).bottom - box(last).bottom).toBeCloseTo(17, 1);
		expect(box(first).left - box(card).left).toBeCloseTo(17, 1);
	}
});

test("the corners follow --m-radius, or --m-card-radius for the cards alone, up to 0.75rem", () => {
	const corner = (style) => getComputedStyle(mount(actionExample, style)).borderStartStartRadius;

	expect(corner("")).toBe("0px");
	expect(corner("--m-radius: 4px")).toBe("4px");
	expect(corner("--m-radius: 4px; --m-card-radius: 8px")).toBe("8px");
	expect(corner("--m-radius: 999px")).toBe("12px");
});

test("the page check asks nothing of what a card holds", async () => {
	mount('<article class="m-card"></article>');

	expect(await check(document)).toEqual([]);
});
