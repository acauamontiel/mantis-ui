import { afterEach, expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import stylesheet from "../mantis-ui.css?raw";
import { reference } from "../reference.js";
import page from "./button.md?raw";

// What must hold of the button's look whatever the theme. The shared tests (src/examples.test.js) also run the
// examples of the reference page: axe-core in both schemes, the focus ring and the target size.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

const [plainExample, variantsExample] = reference(page).examples;

afterEach(() => {
	document.body.replaceChildren();
});

// The buttons of an example, mounted in a region with the given inline style. A fresh region each time: a value
// that changes on a mounted button would be read in the middle of its transition.
function mount(markup, style = "") {
	const region = document.body.appendChild(document.createElement("div"));
	region.style.cssText = style;
	region.innerHTML = markup;
	return [...region.querySelectorAll("button")];
}

// The colour that a token has where an element is.
function colour(element, token) {
	const probe = element.parentElement.appendChild(document.createElement("i"));
	probe.style.color = `var(${token})`;
	const value = getComputedStyle(probe).color;
	probe.remove();
	return value;
}

function look(button) {
	const { borderStartStartRadius, backgroundColor, color, borderBlockStartColor } = getComputedStyle(button);
	return { radius: borderStartStartRadius, fill: backgroundColor, label: color, frame: borderBlockStartColor };
}

test("the primary keeps a frame in the ink of the page, in both schemes", async () => {
	for (const colorScheme of ["light", "dark"]) {
		await commands.emulateMedia({ colorScheme });
		const [primary] = mount(variantsExample);

		expect(getComputedStyle(primary).borderBlockStartStyle, colorScheme).toBe("solid");
		expect(look(primary).frame, colorScheme).toBe(colour(primary, "--m-text"));
		expect(look(primary).fill, colorScheme).toBe(colour(primary, "--m-accent"));
		expect(look(primary).label, colorScheme).toBe(colour(primary, "--m-on-accent"));
	}
	await commands.emulateMedia({ colorScheme: null });
});

test("a token restyles every component, and one with button in its name only the buttons", () => {
	const theme = "--m-radius: 6px; --m-accent: rgb(1, 1, 1); --m-on-accent: rgb(2, 2, 2); --m-text: rgb(3, 3, 3)";
	const own =
		"--m-button-radius: 2px; --m-button-accent: rgb(4, 4, 4); --m-button-on-accent: rgb(5, 5, 5); --m-button-text: rgb(6, 6, 6)";
	const [themed] = mount(variantsExample, theme);
	const [owned] = mount(variantsExample, `${theme}; ${own}`);

	expect(look(themed)).toEqual({ radius: "6px", fill: "rgb(1, 1, 1)", label: "rgb(2, 2, 2)", frame: "rgb(3, 3, 3)" });
	expect(look(owned)).toEqual({ radius: "2px", fill: "rgb(4, 4, 4)", label: "rgb(5, 5, 5)", frame: "rgb(6, 6, 6)" });
});

test("a disabled button is told apart by its frame, not only by its colour", () => {
	const [plain] = mount(plainExample);
	const [, disabled] = mount(variantsExample);

	expect(getComputedStyle(plain).borderBlockStartStyle).toBe("solid");
	expect(getComputedStyle(disabled).borderBlockStartStyle).toBe("dashed");
	expect(getComputedStyle(disabled).cursor).toBe("default");
});

test("a state arrives at once and leaves in the time of --m-motion, or of --m-button-motion", async () => {
	const [plain] = mount(plainExample);
	const [slow] = mount(plainExample, "--m-button-motion: 1s");

	expect(getComputedStyle(plain).transitionDuration).toBe("0.2s");
	expect(getComputedStyle(slow).transitionDuration).toBe("1s");
	await userEvent.hover(plain);
	expect(getComputedStyle(plain).transitionDuration).toBe("0s");
	await userEvent.unhover(plain);
	expect(getComputedStyle(plain).transitionDuration).toBe("0.2s");
});
