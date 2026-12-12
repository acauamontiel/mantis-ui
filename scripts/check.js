// The single verification command: runs every step in order and stops at the first failure.
// Usage: node scripts/check.js [--full]
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { stripVTControlCharacters } from "node:util";

/** Limits enforced by this script. They change only with the maintainer's approval. */
const BUDGET = { checkMs: 10_000 };

/** Failure output is cut here so one broken step cannot flood the reader's context. */
const MAX_FAILURE_LINES = 60;

const full = process.argv.includes("--full");
const BROWSERS = full ? ["chromium", "firefox", "webkit"] : ["chromium"];

/** A tool that runs longer than this is killed: code under test that loops forever must not hang the check. */
const STEP_TIMEOUT_MS = full ? 120_000 : 30_000;
process.chdir(fileURLToPath(new URL("..", import.meta.url)));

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

function size() {
	const manifest = JSON.parse(readFileSync("package.json", "utf8"));
	const peers = Object.entries(manifest.peerDependencies ?? {});
	const pin = /^github:acauamontiel\/mantis-js#([0-9a-f]{40})$/.exec(peers[0]?.[1])?.[1];

	const problems = [];
	if (manifest.dependencies !== undefined) problems.push('package.json has a "dependencies" field.');
	if (peers.length !== 1 || peers[0][0] !== "mantis-js" || !pin)
		problems.push("peerDependencies must hold only mantis-js, as github:acauamontiel/mantis-js#<full commit id>.");
	return {
		ok: problems.length === 0,
		detail: `core pinned at ${pin?.slice(0, 7)}`,
		output: problems.join("\n"),
		hint: "The core is the only runtime dependency: a peer, pinned by full commit id so that npm needs no git.",
	};
}

const steps = [
	{ name: "lint", run: lint },
	{ name: "test", run: test },
	{ name: "size", run: size },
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
