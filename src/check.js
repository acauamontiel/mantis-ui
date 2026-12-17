// The page check: what a document gets wrong about the library's markup, one line for each fault with its fix.
// It takes the contracts from where the tests take them, the reference pages that docs/components.md lists.
import { listed, reference } from "./reference.js";

// The attributes any element takes. On an element of the library, a plain attribute outside them is meant as an option.
const GLOBAL = new RegExp(
	"^(accesskey|autocapitalize|autocorrect|autofocus|class|contenteditable|dir|draggable|enterkeyhint|exportparts|" +
		"hidden|id|inert|inputmode|is|item[a-z]+|lang|nonce|on[a-z]+|part|popover|role|slot|spellcheck|style|tabindex|" +
		"title|translate|virtualkeyboardpolicy|writingsuggestions)$",
);

// The opening tag of an element, as the page wrote it.
const tag = ({ localName, attributes }) =>
	`<${localName}${[...attributes].map(({ name, value }) => ` ${name}="${value}"`).join("")}>`;

async function read(path) {
	const url = new URL(path, import.meta.url);
	const response = await fetch(url).catch(() => ({ status: "no answer" }));
	if (!response.ok)
		throw new Error(
			`[mantis-ui] check() could not read ${url.pathname} (${response.status}). ` +
				"Serve the docs/ and src/ folders of the package as they are.",
		);
	return response.text();
}

export async function check(document) {
	const view = document?.defaultView;
	if (!view)
		throw new Error(
			`[mantis-ui] check() got ${document}, not the document of an open page. Call check(document) in the page.`,
		);
	const pages = await Promise.all(listed(await read("../docs/components.md")).map((path) => read(`../${path}`)));
	const contracts = new Map(pages.map(reference).map((contract) => [contract.name, contract]));
	const names = [...contracts.keys()].join(", ");
	const found = new Set();
	let used = false;

	// The elements that carry a component in the examples of its reference page, the smallest example first.
	const hosts = new Map();
	const shown = (contract) => {
		if (!hosts.has(contract)) {
			const template = document.createElement("template");
			template.innerHTML = contract.examples.join("");
			hosts.set(contract, [...template.content.querySelectorAll(contract.root)]);
		}
		return hosts.get(contract);
	};
	const sample = (contract) => tag(shown(contract)[0]);
	// What every example of a class holds inside the tag it is on, in any reference page, as selectors:
	// input[type="checkbox"][role="switch"].
	const every = document.createElement("template");
	every.innerHTML = pages.flatMap((page) => reference(page).examples).join("");
	const mark = (element) =>
		element.localName +
		["type", "role"]
			.filter((name) => element.hasAttribute(name))
			.map((name) => `[${name}="${element.getAttribute(name)}"]`)
			.join("");
	const held = (contract, name) => {
		const [first = [], ...rest] = [...every.content.querySelectorAll(contract.root)]
			.filter((host) => host.localName === name)
			.map((host) => [...host.querySelectorAll("*")].map(mark));
		return [...new Set(first)].filter((selector) => rest.every((marks) => marks.includes(selector)));
	};

	// owner: the element of the library that reads the data-ref of this element, when one does.
	const visit = (element, owner) => {
		const name = element.localName;
		const known = contracts.get(name);
		const own = [];
		if (name.startsWith("m-")) {
			if (known?.module) {
				own.push(known);
				if (!view.customElements.get(name))
					found.add(
						`<${name}> is not defined: its module was not imported. ` +
							`Add import "${known.module}"; to a module script of the page.`,
					);
			} else if (known) found.add(`<${name}> is a class of mantis-ui, not an element. Write ${sample(known)}.`);
			else if (!view.customElements.get(name))
				found.add(
					`<${name}> is not in mantis-ui, which has ${names}. ` +
						"Use one of them, or define your own element under another prefix.",
				);
			used ||= !!known;
		}
		for (const token of element.classList) {
			if (!/^m-[a-z]/.test(token)) continue;
			const contract = contracts.get(token);
			if (contract && !contract.module) {
				own.push(contract);
				const takes = [...new Set(shown(contract).map((host) => `<${host.localName}>`))];
				if (!takes.includes(`<${name}>`))
					found.add(
						`${tag(element)}: ${token} goes on ${takes.join(" or ")}, not on <${name}>. Write ${sample(contract)}.`,
					);
				for (const selector of held(contract, name))
					if (!element.querySelector(selector))
						found.add(
							`${tag(element)}: ${token} holds <${selector.replace(/[[\]]+/g, " ").trim()}>, and none is inside. ` +
								`Write it as the reference page of ${token} shows.`,
						);
			} else if (contract) found.add(`class="${token}" is an element of mantis-ui, not a class. Write <${token}>.`);
			else
				found.add(
					`class="${token}" is not in mantis-ui, which has ${names}. ` +
						"Use one of them, or name your own class without the m- prefix.",
				);
			used ||= !!contract;
		}
		for (const { name: component, module, options } of own)
			for (const { name: attribute, value } of element.attributes) {
				const values = Object.hasOwn(options, attribute) ? options[attribute] : null;
				const twin = attribute.startsWith("data-") ? attribute.slice(5) : `data-${attribute}`;
				if (values?.length && !values.includes(value))
					found.add(
						`${tag(element)}: ${attribute} takes ${values.map((item) => `"${item}"`).join(" or ")}, not "${value}". ` +
							"Fix the value, or remove the attribute.",
					);
				else if (!values && Object.hasOwn(options, twin))
					found.add(`${tag(element)}: ${component} reads ${twin}, not ${attribute}. Rename the attribute.`);
				else if (!values && module && /^[a-z]+$/.test(attribute) && !GLOBAL.test(attribute))
					found.add(
						`${tag(element)}: ${attribute} is not an option of ${component}, ` +
							`which has ${Object.keys(options).join(", ") || "none"}. Remove the attribute.`,
					);
			}
		const part = element.getAttribute("data-ref");
		if (owner && part !== null && !owner.parts.includes(part))
			found.add(
				`${tag(element)}: ${part} is not a part of ${owner.name}, which has ${owner.parts.join(", ")}. ` +
					"Rename it, or move what is the page's into a custom element of the page.",
			);
		// As in the core's ref(): what is inside a custom element belongs to it, and a template is read like its parent.
		const inside = name.includes("-") ? known?.module && known : owner;
		const { children } = element instanceof view.HTMLTemplateElement ? element.content : element;
		for (const child of children) visit(child, inside);
	};
	for (const child of document.children) visit(child);

	const linked = view.getComputedStyle(document.documentElement).getPropertyValue("--m-space-1");
	const href = new URL("./mantis-ui.css", import.meta.url).pathname;
	return [
		...(used && !linked
			? [`The stylesheet of mantis-ui is not loaded. Add <link rel="stylesheet" href="${href}" /> to <head>.`]
			: []),
		...found,
	];
}
