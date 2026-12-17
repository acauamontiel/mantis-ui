import { afterEach, expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import stylesheet from "../mantis-ui.css?raw";
import { reference } from "../reference.js";
import page from "./radio.md?raw";

// What must hold of a radio's look whatever the theme. The shared tests (src/examples.test.js) also run the
// examples of the reference page: axe-core in both schemes, the focus ring and the target size.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

const [plainExample, statesExample] = reference(page).examples;
const CLEAR = "rgba(0, 0, 0, 0)";
const ON_THE_TEXT = { position: { x: 40, y: 16 } };

afterEach(async () => {
	document.body.replaceChildren();
	// The pointer outlives a test file: park it where no later example is rendered.
	await userEvent.hover(document.documentElement, { position: { x: 1, y: innerHeight / 2 } });
});

// The radios of an example, mounted in a region 20rem wide with the given inline style. The region is a form, so
// that two mounts of an example are two groups.
function mount(markup, style = "") {
	const region = document.body.appendChild(document.createElement("form"));
	region.style.cssText = `inline-size: 20rem; ${style}`;
	region.innerHTML = markup;
	return [...region.querySelectorAll("input")];
}

// The dot of a radio: whether it is there, and the lines that draw it.
const dot = (radio) => {
	const { content, backgroundColor, borderBlockStartWidth, borderStartStartRadius } = getComputedStyle(
		radio,
		"::before",
	);
	return { content, backgroundColor, line: borderBlockStartWidth, radius: borderStartStartRadius };
};

test("the radio is a circle of 24px drawn by the library, with no fill, before its text", () => {
	const [checked, plain] = mount(plainExample);
	const label = plain.parentElement;
	const { appearance, borderBlockStartWidth, borderBlockStartStyle, backgroundColor, cursor } = getComputedStyle(plain);
	const { width, height } = plain.getBoundingClientRect();

	expect(plain.labels[0]).toBe(label);
	expect([width, height]).toEqual([24, 24]);
	expect(appearance).toBe("none");
	expect(`${borderBlockStartWidth} ${borderBlockStartStyle}`).toBe("1px solid");
	expect(backgroundColor).toBe(CLEAR);
	expect(cursor).toBe("pointer");
	expect(dot(plain).content).toBe("none");
	expect(label.getBoundingClientRect().width).toBeLessThan(320);
	expect(plain.getBoundingClientRect().top - checked.getBoundingClientRect().bottom).toBeGreaterThanOrEqual(8);
});

test("a token restyles every component, and one with radio in its name only the radios", () => {
	const theme = "--m-accent: rgb(1, 2, 3); --m-on-accent: rgb(4, 5, 6); --m-text: rgb(7, 8, 9); --m-radius: 4px";
	const own =
		"--m-radio-accent: rgb(10, 11, 12); --m-radio-on-accent: rgb(13, 14, 15); --m-radio-text: rgb(16, 17, 18)";
	const look = ([radio]) => {
		const { backgroundColor, color, borderBlockStartColor, borderStartStartRadius } = getComputedStyle(radio);
		return [backgroundColor, color, borderBlockStartColor, borderStartStartRadius];
	};

	expect(look(mount(plainExample, theme))).toEqual(["rgb(1, 2, 3)", "rgb(4, 5, 6)", "rgb(7, 8, 9)", "50%"]);
	expect(look(mount(plainExample, `${theme}; ${own}`))).toEqual([
		"rgb(10, 11, 12)",
		"rgb(13, 14, 15)",
		"rgb(16, 17, 18)",
		"50%",
	]);
});

test("the checked radio is told by a dot made of lines, not only by its fill", () => {
	const [checked] = mount(plainExample);

	expect(dot(checked)).toEqual({ content: '""', backgroundColor: CLEAR, line: "4px", radius: "50%" });
	expect(getComputedStyle(checked).backgroundColor).not.toBe(CLEAR);
});

test("a disabled radio is told apart by its frame; its text is dimmed and a checked one loses its fill", () => {
	const [plain, , disabled] = mount(statesExample.replace("disabled", "checked disabled"));
	const text = getComputedStyle(disabled.parentElement).color;

	expect(getComputedStyle(plain).borderBlockStartStyle).toBe("solid");
	expect(getComputedStyle(disabled).borderBlockStartStyle).toBe("dashed");
	expect(text).not.toBe(getComputedStyle(plain.parentElement).color);
	expect(getComputedStyle(disabled).backgroundColor).toBe(CLEAR);
	expect(dot(disabled).content).not.toBe("none");
	expect(getComputedStyle(disabled, "::before").borderBlockStartColor).toBe(text);
	expect(getComputedStyle(disabled).cursor).toBe("default");
});

test("a tint arrives at once under the pointer, on the text too, and leaves in the time of --m-motion", async () => {
	const [checked, plain] = mount(plainExample);
	const [, slow] = mount(plainExample, "--m-radio-motion: 1s");

	expect(getComputedStyle(plain).transitionDuration).toBe("0.2s");
	expect(getComputedStyle(slow).transitionDuration).toBe("1s");
	expect(getComputedStyle(checked).transitionDuration).toBe("0s");
	await userEvent.hover(plain.parentElement, ON_THE_TEXT);
	expect(getComputedStyle(plain).transitionDuration).toBe("0s");
	expect(getComputedStyle(plain).backgroundColor).not.toBe(CLEAR);
});

test("the radios of a group that fails get a frame of 2px once the user has tried to send the form", async () => {
	const form = document.body.appendChild(document.createElement("form"));
	form.innerHTML = `${statesExample}<button>Send</button>`;
	const [month, year] = form.querySelectorAll("input");
	const before = JSON.stringify(month.getBoundingClientRect());
	const frames = () => [month, year].map((radio) => getComputedStyle(radio).borderBlockStartWidth);

	expect(frames()).toEqual(["1px", "1px"]);
	await userEvent.click(form.querySelector("button"));

	expect(month.matches(":user-invalid")).toBe(true);
	expect(frames()).toEqual(["2px", "2px"]);
	expect(JSON.stringify(month.getBoundingClientRect())).toBe(before);
});

test("the arrow keys move the choice through the group, and a click on a text makes it the choice", async () => {
	const [free, team] = mount(plainExample);

	free.focus();
	await userEvent.keyboard("{ArrowDown}");
	expect([free.checked, team.checked]).toEqual([false, true]);
	expect(document.activeElement).toBe(team);
	await expect.poll(() => getComputedStyle(free).backgroundColor).toBe(CLEAR);
	await userEvent.keyboard("{ArrowUp}");
	expect([free.checked, team.checked]).toEqual([true, false]);
	await userEvent.click(team.parentElement, ON_THE_TEXT);
	expect(team.checked).toBe(true);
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

test("where the system forces its colours, the dot still stands out from the radio", async () => {
	await commands.emulateMedia({ forcedColors: "active" });
	const [checked] = mount(plainExample);
	const fill = getComputedStyle(checked).backgroundColor;
	const under = fill === CLEAR ? getComputedStyle(document.documentElement).backgroundColor : fill;
	const apart = contrast(getComputedStyle(checked, "::before").borderBlockStartColor, under);
	await commands.emulateMedia({ forcedColors: null });

	expect(dot(checked).line).toBe("4px");
	expect(apart).toBeGreaterThanOrEqual(3);
});
