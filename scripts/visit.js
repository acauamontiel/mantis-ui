// A command for the tests (vitest.config.js): opens a page in a new tab of the browser that runs the test,
// served as plain files exactly as a page with no build gets them, and reports what went wrong.
// The library is also reachable as /node_modules/mantis-ui/, where a project that installs it finds it.
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const ORIGIN = "http://mantis.test";

function fileFor(pathname) {
	const file = join(ROOT, pathname.replace(/^\/node_modules\/mantis-ui\//, "/"));
	return file.startsWith(ROOT) && existsSync(file) && statSync(file).isFile() ? file : null;
}

// html      the document to serve; without it, the gallery (index.html)
// ready     a selector: the page is ready when it matches and no custom element is left undefined
// count     a selector: the number of elements that match it is reported
// check     the function that docs/components.md gives to run the page check from outside the page, as source
// together  paths that must all be requested before any request is answered
// patience  how long to wait, in milliseconds: for `ready`, and for a new request before answering without
//           the paths of `together` that are still missing, which are reported as `waiting`
export async function visit({ context }, { html, ready, count, check, together = [], patience = 3000 }) {
	const page = await context.newPage();
	const errors = [];
	const requested = new Set();
	const late = [];
	let waiting = [];
	let open = together.length === 0;
	let checking = false;
	let release;
	const gate = new Promise((resolve) => {
		release = resolve;
	});
	const openGate = () => {
		if (open) return;
		open = true;
		waiting = together.filter((path) => !requested.has(path));
		release();
	};
	let timer;

	page.on("pageerror", (error) => errors.push(error.message));
	page.on("console", (message) => {
		// A missing file is reported below, with the same words in every engine.
		if (message.type() === "error" && !message.text().startsWith("Failed to load resource"))
			errors.push(message.text());
	});
	await page.route(`${ORIGIN}/**`, async (route) => {
		const { pathname } = new URL(route.request().url());
		if (pathname === "/" && html) return route.fulfill({ contentType: "text/html", body: html });
		if (pathname === "/favicon.ico") return route.fulfill({ status: 204 });
		if (together.length && pathname !== "/") {
			if (open && !checking) late.push(pathname);
			requested.add(pathname);
			clearTimeout(timer);
			if (together.every((path) => requested.has(path))) openGate();
			else if (!open) timer = setTimeout(openGate, patience);
			await gate;
		}
		const file = fileFor(pathname === "/" ? "/index.html" : pathname);
		if (file) return route.fulfill({ path: file });
		errors.push(`404 ${pathname}`);
		return route.fulfill({ status: 404, body: "Not found" });
	});

	try {
		await page.goto(`${ORIGIN}/`);
		if (ready)
			await page
				.waitForFunction(
					(selector) => document.querySelector(selector) && !document.querySelector(":not(:defined)"),
					ready,
					{ timeout: patience },
				)
				.catch(() => {});
		openGate();
		const counted = await page.evaluate(
			(selector) => (selector ? document.querySelectorAll(selector).length : 0),
			count,
		);
		// What the check requests is not the page's own loading.
		checking = true;
		const found = await page.evaluate(`(${check})()`);
		return { errors: errors.sort(), check: found, waiting, late, count: counted };
	} finally {
		clearTimeout(timer);
		await page.close();
	}
}
