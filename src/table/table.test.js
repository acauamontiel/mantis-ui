import { afterEach, expect, test } from "vitest";
import stylesheet from "../mantis-ui.css?raw";
import { reference } from "../reference.js";
import page from "./table.md?raw";

// What must hold of a table's look whatever the theme. The shared tests (src/examples.test.js) also run the
// examples of the reference page: axe-core in both schemes.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

const [plainExample, totalsExample] = reference(page).examples;

afterEach(() => document.body.replaceChildren());

// An example in a region 30rem wide with the given inline style and direction.
function mount(markup, style = "", direction = "ltr") {
	const region = document.body.appendChild(document.createElement("div"));
	region.style.cssText = `inline-size: 30rem; ${style}`;
	region.dir = direction;
	region.innerHTML = markup;
	const table = region.firstElementChild;
	return { table, cells: [...table.querySelectorAll("th, td")], caption: table.querySelector("caption") };
}

const box = (element) => element.getBoundingClientRect();

test("the table is as wide as its place, and its caption names it above, heavier and from the start edge", () => {
	const { table, caption, cells } = mount(plainExample);

	expect(box(table).width).toBeCloseTo(480, 1);
	expect(box(caption).bottom).toBeLessThanOrEqual(box(cells[0]).top);
	expect(getComputedStyle(caption).textAlign).toBe("start");
	expect(getComputedStyle(caption).fontWeight).toBe("500");
	expect(box(cells[0]).top - box(caption).bottom + Number.parseFloat(getComputedStyle(caption).paddingBlockEnd)).toBe(
		8,
	);
});

test("a line of 1px in the ink runs under every row, and no line stands between two columns", () => {
	const { table, cells } = mount(plainExample);

	for (const cell of cells) {
		const {
			borderBlockEndWidth,
			borderBlockEndStyle,
			borderBlockEndColor,
			borderInlineEndWidth,
			borderBlockStartWidth,
		} = getComputedStyle(cell);
		expect(`${borderBlockEndWidth} ${borderBlockEndStyle}`).toBe("1px solid");
		expect(borderBlockEndColor).toBe(getComputedStyle(table).color);
		expect([borderInlineEndWidth, borderBlockStartWidth]).toEqual(["0px", "0px"]);
	}
	expect(getComputedStyle(table).borderCollapse).toBe("collapse");
	expect(getComputedStyle(cells[0]).backgroundColor).toBe("rgba(0, 0, 0, 0)");
});

test("a header is heavier than a value, in a column or at the start of a row, and all text starts at the start edge", () => {
	const { cells } = mount(totalsExample);
	const weights = cells.map((cell) => `${cell.localName} ${getComputedStyle(cell).fontWeight}`);

	expect(new Set(weights)).toEqual(new Set(["th 500", "td 400"]));
	for (const cell of cells) expect(getComputedStyle(cell).textAlign).toBe("start");
});

test("the text of the first column starts at the edge of the table, and two columns keep a space between them", () => {
	const { table, cells } = mount(plainExample);
	const [first, second] = cells;

	expect(getComputedStyle(first).paddingInlineStart).toBe("0px");
	expect(box(first).left).toBeCloseTo(box(table).left, 1);
	expect(getComputedStyle(second).paddingInlineEnd).toBe("16px");
	expect(getComputedStyle(second).paddingBlockStart).toBe("8px");
});

test("digits are all as wide as one another, so the numbers of a column line up", () => {
	const { table } = mount(plainExample);

	expect(getComputedStyle(table).fontVariantNumeric).toBe("tabular-nums");
});

test("a text too long for its cell wraps, and the table stays as wide as its place", () => {
	const { table, cells } = mount(plainExample, "inline-size: 18rem");
	const before = box(cells[4]).height;
	cells[4].textContent = "Northwind Traders of the Pacific Coast";

	expect(box(cells[4]).height).toBeGreaterThan(before);
	expect(box(table).width).toBeCloseTo(288, 1);
});

test("where the page reads from right to left the first column is at the right", () => {
	const { table, cells } = mount(plainExample, "", "rtl");

	expect(box(cells[0]).right).toBeCloseTo(box(table).right, 1);
	expect(box(cells[1]).right).toBeLessThanOrEqual(box(cells[0]).left + 1);
});
