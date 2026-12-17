import { afterEach, expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import stylesheet from "../mantis-ui.css?raw";
import { reference } from "../reference.js";
import page from "./switch.md?raw";

// What must hold of a switch's look whatever the theme. The shared tests (src/examples.test.js) also run the
// examples of the reference page: axe-core in both schemes, the focus ring and the target size.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

const [plainExample, statesExample] = reference(page).examples;
const onExample = plainExample.replace("<input ", "<input checked ");
const CLEAR = "rgba(0, 0, 0, 0)";
const ON_THE_TEXT = { position: { x: 100, y: 16 } };

afterEach(async () => {
	document.body.replaceChildren();
	// The pointer outlives a test file: park it where no later example is rendered.
	await userEvent.hover(document.documentElement, { position: { x: 1, y: innerHeight / 2 } });
});

// The switches of an example, mounted in a region 20rem wide with the given inline style.
function mount(markup, style = "") {
	const region = document.body.appendChild(document.createElement("div"));
	region.style.cssText = `inline-size: 20rem; ${style}`;
	region.innerHTML = markup;
	return [...region.querySelectorAll("input")];
}

// The thumb of a switch: its line, the room inside it, its corner, and whether it was pushed to the end.
const thumb = (track) => {
	const {
		content,
		backgroundColor,
		borderBlockStartWidth,
		paddingBlockStart,
		borderStartStartRadius,
		marginInlineStart,
	} = getComputedStyle(track, "::before");
	return {
		content,
		backgroundColor,
		line: borderBlockStartWidth,
		room: paddingBlockStart,
		corner: borderStartStartRadius,
		atTheEnd: marginInlineStart !== "0px",
	};
};

// How far the thumb is from the edges of its track, frame included.
const inset = (track) => {
	const { paddingInlineStart, paddingBlockStart, borderInlineStartWidth, borderBlockStartWidth } =
		getComputedStyle(track);
	return [
		Number.parseFloat(paddingInlineStart) + Number.parseFloat(borderInlineStartWidth),
		Number.parseFloat(paddingBlockStart) + Number.parseFloat(borderBlockStartWidth),
	];
};

test("the switch is a track of 44 by 24px drawn by the library, with no fill, before its text", () => {
	const [track] = mount(plainExample);
	const label = track.parentElement;
	const { appearance, borderBlockStartWidth, borderBlockStartStyle, backgroundColor, cursor } = getComputedStyle(track);
	const { width, height } = track.getBoundingClientRect();

	expect(track.labels[0]).toBe(label);
	expect([width, height]).toEqual([44, 24]);
	expect(appearance).toBe("none");
	expect(`${borderBlockStartWidth} ${borderBlockStartStyle}`).toBe("1px solid");
	expect(backgroundColor).toBe(CLEAR);
	expect(cursor).toBe("pointer");
	expect(inset(track)).toEqual([4, 4]);
	expect(label.getBoundingClientRect().width).toBeLessThan(320);
});

test("without the role of a switch, the input stays the platform's checkbox", () => {
	const [checkbox] = mount(plainExample.replace(' role="switch"', ""));

	expect(getComputedStyle(checkbox).appearance).toBe("auto");
});

test("two switches in a row keep a space between their tracks", () => {
	const [first, second] = mount(statesExample);

	expect(second.getBoundingClientRect().top - first.getBoundingClientRect().bottom).toBeGreaterThanOrEqual(8);
});

test("a token restyles every component, and one with switch in its name only the switches", () => {
	const theme = "--m-accent: rgb(1, 2, 3); --m-on-accent: rgb(4, 5, 6); --m-text: rgb(7, 8, 9); --m-radius: 12px";
	const own =
		"--m-switch-accent: rgb(10, 11, 12); --m-switch-on-accent: rgb(13, 14, 15); --m-switch-text: rgb(16, 17, 18)";
	const look = ([track]) => {
		const { backgroundColor, color, borderBlockStartColor, borderStartStartRadius } = getComputedStyle(track);
		return [backgroundColor, color, borderBlockStartColor, borderStartStartRadius, thumb(track).corner];
	};

	expect(look(mount(onExample, theme))).toEqual(["rgb(1, 2, 3)", "rgb(4, 5, 6)", "rgb(7, 8, 9)", "12px", "8px"]);
	expect(look(mount(onExample, `${theme}; ${own}; --m-switch-radius: 2px`))).toEqual([
		"rgb(10, 11, 12)",
		"rgb(13, 14, 15)",
		"rgb(16, 17, 18)",
		"2px",
		"0px",
	]);
});

test("the state is told by the thumb: a frame at the start when off, filled and at the end when on", () => {
	const [off] = mount(plainExample);
	const [on] = mount(onExample);

	expect(thumb(off)).toEqual({
		content: '""',
		backgroundColor: CLEAR,
		line: "1px",
		room: "7px",
		corner: "0px",
		atTheEnd: false,
	});
	expect(thumb(on)).toEqual({
		content: '""',
		backgroundColor: CLEAR,
		line: "8px",
		room: "0px",
		corner: "0px",
		atTheEnd: true,
	});
	expect(getComputedStyle(on).backgroundColor).not.toBe(CLEAR);
});

test("a disabled switch is told apart by its frame; its text is dimmed and one that is on loses its fill", () => {
	const [plain, disabled] = mount(statesExample.replace("disabled", "checked disabled"));
	const text = getComputedStyle(disabled.parentElement).color;

	expect(getComputedStyle(plain).borderBlockStartStyle).toBe("solid");
	expect(getComputedStyle(disabled).borderBlockStartStyle).toBe("dashed");
	expect(text).not.toBe(getComputedStyle(plain.parentElement).color);
	expect(getComputedStyle(disabled).backgroundColor).toBe(CLEAR);
	expect(thumb(disabled).atTheEnd).toBe(true);
	expect(getComputedStyle(disabled, "::before").borderBlockStartColor).toBe(text);
	expect(getComputedStyle(disabled).cursor).toBe("default");
});

test("a tint arrives at once under the pointer, on the text too, and leaves in the time of --m-motion", async () => {
	const [plain] = mount(plainExample);
	const [slow] = mount(plainExample, "--m-switch-motion: 1s");
	const [on] = mount(onExample);

	expect(getComputedStyle(plain).transitionDuration).toBe("0.2s");
	expect(getComputedStyle(slow).transitionDuration).toBe("1s");
	expect(getComputedStyle(on).transitionDuration).toBe("0s");
	await userEvent.hover(plain.parentElement, ON_THE_TEXT);
	expect(getComputedStyle(plain).transitionDuration).toBe("0s");
	expect(getComputedStyle(plain).backgroundColor).not.toBe(CLEAR);
});

test("a required switch left off gets a frame of 2px once the user has tried to send the form, and nothing moves", async () => {
	const form = document.body.appendChild(document.createElement("form"));
	form.innerHTML = `${plainExample.replace("<input ", "<input required ")}<button>Send</button>`;
	const track = form.querySelector("input");
	const before = JSON.stringify(track.getBoundingClientRect());

	expect(getComputedStyle(track).borderBlockStartWidth).toBe("1px");
	await userEvent.click(form.querySelector("button"));

	expect(track.matches(":user-invalid")).toBe(true);
	expect(getComputedStyle(track).borderBlockStartWidth).toBe("2px");
	expect(inset(track)).toEqual([4, 4]);
	expect(JSON.stringify(track.getBoundingClientRect())).toBe(before);
});

test("Space turns the switch on and off, and so does a click on its text", async () => {
	const [track] = mount(plainExample);
	let changes = 0;
	track.addEventListener("change", () => changes++);

	track.focus();
	await userEvent.keyboard(" ");
	expect(track.checked).toBe(true);
	expect(thumb(track).atTheEnd).toBe(true);
	await userEvent.keyboard(" ");
	expect(track.checked).toBe(false);
	await userEvent.click(track.parentElement, ON_THE_TEXT);
	expect(track.checked).toBe(true);
	expect(changes).toBe(3);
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

test("where the system forces its colours, the thumb still stands out from the track", async () => {
	await commands.emulateMedia({ forcedColors: "active" });
	const [on] = mount(onExample);
	const fill = getComputedStyle(on).backgroundColor;
	const under = fill === CLEAR ? getComputedStyle(document.documentElement).backgroundColor : fill;
	const apart = contrast(getComputedStyle(on, "::before").borderBlockStartColor, under);
	await commands.emulateMedia({ forcedColors: null });

	expect(thumb(on).line).toBe("8px");
	expect(apart).toBeGreaterThanOrEqual(3);
});
