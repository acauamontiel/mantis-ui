import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import stylesheet from "../mantis-ui.css?raw";
import { reference } from "../reference.js";
import page from "./breadcrumb.md?raw";

// What must hold of a breadcrumb's look whatever the theme. The shared tests (src/examples.test.js) also run the
// examples of the reference page: axe-core in both schemes, the focus ring and the target size.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

const [example] = reference(page).examples;
const CLEAR = "rgba(0, 0, 0, 0)";

afterEach(async () => {
	document.body.replaceChildren();
	// The pointer outlives a test file: park it where no later example is rendered.
	await userEvent.hover(document.documentElement, { position: { x: 1, y: innerHeight / 2 } });
});

// The example in a region 30rem wide with the given inline style and direction.
function mount(style = "", direction = "ltr") {
	const region = document.body.appendChild(document.createElement("div"));
	region.style.cssText = `inline-size: 30rem; ${style}`;
	region.dir = direction;
	region.innerHTML = example;
	const nav = region.firstElementChild;
	return { nav, items: [...nav.querySelectorAll("li")], links: [...nav.querySelectorAll("a")] };
}

const boxes = (elements) => elements.map((element) => element.getBoundingClientRect());

test("the items sit in one row, in their order, with no marker and none of the space of a list", () => {
	const { nav, items } = mount();
	const list = nav.firstElementChild;
	const starts = boxes(items).map(({ left }) => left);

	expect(getComputedStyle(list).listStyleType).toBe("none");
	expect(list.getBoundingClientRect().left).toBe(nav.getBoundingClientRect().left);
	expect(items[0].getBoundingClientRect().left).toBe(nav.getBoundingClientRect().left);
	expect(list.getBoundingClientRect().height).toBe(nav.getBoundingClientRect().height);
	expect(starts).toEqual([...starts].sort((one, other) => one - other));
	expect(new Set(boxes(items).map(({ top }) => top)).size).toBe(1);
});

test("a slanted line in the ink comes before each item but the first: a shape, which nothing reads aloud", () => {
	const { nav, items } = mount();
	const line = (item) => getComputedStyle(item, "::before");

	expect(line(items[0]).content).toBe("none");
	for (const item of items.slice(1)) {
		expect(line(item).content).toBe('""');
		expect(line(item).borderInlineStartWidth).toBe("1px");
		expect(line(item).borderInlineStartColor).toBe(getComputedStyle(nav).color);
		expect(line(item).transform).not.toBe("none");
		expect(item.querySelector("a").getBoundingClientRect().left - item.getBoundingClientRect().left).toBe(17);
	}
});

test("a link is underlined in the ink, and the page that is open reads as text: heavier, with no line", () => {
	const { nav, links } = mount();
	const [home, , open] = links.map((link) => getComputedStyle(link));

	expect(home.textDecorationLine).toBe("underline");
	expect(home.color).toBe(getComputedStyle(nav).color);
	expect(home.fontWeight).toBe("400");
	expect(open.textDecorationLine).toBe("none");
	expect(open.color).toBe(home.color);
	expect(open.fontWeight).toBe("500");
});

test("a trail too long for its line wraps, and no name is cut", () => {
	const { nav, items } = mount("inline-size: 10rem");

	expect(nav.scrollWidth).toBeLessThanOrEqual(160);
	expect(new Set(boxes(items).map(({ top }) => top)).size).toBeGreaterThan(1);
	for (const { left, right } of boxes(items)) expect(right - left).toBeLessThanOrEqual(160);
});

test("where the page reads from right to left the trail starts at the right, with the line between two items", () => {
	const { nav, items } = mount("", "rtl");
	const [first, second] = boxes(items);

	expect(first.right).toBeCloseTo(nav.getBoundingClientRect().right, 1);
	expect(second.right).toBeLessThanOrEqual(first.left);
	expect(second.right - items[1].querySelector("a").getBoundingClientRect().right).toBeCloseTo(17, 1);
});

test("a link is a target of 24px at least, however short its name", () => {
	const { links } = mount();
	links[0].textContent = "A";
	const { width, height } = links[0].getBoundingClientRect();

	expect(width).toBeGreaterThanOrEqual(24);
	expect(height).toBeGreaterThanOrEqual(24);
});

test("a tint arrives at once under the pointer and leaves in the time of --m-motion; the open page takes none", async () => {
	const { links } = mount();
	const { links: slow } = mount("--m-breadcrumb-motion: 1s");

	expect(getComputedStyle(links[0]).transitionDuration).toBe("0.2s");
	expect(getComputedStyle(slow[0]).transitionDuration).toBe("1s");
	await userEvent.hover(links[0]);
	expect(getComputedStyle(links[0]).transitionDuration).toBe("0s");
	expect(getComputedStyle(links[0]).backgroundColor).not.toBe(CLEAR);
	await userEvent.hover(links[2]);
	expect(getComputedStyle(links[2]).backgroundColor).toBe(CLEAR);
});
