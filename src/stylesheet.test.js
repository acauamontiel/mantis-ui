import { expect, test } from "vitest";
import stylesheet from "./mantis-ui.css?raw";
import { reference } from "./reference.js";

// The rules of docs/spec.md (U6, U8, U9 and "For speed") that a stylesheet can break without any test of a
// component noticing. The text is parsed by the browser, so what is checked is what the browser understood.

const pages = import.meta.glob("./*/*.md", { query: "?raw", import: "default", eager: true });
const roots = Object.values(pages).map((page) => reference(page).root);

const MOTION_SAFE = /prefers-reduced-motion:\s*no-preference/;
const VIEWPORT = /\b(width|height|aspect-ratio|orientation)\b/;
const SIDE = /(^|-)(left|right|top|bottom)(-|$)/;
// What a transition may change without making the browser lay the page out again.
const CHEAP =
	/^(none|opacity|transform|translate|scale|rotate|filter|backdrop-filter|box-shadow|visibility|display|overlay|background|[a-z-]*color)$/;

// The scale is read as it is. A role is read through the component's own name: var(--m-tabs-radius, var(--m-radius)).
const SCALE = /^--m-space-\d+$/;
const SCOPED = /var\(\s*(--m-[\w-]+)\s*,\s*var\(\s*(--m-[\w-]+)\s*\)\s*\)/g;

// A rule by its selector or its at-rule prelude: what comes before its braces.
const label = (rule) => rule.cssText.split("{")[0].trim();

// The properties a transition names. The shorthand is read as written, property first: a var() in it hides the
// longhands from the CSSOM, and an entry with no property means all.
const transitioned = (name, value) =>
	name === "transition" || name === "transition-property"
		? value.split(/,\s*(?![^(]*\))/).map((entry) => /^[a-z-]+(?= |$)/.exec(entry)?.[0] ?? "all")
		: [];

// Every declaration of a rule and of the rules nested in it, as written, with the media queries around it.
function* declarations(rule, media = []) {
	const around = rule instanceof CSSMediaRule ? [...media, rule.conditionText] : media;
	for (const declaration of rule.style?.cssText.split(/;\s*/) ?? []) {
		const colon = declaration.indexOf(":");
		if (colon > 0)
			yield {
				name: declaration.slice(0, colon).trim(),
				value: declaration.slice(colon + 1).trim(),
				media: around,
			};
	}
	for (const inner of rule.cssRules ?? []) yield* declarations(inner, around);
}

function* mediaQueries(rule) {
	if (rule instanceof CSSMediaRule) yield rule.conditionText;
	for (const inner of rule.cssRules ?? []) yield* mediaQueries(inner);
}

