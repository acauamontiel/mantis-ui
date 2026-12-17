// Reads a reference page (src/<name>/<name>.md), which is the contract of a component. The tests, the gallery and
// the page check (check.js) take what they know about a component from here, so that a page cannot say one thing
// and the library another. It ships because check.js imports it: it is not part of the library's API.

const quoted = (text) => [...text.matchAll(/`([^`]+)`/g)].map((match) => match[1]);

// The rows of the table under "## heading", each an array of its cells. A page without that section has none.
function rows(page, heading) {
	const section = page.split(/^## /m).find((part) => part.startsWith(`${heading}\n`)) ?? "";
	return section
		.split("\n")
		.filter((line) => line.startsWith("|"))
		.slice(2)
		.map((line) => line.split("|").slice(1, -1));
}

export function reference(page) {
	const name = /^# (m-[a-z-]+)$/m.exec(page)?.[1];
	const module = /`(mantis-ui\/[\w/-]+\.js)`/.exec(page)?.[1] ?? null;
	return {
		name,
		// The module a page imports for the component, or null when the component has no behaviour to add.
		module,
		// What every selector of the component starts from: its tag when it has a module, otherwise its class.
		root: module ? name : `.${name}`,
		// The `html` blocks, in order. The first is the smallest valid markup.
		examples: [...page.matchAll(/```html\n([\s\S]*?)```/g)].map((match) => match[1]),
		// The names a page gives with data-ref.
		parts: rows(page, "Parts").map(([part]) => quoted(part)[0]),
		// The tokens of its own that the page names, such as --m-tabs-radius: the roles its block reads.
		tokens: [...new Set([...page.matchAll(new RegExp(`\`(--${name}-[\\w-]+)\``, "g"))].map((match) => match[1]))],
		// Each option attribute with its closed list of values: { activation: ["manual"] }.
		options: Object.fromEntries(
			rows(page, "Options").map(([attribute, values]) => [quoted(attribute)[0], quoted(values)]),
		),
	};
}

// The reference pages that docs/components.md links to, as paths from the repository root.
export const listed = (index) => [...index.matchAll(/\]\(\.\.\/(src\/[\w/-]+\.md)\)/g)].map((match) => match[1]);
