import { afterEach, expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import stylesheet from "../mantis-ui.css?raw";
import { reference } from "../reference.js";
import page from "./checkbox.md?raw";

// What must hold of a checkbox's look whatever the theme. The shared tests (src/examples.test.js) also run the
// examples of the reference page: axe-core in both schemes, the focus ring and the target size.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

const [plainExample, statesExample] = reference(page).examples;
const checkedExample = plainExample.replace("<input ", "<input checked ");
const CLEAR = "rgba(0, 0, 0, 0)";
const ON_THE_TEXT = { position: { x: 100, y: 16 } };

afterEach(async () => {
	document.body.replaceChildren();
	// The pointer outlives a test file: park it where no later example is rendered.
	await userEvent.hover(document.documentElement, { position: { x: 1, y: innerHeight / 2 } });
});

// The boxes of an example, mounted in a region 20rem wide with the given inline style and direction.
function mount(markup, style = "", direction = "ltr") {
	const region = document.body.appendChild(document.createElement("div"));
	region.style.cssText = `inline-size: 20rem; ${style}`;
	region.dir = direction;
	region.innerHTML = markup;
	return [...region.querySelectorAll("input")];
}

// The mark of a box: which lines draw it, and whether they are turned.
const mark = (box) => {
	const { content, backgroundColor, borderRightWidth, borderBottomWidth, borderLeftWidth, transform } =
		getComputedStyle(box, "::before");
	return { content, backgroundColor, lines: [borderRightWidth, borderBottomWidth, borderLeftWidth], transform };
};

test("the box is a square of 24px drawn by the library, with no fill, before its text", () => {
	const [box] = mount(plainExample);
	const label = box.parentElement;
	const { appearance, borderBlockStartWidth, borderBlockStartStyle, backgroundColor } = getComputedStyle(box);
	const { width, height } = box.getBoundingClientRect();

	expect(box.labels[0]).toBe(label);
	expect([width, height]).toEqual([24, 24]);
	expect(appearance).toBe("none");
	expect(`${borderBlockStartWidth} ${borderBlockStartStyle}`).toBe("1px solid");
	expect(backgroundColor).toBe(CLEAR);
	expect(mark(box).content).toBe("none");
	expect(label.getBoundingClientRect().width).toBeLessThan(320);
	expect(getComputedStyle(box).cursor).toBe("pointer");
});

test("a text too long for its line wraps beside the box, which keeps its size", () => {
	const [box] = mount(plainExample, "inline-size: 8rem");
	const label = box.parentElement;

	expect(box.getBoundingClientRect().width).toBe(24);
	expect(label.getBoundingClientRect().width).toBeLessThanOrEqual(128);
	expect(label.getBoundingClientRect().height).toBeGreaterThan(48);
});

test("two checkboxes in a row keep a space between their boxes", () => {
	const [first, second] = mount(statesExample);

	expect(second.getBoundingClientRect().top - first.getBoundingClientRect().bottom).toBeGreaterThanOrEqual(8);
});

test("a token restyles every component, and one with checkbox in its name only the checkboxes", () => {
	const theme = "--m-accent: rgb(1, 2, 3); --m-on-accent: rgb(4, 5, 6); --m-text: rgb(7, 8, 9); --m-radius: 4px";
	const own =
		"--m-checkbox-accent: rgb(10, 11, 12); --m-checkbox-on-accent: rgb(13, 14, 15); --m-checkbox-text: rgb(16, 17, 18)";
	const look = ([box]) => {
		const { backgroundColor, color, borderBlockStartColor, borderStartStartRadius } = getComputedStyle(box);
		return [backgroundColor, color, borderBlockStartColor, borderStartStartRadius];
	};

	expect(look(mount(checkedExample, theme))).toEqual(["rgb(1, 2, 3)", "rgb(4, 5, 6)", "rgb(7, 8, 9)", "4px"]);
	expect(look(mount(checkedExample, `${theme}; ${own}; --m-checkbox-radius: 2px`))).toEqual([
		"rgb(10, 11, 12)",
		"rgb(13, 14, 15)",
		"rgb(16, 17, 18)",
		"2px",
	]);
});

test("the corners follow --m-radius up to 0.375rem, so a box never rounds into a radio", () => {
	const [box] = mount(plainExample, "--m-radius: 999px");

	expect(getComputedStyle(box).borderStartStartRadius).toBe("6px");
});

test("the state is told by a mark made of lines: a check, which no direction mirrors, or a dash for a part", () => {
	const [box] = mount(checkedExample);
	const [mirrored] = mount(checkedExample, "", "rtl");
	const check = mark(box);

	expect(check.content).not.toBe("none");
	expect(check.backgroundColor).toBe(CLEAR);
	expect(check.lines).toEqual(["0px", "2px", "2px"]);
	expect(check.transform).not.toBe("none");
	expect(mark(mirrored)).toEqual(check);

	box.indeterminate = true;
	expect(mark(box).lines).toEqual(["0px", "2px", "0px"]);
	expect(mark(box).transform).toBe("none");
	expect(getComputedStyle(box).backgroundColor).not.toBe(CLEAR);
});

test("a disabled checkbox is told apart by its frame; its text is dimmed and a checked one loses its fill", () => {
	const [plain, disabled] = mount(statesExample);
	const text = getComputedStyle(disabled.parentElement).color;

	expect(getComputedStyle(plain).borderBlockStartStyle).toBe("solid");
	expect(getComputedStyle(disabled).borderBlockStartStyle).toBe("dashed");
	expect(text).not.toBe(getComputedStyle(plain.parentElement).color);
	expect(getComputedStyle(disabled).backgroundColor).toBe(CLEAR);
	expect(mark(disabled).content).not.toBe("none");
	expect(getComputedStyle(disabled, "::before").borderBottomColor).toBe(text);
	expect(getComputedStyle(disabled).cursor).toBe("default");
});

test("a tint arrives at once under the pointer, on the text too, and leaves in the time of --m-motion", async () => {
	const [plain] = mount(plainExample);
	const [slow] = mount(plainExample, "--m-checkbox-motion: 1s");

	expect(getComputedStyle(plain).transitionDuration).toBe("0.2s");
	expect(getComputedStyle(slow).transitionDuration).toBe("1s");
	await userEvent.hover(plain.parentElement, ON_THE_TEXT);
	expect(getComputedStyle(plain).transitionDuration).toBe("0s");
	expect(getComputedStyle(plain).backgroundColor).not.toBe(CLEAR);
});

test("the fill of a checked box arrives at once", () => {
	const [box] = mount(checkedExample);

	expect(getComputedStyle(box).transitionDuration).toBe("0s");
});

test("a required box left unchecked gets a frame of 2px once the user has tried to send the form", async () => {
	const form = document.body.appendChild(document.createElement("form"));
	form.innerHTML = `${statesExample}<button>Send</button>`;
	const [box] = form.querySelectorAll("input");
	const before = JSON.stringify(box.getBoundingClientRect());

	expect(getComputedStyle(box).borderBlockStartWidth).toBe("1px");
	await userEvent.click(form.querySelector("button"));

	expect(box.matches(":user-invalid")).toBe(true);
	expect(getComputedStyle(box).borderBlockStartWidth).toBe("2px");
	expect(JSON.stringify(box.getBoundingClientRect())).toBe(before);
});

test("Space checks and unchecks the box, and so does a click on its text", async () => {
	const [box] = mount(plainExample);

	box.focus();
	await userEvent.keyboard(" ");
	expect(box.checked).toBe(true);
	expect(getComputedStyle(box).backgroundColor).not.toBe(CLEAR);
	await userEvent.keyboard(" ");
	expect(box.checked).toBe(false);
	await userEvent.click(box.parentElement, ON_THE_TEXT);
	expect(box.checked).toBe(true);
});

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

test("where the system forces its colours, the mark still stands out from the box", async () => {
	await commands.emulateMedia({ forcedColors: "active" });
	const [box] = mount(checkedExample);
	const fill = getComputedStyle(box).backgroundColor;
	const under = fill === CLEAR ? getComputedStyle(document.documentElement).backgroundColor : fill;
	const apart = contrast(getComputedStyle(box, "::before").borderBottomColor, under);
	await commands.emulateMedia({ forcedColors: null });

	expect(mark(box).lines).toEqual(["0px", "2px", "2px"]);
	expect(apart).toBeGreaterThanOrEqual(3);
});
