import { afterEach, expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import stylesheet from "../mantis-ui.css?raw";
import { reference } from "../reference.js";
import page from "./pagination.md?raw";

// What must hold of a pagination's look whatever the theme. The shared tests (src/examples.test.js) also run the
// examples of the reference page: axe-core in both schemes, the focus ring and the target size.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

const [middleExample, firstExample] = reference(page).examples;
const CLEAR = "rgba(0, 0, 0, 0)";

afterEach(async () => {
	document.body.replaceChildren();
	// The pointer outlives a test file: park it where no later example is rendered.
	await userEvent.hover(document.documentElement, { position: { x: 1, y: innerHeight / 2 } });
});

// An example in a region 30rem wide with the given inline style and direction.
function mount(markup, style = "", direction = "ltr") {
	const region = document.body.appendChild(document.createElement("div"));
	region.style.cssText = `inline-size: 30rem; ${style}`;
	region.dir = direction;
	region.innerHTML = markup;
	const nav = region.firstElementChild;
	const links = [...nav.querySelectorAll("a")];
	return { nav, links, items: [...nav.querySelectorAll("li")], open: nav.querySelector('[aria-current="page"]') };
}

const boxes = (elements) => elements.map((element) => element.getBoundingClientRect());

test("the links sit in one row with no marker, each at least 40px wide and tall, with no frame and no fill", () => {
	const { nav, links, items } = mount(middleExample);
	const list = nav.firstElementChild;
	const [previous, one] = links;

	expect(getComputedStyle(list).listStyleType).toBe("none");
	expect(items[0].getBoundingClientRect().left).toBe(nav.getBoundingClientRect().left);
	expect(new Set(boxes(items).map(({ top }) => top)).size).toBe(1);
	expect([one.getBoundingClientRect().width, one.getBoundingClientRect().height]).toEqual([40, 40]);
	expect(previous.getBoundingClientRect().width).toBeGreaterThan(40);
	expect(previous.getBoundingClientRect().height).toBe(40);
	expect(getComputedStyle(one).borderBlockStartWidth).toBe("0px");
	expect(getComputedStyle(one).backgroundColor).toBe(CLEAR);
	expect(getComputedStyle(one).textDecorationLine).toBe("none");
	expect(boxes(links)[1].left - boxes(links)[0].right).toBe(4);
});

test("an item with no link, a gap in the numbers, takes the room of a link", () => {
	const { items } = mount(firstExample);
	const gap = items.find((item) => !item.querySelector("a")).getBoundingClientRect();

	expect([gap.width, gap.height]).toEqual([40, 40]);
});

test("the page that is open is framed in the ink and filled with the accent, in the size it had", () => {
	const { nav, links, open } = mount(middleExample);
	const other = links[1];
	const before = JSON.stringify(other.getBoundingClientRect());
	const { borderBlockStartWidth, borderBlockStartStyle, borderBlockStartColor, backgroundColor } =
		getComputedStyle(open);

	expect(`${borderBlockStartWidth} ${borderBlockStartStyle}`).toBe("1px solid");
	expect(borderBlockStartColor).toBe(getComputedStyle(nav).color);
	expect(backgroundColor).not.toBe(CLEAR);
	expect(open.getBoundingClientRect().width).toBe(40);
	other.setAttribute("aria-current", "page");
	expect(JSON.stringify(other.getBoundingClientRect())).toBe(before);
});

test("a token restyles every component, and one with pagination in its name only the pagination", () => {
	const theme = "--m-accent: rgb(1, 2, 3); --m-on-accent: rgb(4, 5, 6); --m-text: rgb(7, 8, 9); --m-radius: 4px";
	const own =
		"--m-pagination-accent: rgb(10, 11, 12); --m-pagination-on-accent: rgb(13, 14, 15); --m-pagination-text: rgb(16, 17, 18)";
	const look = ({ open }) => {
		const { backgroundColor, color, borderBlockStartColor, borderStartStartRadius } = getComputedStyle(open);
		return [backgroundColor, color, borderBlockStartColor, borderStartStartRadius];
	};

	expect(look(mount(middleExample, theme))).toEqual(["rgb(1, 2, 3)", "rgb(4, 5, 6)", "rgb(7, 8, 9)", "4px"]);
	expect(look(mount(middleExample, `${theme}; ${own}; --m-pagination-radius: 2px`))).toEqual([
		"rgb(10, 11, 12)",
		"rgb(13, 14, 15)",
		"rgb(16, 17, 18)",
		"2px",
	]);
});

test("a row too long for its line wraps, and no link is cut", () => {
	const { nav, links } = mount(middleExample, "inline-size: 10rem");

	expect(nav.scrollWidth).toBeLessThanOrEqual(160);
	expect(new Set(boxes(links).map(({ top }) => top)).size).toBeGreaterThan(1);
});

test("where the page reads from right to left the row starts at the right", () => {
	const { nav, links } = mount(middleExample, "", "rtl");
	const [first, second] = boxes(links);

	expect(first.right).toBe(nav.getBoundingClientRect().right);
	expect(second.right).toBeLessThan(first.left);
});

test("a tint arrives at once under the pointer and leaves in the time of --m-motion; the open page takes none", async () => {
	const { links, open } = mount(middleExample);
	const { links: slow } = mount(middleExample, "--m-pagination-motion: 1s");
	const filled = getComputedStyle(open).backgroundColor;

	expect(getComputedStyle(links[0]).transitionDuration).toBe("0.2s");
	expect(getComputedStyle(slow[0]).transitionDuration).toBe("1s");
	await userEvent.hover(links[0]);
	expect(getComputedStyle(links[0]).transitionDuration).toBe("0s");
	expect(getComputedStyle(links[0]).backgroundColor).not.toBe(CLEAR);
	await userEvent.hover(open);
	expect(getComputedStyle(open).backgroundColor).toBe(filled);
});

test("Tab stops at every link in its order, the page that is open too", async () => {
	const { links } = mount(middleExample);

	links[0].focus();
	for (const link of links.slice(1)) {
		await userEvent.tab();
		expect(document.activeElement).toBe(link);
	}
});

test("where the system forces its colours, the page that is open is still the one with a frame", async () => {
	await commands.emulateMedia({ forcedColors: "active" });
	const { links, open } = mount(middleExample);
	const frames = links.map((link) => getComputedStyle(link).borderBlockStartWidth);
	await commands.emulateMedia({ forcedColors: null });

	expect(frames).toEqual(links.map((link) => (link === open ? "1px" : "0px")));
});
