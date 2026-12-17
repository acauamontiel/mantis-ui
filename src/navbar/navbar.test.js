import { afterEach, expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import stylesheet from "../mantis-ui.css?raw";
import { reference } from "../reference.js";
import page from "./navbar.md?raw";

// What must hold of a navigation bar's look whatever the theme. The shared tests (src/examples.test.js) also run
// the examples of the reference page: axe-core in both schemes, the focus ring and the target size.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

const [plainExample, endExample] = reference(page).examples;
const CLEAR = "rgba(0, 0, 0, 0)";

afterEach(async () => {
	document.body.replaceChildren();
	// The pointer outlives a test file: park it where no later example is rendered.
	await userEvent.hover(document.documentElement, { position: { x: 1, y: innerHeight / 2 } });
});

// An example in a region 40rem wide with the given inline style and direction.
function mount(markup, style = "", direction = "ltr") {
	const region = document.body.appendChild(document.createElement("div"));
	region.style.cssText = `inline-size: 40rem; ${style}`;
	region.dir = direction;
	region.innerHTML = markup;
	const nav = region.firstElementChild;
	const [site, list, end] = nav.children;
	const links = [...list.querySelectorAll("a")];
	return { nav, site, list, end, links, open: list.querySelector('[aria-current="page"]') };
}

const box = (element) => element.getBoundingClientRect();

// What this browser reports for a thin scrollbar. Playwright's Firefox hides every scrollbar and reports "none".
function thin() {
	const probe = document.body.appendChild(document.createElement("div"));
	probe.style.scrollbarWidth = "thin";
	return getComputedStyle(probe).scrollbarWidth;
}

test("the bar is one row over a line of the ink: the link of the site, the list, and at the end what follows it", () => {
	const { nav, site, list, end } = mount(endExample);
	const { borderBlockEndWidth, borderBlockEndStyle, borderBlockEndColor, color } = getComputedStyle(nav);

	expect(`${borderBlockEndWidth} ${borderBlockEndStyle}`).toBe("1px solid");
	expect(borderBlockEndColor).toBe(color);
	expect(box(nav).width).toBeCloseTo(640, 1);
	expect(box(site).left).toBe(box(nav).left);
	expect(box(list).left).toBeGreaterThan(box(site).right);
	expect(box(end).left).toBeGreaterThan(box(list).right);
	expect(box(end).right).toBeCloseTo(box(nav).right, 1);
	expect(box(site).top + box(site).height / 2).toBeCloseTo(box(end).top + box(end).height / 2, 1);
});

test("the link of the site is its name in the ink, heavier than a link of the list and with no line", () => {
	const { nav, site, links } = mount(plainExample);
	const { color, fontWeight, textDecorationLine } = getComputedStyle(site);

	expect(color).toBe(getComputedStyle(nav).color);
	expect(textDecorationLine).toBe("none");
	expect(Number(fontWeight)).toBeGreaterThan(Number(getComputedStyle(links[1]).fontWeight));
	expect(box(site).height).toBeGreaterThanOrEqual(24);
});

test("the list has no marker; a link is 40px tall, with no frame, no fill and no line, its name in one line", () => {
	const { list, links } = mount(plainExample, "inline-size: 6rem");
	const link = links[1];

	expect(getComputedStyle(list).listStyleType).toBe("none");
	expect(box(link).height).toBe(40);
	expect(getComputedStyle(link).borderBlockStartWidth).toBe("0px");
	expect(getComputedStyle(link).backgroundColor).toBe(CLEAR);
	expect(getComputedStyle(link).textDecorationLine).toBe("none");
	expect(getComputedStyle(link).color).toBe(getComputedStyle(list).color);
});

test("the page that is open is framed in the ink and filled with the accent, in the size it had", () => {
	const { nav, links, open } = mount(plainExample);
	const other = links[1];
	const before = JSON.stringify(box(other));
	const { borderBlockStartWidth, borderBlockStartStyle, borderBlockStartColor, backgroundColor } =
		getComputedStyle(open);

	expect(`${borderBlockStartWidth} ${borderBlockStartStyle}`).toBe("1px solid");
	expect(borderBlockStartColor).toBe(getComputedStyle(nav).color);
	expect(backgroundColor).not.toBe(CLEAR);
	other.setAttribute("aria-current", "page");
	expect(JSON.stringify(box(other))).toBe(before);
});

test("a token restyles every component, and one with navbar in its name only the navigation bar", () => {
	const theme = "--m-accent: rgb(1, 2, 3); --m-on-accent: rgb(4, 5, 6); --m-text: rgb(7, 8, 9); --m-radius: 4px";
	const own =
		"--m-navbar-accent: rgb(10, 11, 12); --m-navbar-on-accent: rgb(13, 14, 15); --m-navbar-text: rgb(16, 17, 18)";
	const look = ({ open }) => {
		const { backgroundColor, color, borderBlockStartColor, borderStartStartRadius } = getComputedStyle(open);
		return [backgroundColor, color, borderBlockStartColor, borderStartStartRadius];
	};

	expect(look(mount(plainExample, theme))).toEqual(["rgb(1, 2, 3)", "rgb(4, 5, 6)", "rgb(7, 8, 9)", "4px"]);
	expect(look(mount(plainExample, `${theme}; ${own}; --m-navbar-radius: 2px`))).toEqual([
		"rgb(10, 11, 12)",
		"rgb(13, 14, 15)",
		"rgb(16, 17, 18)",
		"2px",
	]);
});

test("a list too long for the bar scrolls inside it with a thin scrollbar, and the rest stays in place", () => {
	const { nav, site, list, end, links } = mount(endExample, "inline-size: 16rem");

	expect(list.scrollWidth).toBeGreaterThan(list.clientWidth);
	expect(getComputedStyle(list).scrollbarWidth).toBe(thin());
	expect(nav.scrollWidth).toBeLessThanOrEqual(256);
	expect(box(site).left).toBe(box(nav).left);
	expect(box(end).right).toBeCloseTo(box(nav).right, 1);
	expect(new Set(links.map((link) => box(link).top)).size).toBe(1);
});

test("the list leaves around its links the room of a focus ring, which it would cut", () => {
	const { list, links } = mount(plainExample);
	const [first] = links;

	expect(box(first).left - box(list).left).toBeGreaterThanOrEqual(4);
	expect(box(first).top - box(list).top).toBeGreaterThanOrEqual(4);
	expect(box(list).bottom - box(first).bottom).toBeGreaterThanOrEqual(4);
});

test("where the page reads from right to left the bar starts at the right", () => {
	const { nav, site, list, end } = mount(endExample, "", "rtl");

	expect(box(site).right).toBeCloseTo(box(nav).right, 1);
	expect(box(list).right).toBeLessThan(box(site).left);
	expect(box(end).left).toBe(box(nav).left);
});

test("a tint arrives at once under the pointer and leaves in the time of --m-motion; the open page takes none", async () => {
	const { links, open } = mount(plainExample);
	const { links: slow } = mount(plainExample, "--m-navbar-motion: 1s");
	const filled = getComputedStyle(open).backgroundColor;

	expect(getComputedStyle(links[1]).transitionDuration).toBe("0.2s");
	expect(getComputedStyle(slow[1]).transitionDuration).toBe("1s");
	await userEvent.hover(links[1]);
	expect(getComputedStyle(links[1]).transitionDuration).toBe("0s");
	expect(getComputedStyle(links[1]).backgroundColor).not.toBe(CLEAR);
	await userEvent.hover(open);
	expect(getComputedStyle(open).backgroundColor).toBe(filled);
});

test("Tab goes from the link of the site through the list to what follows it", async () => {
	const { site, links, end } = mount(endExample);

	site.focus();
	for (const stop of [...links, end]) {
		await userEvent.tab();
		expect(document.activeElement).toBe(stop);
	}
});

test("where the system forces its colours, the page that is open is still the one with a frame", async () => {
	await commands.emulateMedia({ forcedColors: "active" });
	const { links, open } = mount(plainExample);
	const frames = links.map((link) => getComputedStyle(link).borderBlockStartWidth);
	await commands.emulateMedia({ forcedColors: null });

	expect(frames).toEqual(links.map((link) => (link === open ? "1px" : "0px")));
});
