import { afterEach, expect, test } from "vitest";
import { commands, userEvent } from "vitest/browser";
import sidecar from "../.impeccable/design.json?raw";
import design from "../DESIGN.md?raw";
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

// What DESIGN.md and its sidecar say of a token that the base layer does not, one line each. Nobody compares
// their prose, or the copies of the components' CSS in the sidecar.
function drift(record, json, css) {
	const sheet = new CSSStyleSheet();
	sheet.replaceSync(css);
	const root = [...sheet.cssRules].find((rule) => rule.name === "mantis.base").cssRules[0].style;
	const token = (name) => root.getPropertyValue(name).trim();
	const scheme = (name, part) => /^light-dark\((.*\)), (.*)\)$/.exec(token(name))?.[part];
	const colors = {
		surface: scheme("--m-surface", 1),
		"surface-dark": scheme("--m-surface", 2),
		text: scheme("--m-text", 1),
		"text-dark": scheme("--m-text", 2),
		accent: token("--m-accent"),
		"on-accent": token("--m-on-accent"),
	};
	const expected = { "rounded.radius": token("--m-radius") };
	for (const [name, value] of Object.entries(colors)) expected[`colors.${name}`] = value;
	for (let step = 1; step <= 5; step++) expected[`spacing.${step}`] = token(`--m-space-${step}`);
	const written = {};
	let section = "";
	for (const line of record.split("---")[1].split("\n")) {
		section = /^([\w-]+):$/.exec(line)?.[1] ?? section;
		const entry = /^ {2}"?([\w-]+)"?: "(.*)"$/.exec(line);
		if (entry) written[`${section}.${entry[1]}`] = entry[2];
	}
	const { colorMeta, motion } = JSON.parse(json).extensions;
	const say = (file, name, found, value) =>
		`${file} has ${name}: ${found}, but the base layer has ${value}. Copy the stylesheet's value.`;
	return [
		...Object.entries(expected)
			.filter(([name, value]) => written[name] !== value)
			.map(([name, value]) => say("DESIGN.md", name, written[name], value)),
		...Object.entries(colors)
			.filter(([name, value]) => colorMeta[name]?.canonical !== value)
			.map(([name, value]) => say(".impeccable/design.json", name, colorMeta[name]?.canonical, value)),
		...motion
			.filter(({ name, value }) => token(name) !== value)
			.map(({ name, value }) => say(".impeccable/design.json", name, value, token(name))),
	];
}

test("DESIGN.md and its sidecar give the tokens the values of the base layer", () => {
	expect(drift(design, sidecar, stylesheet)).toEqual([]);
});

test("a value of the design record that the base layer does not have is reported", () => {
	const record = design.replace(/^ {2}accent: ".*"$/m, '  accent: "red"').replace(/^ {2}"3": ".*"$/m, '  "3": "9rem"');
	const json = JSON.parse(sidecar);
	json.extensions.colorMeta.text.canonical = "red";
	json.extensions.motion[0].value = "9s";

	expect(drift(record, JSON.stringify(json), stylesheet)).toEqual([
		expect.stringMatching(/^DESIGN\.md has colors\.accent: red, but the base layer has oklch\(.+\)\. Copy/),
		expect.stringMatching(/^DESIGN\.md has spacing\.3: 9rem, but the base layer has 0\.75rem\. Copy/),
		expect.stringMatching(/^\.impeccable\/design\.json has text: red, but the base layer has oklch\(.+\)\. Copy/),
		expect.stringMatching(/^\.impeccable\/design\.json has --m-motion: 9s, but the base layer has 200ms\. Copy/),
	]);
});