function blockProblems(block, tokens) {
	const root = block.selectorText;
	const own = `--${root.replace(/^\./, "")}-`;
	const found = [];
	const local = [...declarations(block)].map(({ name }) => name).filter((name) => name.startsWith("--"));
	for (const { name, value, media } of declarations(block)) {
		const direct = value.replace(SCOPED, (read, scoped, role) =>
			scoped === own + role.slice(4) && tokens.has(role) && !SCALE.test(role) ? "" : read,
		);
		for (const [, token] of direct.matchAll(/var\(\s*(--[\w-]+)/g)) {
			if (local.includes(token) || (SCALE.test(token) && tokens.has(token))) continue;
			found.push(
				tokens.has(token)
					? `${root}: var(${token}) is read directly. Write var(${own}${token.slice(4)}, var(${token})): ` +
							"a page can then set it for this component alone."
					: `${root}: var(${token}) is not declared in the base layer or in the block.`,
			);
		}
		if (name.startsWith("--") && !name.startsWith("--m-"))
			found.push(`${root}: ${name} is not a token name. Custom properties start with --m-.`);
		if (value.includes("!important"))
			found.push(`${root}: !important on ${name}. Inside a layer it would beat the page's own CSS.`);
		if (!name.startsWith("--") && SIDE.test(name))
			found.push(`${root}: ${name} is a physical direction. Use the logical property, such as margin-inline-start.`);
		if (/^(text-align|float|clear)$/.test(name) && /\b(left|right)\b/.test(value))
			found.push(`${root}: ${name}: ${value} is a physical direction. Use start or end.`);
		if (/^(transition|animation)/.test(name)) {
			if (!media.some((query) => MOTION_SAFE.test(query)))
				found.push(`${root}: ${name} outside @media (prefers-reduced-motion: no-preference).`);
			for (const property of transitioned(name, value)) {
				if (property === "all") found.push(`${root}: transition of all. Name the properties.`);
				else if (!CHEAP.test(property))
					found.push(
						`${root}: transition of ${property}. Only opacity, transforms, colours, shadows and filters change without layout.`,
					);
			}
		}
	}
	for (const query of mediaQueries(block))
		if (VIEWPORT.test(query))
			found.push(`${root}: @media ${query} reads the viewport. A component adapts to its container: use @container.`);
	return found;
}

// What is wrong in a stylesheet, one line each. `documented` holds the root of every component with a reference page.
function problems(text, documented) {
	const sheet = new CSSStyleSheet();
	sheet.replaceSync(text);
	const found = [];
	const tokens = new Set();
	const blocks = [];
	if (sheet.cssRules[0]?.cssText !== "@layer mantis.base, mantis.components;")
		found.push(
			'The stylesheet must start with "@layer mantis.base, mantis.components;": it fixes the order of the layers.',
		);
	for (const rule of sheet.cssRules) {
		if (rule instanceof CSSLayerStatementRule) continue;
		if (rule instanceof CSSLayerBlockRule && rule.name === "mantis.base") {
			for (const { name, value } of declarations(rule)) {
				if (name.startsWith("--m-")) tokens.add(name);
				else if (name.startsWith("--")) found.push(`${name} is not a token name. Custom properties start with --m-.`);
				if (value.includes("!important")) found.push(`!important on ${name} in the base layer. Remove it.`);
			}
		} else if (rule instanceof CSSLayerBlockRule && rule.name === "mantis.components") blocks.push(...rule.cssRules);
		else found.push(`${label(rule)} is outside the layers. Move it into @layer mantis.components.`);
	}
	const seen = new Set();
	for (const block of blocks) {
		const root = block.selectorText;
		if (!(block instanceof CSSStyleRule))
			found.push(`${label(block)} is not a component block. The components layer holds one style rule per component.`);
		else if (!documented.includes(root))
			found.push(`${root} has no reference page. A block starts from the root of a documented component.`);
		else if (seen.has(root)) found.push(`${root} has more than one block. Merge them.`);
		else found.push(...blockProblems(block, tokens));
		seen.add(root);
	}
	return [...new Set(found)].sort();
}

test("the stylesheet keeps the rules of the spec", () => {
	expect(problems(stylesheet, roots)).toEqual([]);
});

test("every broken rule is reported with its fix", () => {
	const faulty = `
		@layer mantis.base {
			:root { --m-space-1: 0.25rem; --m-accent: red; --gap: 1rem; color: black !important; }
		}
		@layer mantis.components {
			m-known {
				--m-known-size: 2rem;
				--size: 1rem;
				margin-left: var(--m-space-9);
				padding: var(--m-space-1) var(--m-known-size);
				outline-color: var(--m-known-accent, var(--m-accent));
				border-color: var(--m-accent);
				background: var(--m-other-accent, var(--m-accent));
				color: red !important;
				text-align: left;
				transition: opacity 1s;
				@media (prefers-reduced-motion: no-preference) {
					transition: opacity 1s, block-size 1s;
					& > i { transition: var(--m-space-1) cubic-bezier(0.2, 0, 0, 1); }
				}
				@media (min-width: 40rem) { display: grid; }
			}
			m-known { display: block; }
			.m-unknown { display: block; }
			@keyframes spin { to { rotate: 1turn; } }
		}
		m-known { display: none; }`;

	expect(problems(faulty, ["m-known"])).toEqual(
		[
			'The stylesheet must start with "@layer mantis.base, mantis.components;": it fixes the order of the layers.',
			"--gap is not a token name. Custom properties start with --m-.",
			"!important on color in the base layer. Remove it.",
			"m-known is outside the layers. Move it into @layer mantis.components.",
			"m-known: --size is not a token name. Custom properties start with --m-.",
			"m-known: var(--m-space-9) is not declared in the base layer or in the block.",
			"m-known: var(--m-other-accent) is not declared in the base layer or in the block.",
			"m-known: var(--m-accent) is read directly. Write var(--m-known-accent, var(--m-accent)): a page can then set it for this component alone.",
			"m-known: margin-left is a physical direction. Use the logical property, such as margin-inline-start.",
			"m-known: !important on color. Inside a layer it would beat the page's own CSS.",
			"m-known: text-align: left is a physical direction. Use start or end.",
			"m-known: transition outside @media (prefers-reduced-motion: no-preference).",
			"m-known: transition of block-size. Only opacity, transforms, colours, shadows and filters change without layout.",
			"m-known: transition of all. Name the properties.",
			"m-known: @media (min-width: 40rem) reads the viewport. A component adapts to its container: use @container.",
			"m-known has more than one block. Merge them.",
			".m-unknown has no reference page. A block starts from the root of a documented component.",
			"@keyframes spin is not a component block. The components layer holds one style rule per component.",
		].sort(),
	);
});
