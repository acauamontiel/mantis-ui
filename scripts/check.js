// The single verification command: runs every step in order and stops at the first failure.
// Usage: node scripts/check.js [--full]
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { stripVTControlCharacters } from "node:util";
import { gzipSync } from "node:zlib";

/** Limits enforced by this script. They change only with the maintainer's approval. */
const BUDGET = {
	checkMs: 10_000,
	moduleBytes: 1500,
	stylesheetBytes: 14_000,
	blockLines: 60,
	pageLines: 60,
	docLineWidth: 120,
};

/** What a component module may not do, so that an element starts without making the browser lay the page out. */
const LAYOUT_READ =
	/\b(getBoundingClientRect|getClientRects|getComputedStyle|(offset|client|scroll)(Width|Height|Top|Left)|innerText)\b/;
const IMPORT = /\b(?:from|import)\s*\(?\s*["']([^"']+)["']/g;

/** Failure output is cut here so one broken step cannot flood the reader's context. */
const MAX_FAILURE_LINES = 60;

const full = process.argv.includes("--full");
const BROWSERS = full ? ["chromium", "firefox", "webkit"] : ["chromium"];

/** A tool that runs longer than this is killed: code under test that loops forever must not hang the check. */
const STEP_TIMEOUT_MS = full ? 120_000 : 30_000;
process.chdir(fileURLToPath(new URL("..", import.meta.url)));

/** A component is a folder in src/: its reference page and, when it has behaviour, its module. */
const COMPONENTS = readdirSync("src", { withFileTypes: true })
	.filter((entry) => entry.isDirectory())
	.map((entry) => entry.name);

/** Files an agent reads on every task, besides one reference page per component. The list has a line for each. */
const DOCS = [
	{ path: "AGENTS.md", maxLines: 60 },
	{ path: "docs/components.md", maxLines: 71 + COMPONENTS.length },
];

// Every step returns { ok, detail, output, hint }: `detail` is printed when it passes, `output` and `hint` when it fails.

function exec(command, args) {
	const result = spawnSync(command, args, { encoding: "utf8", timeout: STEP_TIMEOUT_MS, killSignal: "SIGKILL" });
	if (result.error?.code === "ETIMEDOUT") {
		const seconds = STEP_TIMEOUT_MS / 1000;
		return {
			ok: false,
			output: `${command} was stopped after ${seconds} s. The code under test probably loops forever.`,
		};
	}
	if (result.error)
		return { ok: false, output: `Cannot run ${command}: ${result.error.message}. Run \`npm ci\` first.` };
	// Colour codes cost far more tokens than the text they decorate, and some tools emit them even into a pipe.
	return { ok: result.status === 0, output: stripVTControlCharacters(`${result.stdout}${result.stderr}`).trim() };
}

function lint() {
	// `ci` never writes. It checks lint rules and formatting; warnings fail, informational notes stay hidden.
	const result = exec("node_modules/.bin/biome", [
		"ci",
		"--error-on-warnings",
		"--diagnostic-level=warn",
		"--max-diagnostics=5",
	]);
	return {
		ok: result.ok,
		detail: `${/Checked (\d+) files?/.exec(result.output)?.[1] ?? "?"} files`,
		output: result.output,
		hint: "`npm run fix` applies formatting and safe fixes; fix the rest by hand. Never disable a rule.",
	};
}

function test() {
	const result = exec("node_modules/.bin/vitest", ["run", ...BROWSERS.map((browser) => `--project=${browser}`)]);
	return {
		ok: result.ok,
		detail: `${/Tests\s+(\d+) passed/.exec(result.output)?.[1] ?? "?"} passed on ${BROWSERS.join(", ")}`,
		output: result.output,
		hint: "Fix the code or the test. Never skip, weaken or delete a test to pass. A missing browser is installed with `npx playwright install`.",
	};
}

/** What a page with no build downloads: the file as written, compressed. */
const written = (path) => gzipSync(readFileSync(path), { level: 9 }).length;

/** The line count of each component's block: a rule one tab deep inside the components layer. */
function blockLines(css) {
	const counts = new Map();
	let inside = false;
	let name = null;
	for (const line of css.split("\n")) {
		if (line.startsWith("@layer mantis.components {")) inside = true;
		else if (line === "}") inside = false;
		else if (inside && name === null && /^\t\S.* \{$/.test(line)) name = line.slice(1, -2);
		if (name !== null) counts.set(name, (counts.get(name) ?? 0) + 1);
		if (line === "\t}") name = null;
	}
	return counts;
}

function size() {
	const problems = [];
	const manifest = JSON.parse(readFileSync("package.json", "utf8"));
	const peers = Object.entries(manifest.peerDependencies ?? {});
	const pin = /^github:acauamontiel\/mantis-js#([0-9a-f]{40})$/.exec(peers[0]?.[1])?.[1];
	if (manifest.dependencies !== undefined) problems.push('package.json has a "dependencies" field.');
	if (peers.length !== 1 || peers[0][0] !== "mantis-js" || !pin)
		problems.push("peerDependencies must hold only mantis-js, as github:acauamontiel/mantis-js#<full commit id>.");

	let largest = { bytes: 0 };
	for (const name of COMPONENTS) {
		const path = `src/${name}/${name}.js`;
		if (!existsSync(path)) continue;
		const source = readFileSync(path, "utf8");
		const bytes = written(path);
		if (bytes > largest.bytes) largest = { name, bytes };
		if (bytes > BUDGET.moduleBytes) problems.push(`${path} is ${bytes} bytes; the budget is ${BUDGET.moduleBytes}.`);
		const read = LAYOUT_READ.exec(source)?.[0];
		if (read) problems.push(`${path} uses ${read}. A component module reads no layout: stop and ask.`);
		for (const [, specifier] of source.matchAll(IMPORT))
			if (specifier !== "mantis-js")
				problems.push(
					`${path} imports ${specifier}. A component module imports only mantis-js, which the page preloads.`,
				);
	}

	const stylesheet = written("src/mantis-ui.css");
	if (stylesheet > BUDGET.stylesheetBytes)
		problems.push(`src/mantis-ui.css is ${stylesheet} bytes; the budget is ${BUDGET.stylesheetBytes}.`);
	let longest = { lines: 0 };
	for (const [name, lines] of blockLines(readFileSync("src/mantis-ui.css", "utf8"))) {
		if (lines > longest.lines) longest = { name, lines };
		if (lines > BUDGET.blockLines)
			problems.push(`The block of ${name} has ${lines} lines; the budget is ${BUDGET.blockLines}.`);
	}
	return {
		ok: problems.length === 0,
		detail:
			`largest module ${largest.name}.js ${largest.bytes} of ${BUDGET.moduleBytes} bytes, ` +
			`stylesheet ${stylesheet} of ${BUDGET.stylesheetBytes}, ` +
			`longest block ${longest.name} ${longest.lines} of ${BUDGET.blockLines} lines`,
		output: problems.join("\n"),
		hint: "Sizes count the file as written, gzip -9: what a page with no build downloads. Shorten the code. Never raise a budget; report the measured number instead.",
	};
}

function context() {
	const problems = [];
	const details = [];
	let longest = { lines: 0 };
	const pages = COMPONENTS.map((name) => ({ path: `src/${name}/${name}.md`, maxLines: BUDGET.pageLines, name }));
	for (const doc of [...DOCS, ...pages]) {
		if (!existsSync(doc.path)) {
			problems.push(`${doc.path} is missing${doc.name ? ": every component has a reference page" : ""}.`);
			continue;
		}
		const lines = readFileSync(doc.path, "utf8").trimEnd().split("\n");
		const wide = lines.findIndex((line) => line.length > BUDGET.docLineWidth);
		if (lines.length > doc.maxLines)
			problems.push(`${doc.path} has ${lines.length} lines; the budget is ${doc.maxLines}.`);
		if (wide !== -1) problems.push(`${doc.path}:${wide + 1} is wider than ${BUDGET.docLineWidth} characters.`);
		if (!doc.name) details.push(`${doc.path} ${lines.length} of ${doc.maxLines} lines`);
		else if (lines.length > longest.lines) longest = { name: doc.name, lines: lines.length };
	}
	details.push(`longest page ${longest.name}.md ${longest.lines} of ${BUDGET.pageLines}`);
	return {
		ok: problems.length === 0,
		detail: details.join(", "),
		output: problems.join("\n"),
		hint: "An agent reads these files on every task, so every line costs tokens. Shorten the text. Never raise a budget; report the measured number instead.",
	};
}

const steps = [
	{ name: "lint", run: lint },
	{ name: "test", run: test },
	{ name: "size", run: size },
	{ name: "context", run: context },
];

function report(name, status, ms, detail) {
	console.log(`${name.padEnd(10)}${status.padEnd(6)}${(ms / 1000).toFixed(2).padStart(5)}s  ${detail}`.trimEnd());
}

function reportFailure(outcome) {
	const lines = outcome.output.split("\n");
	console.log(lines.slice(0, MAX_FAILURE_LINES).join("\n"));
	if (lines.length > MAX_FAILURE_LINES) console.log(`... ${lines.length - MAX_FAILURE_LINES} more lines not shown`);
	console.log(`Fix: ${outcome.hint}`);
}

async function main() {
	const started = performance.now();
	for (const step of steps) {
		const stepStarted = performance.now();
		const outcome = await step.run();
		const elapsed = performance.now() - stepStarted;
		if (!outcome.ok) {
			report(step.name, "FAIL", elapsed, "");
			reportFailure(outcome);
			return 1;
		}
		report(step.name, "ok", elapsed, outcome.detail);
	}
	const total = performance.now() - started;
	const overBudget = !full && total > BUDGET.checkMs;
	report(
		"check",
		overBudget ? "FAIL" : "ok",
		total,
		`budget ${BUDGET.checkMs / 1000}s${full ? ", not enforced with --full" : ""}`,
	);
	if (overBudget)
		console.log("Fix: find the slow step above. Never raise the time budget; report the measured time instead.");
	return overBudget ? 1 : 0;
}

process.exitCode = await main();
