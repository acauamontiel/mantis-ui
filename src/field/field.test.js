import { afterEach, expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import stylesheet from "../mantis-ui.css?raw";
import { reference } from "../reference.js";
import page from "./field.md?raw";

// What must hold of a field's look whatever the theme. The shared tests (src/examples.test.js) also run the
// examples of the reference page: axe-core in both schemes, the focus ring and the target size.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

const [plainExample, hintExample, statesExample, groupExample] = reference(page).examples;

afterEach(() => {
	document.body.replaceChildren();
});

// The fields of an example, mounted in a region 20rem wide with the given inline style.
function mount(markup, style = "") {
	const region = document.body.appendChild(document.createElement("div"));
	region.style.cssText = `inline-size: 20rem; ${style}`;
	region.innerHTML = markup;
	return [...region.querySelectorAll(".m-field")];
}

const control = (field) => field.querySelector("input, textarea");
const radius = (field) => getComputedStyle(control(field)).borderStartStartRadius;

// How far apart two colours are when the first is painted over the second: the contrast ratio of WCAG.
function contrast(colour, background) {
	const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
	const luminance = (paint) => {
		context.fillStyle = paint;
		context.fillRect(0, 0, 1, 1);
		const [red, green, blue] = [...context.getImageData(0, 0, 1, 1).data].map((value) =>
			value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4,
		);
		return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
	};
	const under = luminance(background);
	const over = luminance(colour);
	return (Math.max(under, over) + 0.05) / (Math.min(under, over) + 0.05);
}

test("the label wraps its hint and its control, which fills the field at the height of a button", () => {
	const [field] = mount(hintExample);
	const input = control(field);
	const hint = field.querySelector("small");
	const { borderBlockStartWidth, borderBlockStartStyle, backgroundColor } = getComputedStyle(input);

	expect(input.labels[0]).toBe(field);
	expect(hint.getBoundingClientRect().bottom).toBeLessThanOrEqual(input.getBoundingClientRect().top);
	expect(input.getBoundingClientRect().width).toBe(320);
	expect(input.getBoundingClientRect().height).toBe(40);
	expect(`${borderBlockStartWidth} ${borderBlockStartStyle}`).toBe("1px solid");
	expect(backgroundColor).toBe("rgba(0, 0, 0, 0)");
	expect([field, hint, input].map((element) => getComputedStyle(element).fontWeight)).toEqual(["500", "400", "400"]);
});

test("a token restyles every component, and one with field in its name only the fields", () => {
	const [themed] = mount(plainExample, "--m-radius: 6px; --m-text: rgb(1, 2, 3); color: var(--m-text)");
	const [owned] = mount(plainExample, "--m-radius: 6px; --m-field-radius: 2px");

	expect(radius(themed)).toBe("6px");
	expect(getComputedStyle(control(themed)).borderBlockStartColor).toBe("rgb(1, 2, 3)");
	expect(getComputedStyle(control(themed)).color).toBe("rgb(1, 2, 3)");
	expect(radius(owned)).toBe("2px");
});

test("an input takes the whole radius, and a textarea stops at 0.75rem so that no text is cut", () => {
	const [input] = mount(plainExample, "--m-radius: 99px");
	const [area] = mount(statesExample, "--m-radius: 99px");

	expect(radius(input)).toBe("99px");
	expect(control(area).localName).toBe("textarea");
	expect(radius(area)).toBe("12px");
});

test("a disabled control is told apart by its frame and is dimmed, and its label stays in ink", () => {
	const [plain] = mount(plainExample);
	const [, disabled] = mount(statesExample);

	expect(getComputedStyle(control(plain)).borderBlockStartStyle).toBe("solid");
	expect(getComputedStyle(control(disabled)).borderBlockStartStyle).toBe("dashed");
	expect(getComputedStyle(disabled).color).toBe(getComputedStyle(plain).color);
	expect(getComputedStyle(control(disabled)).color).not.toBe(getComputedStyle(disabled).color);
});

test("a control that fails gets a frame of 2px once the user has tried it, and nothing moves", async () => {
	const [field] = mount(`${plainExample}<button type="button">Next</button>`);
	const input = control(field);
	const text = () => {
		const { paddingInlineStart, paddingBlockStart, borderInlineStartWidth, borderBlockStartWidth } =
			getComputedStyle(input);
		return [paddingInlineStart, borderInlineStartWidth, paddingBlockStart, borderBlockStartWidth].map(
			Number.parseFloat,
		);
	};
	const [inline, frame, block] = text();
	const box = JSON.stringify(input.getBoundingClientRect());

	expect(frame).toBe(1);
	await userEvent.type(input, "not an address");
	await userEvent.tab();

	expect(input.matches(":user-invalid")).toBe(true);
	expect(text()).toEqual([inline - 1, 2, block - 1, 2]);
	expect(JSON.stringify(input.getBoundingClientRect())).toBe(box);
});

test("a placeholder keeps a contrast of 4.5 to 1 with the page, in both schemes", async () => {
	for (const colorScheme of ["light", "dark"]) {
		await commands.emulateMedia({ colorScheme });
		const [area] = mount(statesExample);
		const placeholder = getComputedStyle(control(area), "::placeholder");
		const surface = getComputedStyle(document.documentElement).backgroundColor;

		expect(placeholder.opacity, colorScheme).toBe("1");
		expect(placeholder.color, colorScheme).not.toBe(getComputedStyle(control(area)).color);
		expect(contrast(placeholder.color, surface), colorScheme).toBeGreaterThanOrEqual(4.5);
	}
	await commands.emulateMedia({ colorScheme: null });
});

test("a fieldset with the class is the field of a group: no frame of its own, and its legend is the label", () => {
	const [group] = mount(groupExample);
	const legend = group.querySelector("legend");
	const hint = legend.querySelector("small");
	const [first, second] = [...group.querySelectorAll("input")].map((box) => box.getBoundingClientRect());
	const { borderBlockStartWidth, paddingInlineStart, marginInlineStart, minInlineSize } = getComputedStyle(group);
	const weights = [legend, hint, group.querySelector("label")].map((element) => getComputedStyle(element).fontWeight);

	expect([borderBlockStartWidth, paddingInlineStart, marginInlineStart, minInlineSize]).toEqual(Array(4).fill("0px"));
	expect(group.getBoundingClientRect().width).toBe(320);
	expect(legend.getBoundingClientRect().left).toBe(group.getBoundingClientRect().left);
	expect(weights).toEqual(["500", "400", "400"]);
	expect(getComputedStyle(hint).fontSize).toBe("14px");
	expect(hint.getBoundingClientRect().top - legend.getBoundingClientRect().top).toBe(28);
	expect(first.top - hint.getBoundingClientRect().bottom).toBe(8);
	expect(second.top - first.bottom).toBe(12);
});

test("a disabled group dims each of its choices, and its legend stays in ink", () => {
	const [plain] = mount(groupExample);
	const [disabled] = mount(groupExample.replace("<fieldset ", "<fieldset disabled "));
	const colour = (element) => getComputedStyle(element).color;

	expect(colour(disabled.querySelector("legend"))).toBe(colour(plain.querySelector("legend")));
	expect(colour(disabled.querySelector("label"))).not.toBe(colour(plain.querySelector("label")));
	expect(getComputedStyle(disabled.querySelector("input")).borderBlockStartStyle).toBe("dashed");
});
