import { afterEach, expect, test } from "vitest";
import { check } from "../check.js";
import stylesheet from "../mantis-ui.css?raw";
import { reference } from "../reference.js";
import page from "./prose.md?raw";

// What must hold of prose whatever the theme. The shared tests (src/examples.test.js) also run the examples of
// the reference page: axe-core in both schemes, the focus ring and the target size.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

const [textExample, codeExample] = reference(page).examples;

afterEach(() => document.body.replaceChildren());

// An example in a region 30rem wide with the given inline style and direction.
function mount(markup, style = "", direction = "ltr") {
	const region = document.body.appendChild(document.createElement("div"));
	region.style.cssText = `inline-size: 30rem; ${style}`;
	region.dir = direction;
	region.innerHTML = markup;
	return region.firstElementChild;
}

const box = (element) => element.getBoundingClientRect();
const part = (prose, selector) => prose.querySelector(selector);

test("a line holds 70 characters at most, and prose is never wider than its place", () => {
	const wide = mount(textExample, "inline-size: 100rem");
	const narrow = mount(textExample);
	const zero = document.body.appendChild(document.createElement("span"));
	zero.textContent = "0".repeat(70);

	expect(box(wide).width).toBeCloseTo(box(zero).width, 0);
	expect(box(narrow).width).toBeCloseTo(480, 1);
});

test("what prose holds is 16px apart, a heading 24px after what comes before, and nothing adds to the first or the last", () => {
	const prose = mount(`${textExample}`);
	const [heading, paragraph, list] = prose.children;
	prose.insertAdjacentHTML("beforeend", "<h3>Next</h3>");
	const next = prose.lastElementChild;

	expect(box(heading).top).toBeCloseTo(box(prose).top, 1);
	expect(box(paragraph).top - box(heading).bottom).toBeCloseTo(16, 1);
	expect(box(list).top - box(paragraph).bottom).toBeCloseTo(16, 1);
	expect(box(next).top - box(list).bottom).toBeCloseTo(24, 1);
	expect(box(prose).bottom).toBeCloseTo(box(next).bottom, 1);
});

test("headings step down from 32px to the size of the text, heavy and with lines closer than those of the text", () => {
	const prose = mount("<div class='m-prose'><h1>A</h1><h2>B</h2><h3>C</h3><h4>D</h4><p>E</p></div>");
	const sizes = [...prose.children].map((child) => getComputedStyle(child).fontSize);
	const { fontWeight, lineHeight } = getComputedStyle(prose.children[1]);

	expect(sizes).toEqual(["32px", "24px", "20px", "16px", "16px"]);
	expect(fontWeight).toBe("700");
	expect(lineHeight).toBe("30px");
});

test("a link takes the colour of the text with a line of 1px under it", () => {
	const prose = mount(textExample);
	const { color, textDecorationLine, textDecorationThickness } = getComputedStyle(part(prose, "a"));

	expect(color).toBe(getComputedStyle(prose).color);
	expect(textDecorationLine).toBe("underline");
	expect(textDecorationThickness).toBe("1px");
});

test("a list keeps its markers inside prose, and a quote stands behind a line of 1px in the ink", () => {
	const prose = mount(textExample + codeExample);
	const quote = part(prose.nextElementSibling, "blockquote");
	const {
		borderInlineStartWidth,
		borderInlineStartStyle,
		borderInlineStartColor,
		paddingInlineStart,
		marginInlineStart,
	} = getComputedStyle(quote);

	expect(getComputedStyle(part(prose, "ul")).paddingInlineStart).toBe("24px");
	expect(box(part(prose, "li")).left).toBeGreaterThan(box(prose).left);
	expect(`${borderInlineStartWidth} ${borderInlineStartStyle}`).toBe("1px solid");
	expect(borderInlineStartColor).toBe(getComputedStyle(quote).color);
	expect([paddingInlineStart, marginInlineStart]).toEqual(["16px", "0px"]);
});

test("code is a size smaller, in a line of text and in a block, which is framed and wraps a line too long", () => {
	const prose = mount(codeExample);
	prose.insertAdjacentHTML("afterbegin", "<p>Run <code>npm ci</code> first.</p>");
	const block = part(prose, "pre");
	const sizes = ["p > code", "pre", "pre > code"].map((selector) => getComputedStyle(part(prose, selector)).fontSize);
	const before = box(block).height;
	block.firstElementChild.textContent = "npm install ".repeat(20) + "x".repeat(200);

	expect(sizes).toEqual(["14px", "14px", "14px"]);
	expect(getComputedStyle(block).borderBlockStartWidth).toBe("1px");
	expect(getComputedStyle(block).paddingBlockStart).toBe("12px");
	expect(box(block).height).toBeGreaterThan(before);
	expect(block.scrollWidth).toBeLessThanOrEqual(block.clientWidth);
	expect(box(block).width).toBeCloseTo(480, 1);
});

test("the corners of a block of code follow --m-radius, or --m-prose-radius for prose alone, up to 0.75rem", () => {
	const corner = (style) => getComputedStyle(part(mount(codeExample, style), "pre")).borderStartStartRadius;

	expect(corner("")).toBe("0px");
	expect(corner("--m-radius: 4px; --m-prose-radius: 8px")).toBe("8px");
	expect(corner("--m-radius: 999px")).toBe("12px");
});

test("a rule is one line of 1px in the ink", () => {
	const rule = part(mount(codeExample), "hr");
	const { borderBlockStartWidth, borderBlockStartStyle, borderBlockStartColor, borderBlockEndWidth, color } =
		getComputedStyle(rule);

	expect(`${borderBlockStartWidth} ${borderBlockStartStyle}`).toBe("1px solid");
	expect(borderBlockStartColor).toBe(getComputedStyle(rule.parentElement).color);
	expect(color).toBe(getComputedStyle(rule.parentElement).color);
	expect(borderBlockEndWidth).toBe("0px");
	expect(box(rule).height).toBe(1);
});

test("an image wider than prose is drawn as wide as prose, in its proportions", async () => {
	const prose = mount(textExample);
	const image = prose.appendChild(document.createElement("img"));
	image.alt = "A wide picture";
	image.src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="500"/>')}`;
	await image.decode();

	expect(box(image).width).toBeCloseTo(480, 1);
	expect(box(image).height).toBeCloseTo(120, 1);
});

test("where the page reads from right to left a list and a quote start at the right", () => {
	const prose = mount(codeExample, "", "rtl");
	const quote = part(prose, "blockquote");

	expect(box(quote).right).toBeCloseTo(box(prose).right, 1);
	expect(getComputedStyle(quote).borderRightWidth).toBe("1px");
});

test("the page check asks nothing of what prose holds", async () => {
	mount('<div class="m-prose"></div>');

	expect(await check(document)).toEqual([]);
});
