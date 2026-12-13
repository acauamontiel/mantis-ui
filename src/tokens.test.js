import { afterEach, expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import index from "../docs/components.md?raw";
import stylesheet from "./mantis-ui.css?raw";

// The tokens of the base layer (docs/spec.md, U9). The table in docs/components.md is their contract, and the
// page and the focus ring take their colours from them.

document.head.appendChild(document.createElement("style")).textContent = stylesheet;

afterEach(() => {
	document.body.replaceChildren();
});

// What the Tokens table and the base layer disagree about, one line each.
function mismatches(docs, css) {
	const section = docs.split(/^## /m).find((part) => part.startsWith("Tokens\n")) ?? "";
	const rows = section.split("\n").filter((line) => line.startsWith("|"));
	const listed = [...rows.join("\n").matchAll(/`(--m-[\w-]+)`/g)].map((match) => match[1]);
	const sheet = new CSSStyleSheet();
	sheet.replaceSync(css);
	const base = [...sheet.cssRules].find((rule) => rule.name === "mantis.base");
	const declared = [...(base?.cssRules ?? [])]
		.flatMap((rule) => [...(rule.style ?? [])])
		.filter((name) => name.startsWith("--"));
	return [
		...declared
			.filter((name) => !listed.includes(name))
			.map((name) => `${name} is declared in the base layer but not in the Tokens table of docs/components.md.`),
		...listed
			.filter((name) => !declared.includes(name))
			.map((name) => `${name} is in the Tokens table of docs/components.md, but the base layer does not declare it.`),
	];
}

test("the base layer declares the tokens that docs/components.md lists, and no other", () => {
	expect(mismatches(index, stylesheet)).toEqual([]);
});

test("a token missing from the table or from the base layer is reported", () => {
	const docs = "## Tokens\n\n| Token |\n|---|\n| `--m-text` |\n| `--m-glow` |\n\nProse may name `--m-tabs-radius`.\n";
	const css = "@layer mantis.base { :root { --m-text: black; --m-hidden: red; } }";

	expect(mismatches(docs, css)).toEqual([
		"--m-hidden is declared in the base layer but not in the Tokens table of docs/components.md.",
		"--m-glow is in the Tokens table of docs/components.md, but the base layer does not declare it.",
	]);
});

test("the page is painted with the surface and the ink, which differ between the schemes", async () => {
	const probe = document.body.appendChild(document.createElement("div"));
	probe.style.cssText = "background: var(--m-surface); color: var(--m-text)";
	const seen = {};
	for (const colorScheme of ["light", "dark"]) {
		await commands.emulateMedia({ colorScheme });
		const page = getComputedStyle(document.documentElement);
		const token = getComputedStyle(probe);

		expect(page.backgroundColor, colorScheme).toBe(token.backgroundColor);
		expect(page.color, colorScheme).toBe(token.color);
		seen[colorScheme] = { surface: page.backgroundColor, ink: page.color };
	}
	await commands.emulateMedia({ colorScheme: null });

	expect(seen.dark.surface).not.toBe(seen.light.surface);
	expect(seen.dark.ink).not.toBe(seen.light.ink);
});

test("the focus ring is drawn in the ink of the region the element is in", async () => {
	document.body.innerHTML =
		'<button type="button">Before</button><div style="--m-text: rgb(1, 2, 3)"><button type="button">Inside</button></div>';
	const [before, inside] = document.querySelectorAll("button");
	before.focus();
	await userEvent.tab();

	expect(document.activeElement).toBe(inside);
	expect(getComputedStyle(inside).outlineStyle).toBe("solid");
	expect(getComputedStyle(inside).outlineColor).toBe("rgb(1, 2, 3)");
});
