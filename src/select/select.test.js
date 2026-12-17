import { afterEach, expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import stylesheet from "../mantis-ui.css?raw";
import { reference } from "../reference.js";
import page from "./select.md?raw";

// What must hold of a select's look whatever the theme. The shared tests (src/examples.test.js) also run the
// examples of the reference page: axe-core in both schemes, the focus ring and the target size.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

const [fieldExample, aloneExample] = reference(page).examples;

afterEach(async () => {
	document.body.replaceChildren();
	// The pointer outlives a test file: park it where no later example is rendered.
	await userEvent.hover(document.documentElement, { position: { x: 1, y: innerHeight / 2 } });
});

// The selects of an example, mounted in a region 20rem wide with the given inline style and attributes.
function mount(markup, style = "", direction = "ltr") {
	const region = document.body.appendChild(document.createElement("div"));
	region.style.cssText = `inline-size: 20rem; ${style}`;
	region.dir = direction;
	region.innerHTML = markup;
	return [...region.querySelectorAll("select")];
}

const size = (element) => {
	const { width, height } = element.getBoundingClientRect();
	return [width, height];
};

test("in a field the select fills it at the height of a button, and alone it is as wide as its options", () => {
	const [inField] = mount(fieldExample);
	const [alone] = mount(aloneExample);
	const { appearance, borderBlockStartWidth, borderBlockStartStyle, fontWeight } = getComputedStyle(inField);

	expect(size(inField)).toEqual([320, 40]);
	expect(size(alone)[0]).toBeLessThan(320);
	expect(size(alone)[1]).toBe(40);
	expect(appearance).toBe("none");
	expect(`${borderBlockStartWidth} ${borderBlockStartStyle}`).toBe("1px solid");
	expect(fontWeight).toBe("400");
});

test("a token restyles every component, and one with select in its name only the selects", () => {
	const [themed] = mount(aloneExample, "--m-radius: 6px; --m-text: rgb(1, 2, 3); color: var(--m-text)");
	const [owned] = mount(aloneExample, "--m-radius: 6px; --m-select-radius: 2px");

	expect(getComputedStyle(themed).borderStartStartRadius).toBe("6px");
	expect(getComputedStyle(themed).borderBlockStartColor).toBe("rgb(1, 2, 3)");
	expect(getComputedStyle(themed).color).toBe("rgb(1, 2, 3)");
	expect(getComputedStyle(owned).borderStartStartRadius).toBe("2px");
});

test("the arrow is drawn at the end edge, with room kept for it, in either direction", () => {
	const [leftToRight] = mount(aloneExample);
	const [rightToLeft] = mount(aloneExample, "", "rtl");
	const sides = (select) => {
		const { paddingLeft, paddingRight } = getComputedStyle(select);
		return [paddingLeft, paddingRight];
	};

	expect(getComputedStyle(leftToRight).backgroundImage).toContain("conic-gradient");
	expect(sides(leftToRight)).toEqual(["16px", "42px"]);
	expect(sides(rightToLeft)).toEqual(["42px", "16px"]);
	expect(getComputedStyle(rightToLeft).backgroundPositionX).not.toBe(getComputedStyle(leftToRight).backgroundPositionX);
});

test("a disabled select is told apart by its frame, not only by its colour", () => {
	const [plain, disabled] = mount(aloneExample);

	expect(getComputedStyle(plain).borderBlockStartStyle).toBe("solid");
	expect(getComputedStyle(disabled).borderBlockStartStyle).toBe("dashed");
	expect(getComputedStyle(disabled).color).not.toBe(getComputedStyle(plain).color);
	expect(getComputedStyle(disabled).cursor).toBe("default");
});

test("a tint arrives at once under the pointer and leaves in the time of --m-motion, or of --m-select-motion", async () => {
	const [plain] = mount(aloneExample);
	const [slow] = mount(aloneExample, "--m-select-motion: 1s");

	expect(getComputedStyle(plain).backgroundColor).toBe("rgba(0, 0, 0, 0)");
	expect(getComputedStyle(plain).transitionDuration).toBe("0.2s");
	expect(getComputedStyle(slow).transitionDuration).toBe("1s");
	await userEvent.hover(plain);
	expect(getComputedStyle(plain).transitionDuration).toBe("0s");
	expect(getComputedStyle(plain).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
	expect(getComputedStyle(plain).backgroundImage).toContain("conic-gradient");
});

test("a select that fails gets a frame of 2px once the user has tried to send the form, and nothing moves", async () => {
	const form = document.body.appendChild(document.createElement("form"));
	form.innerHTML = `${fieldExample.replace("<select ", "<select required ")}<button>Send</button>`;
	const select = form.querySelector("select");
	const box = JSON.stringify(select.getBoundingClientRect());
	const inset = () => {
		const { paddingInlineStart, borderInlineStartWidth } = getComputedStyle(select);
		return Number.parseFloat(paddingInlineStart) + Number.parseFloat(borderInlineStartWidth);
	};
	const before = inset();

	expect(getComputedStyle(select).borderBlockStartWidth).toBe("1px");
	await userEvent.click(form.querySelector("button"));

	expect(select.matches(":user-invalid")).toBe(true);
	expect(getComputedStyle(select).borderBlockStartWidth).toBe("2px");
	expect(inset()).toBe(before);
	expect(JSON.stringify(select.getBoundingClientRect())).toBe(box);
});

test("where the system forces its colours, the select is the platform's own, which draws its arrow", async () => {
	await commands.emulateMedia({ forcedColors: "active" });
	const [select] = mount(aloneExample);
	const forced = getComputedStyle(select).appearance;
	await commands.emulateMedia({ forcedColors: null });

	expect(forced).toBe("auto");
	expect(getComputedStyle(select).appearance).toBe("none");
});
