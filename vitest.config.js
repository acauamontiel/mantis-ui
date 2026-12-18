import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import { visit } from "./scripts/visit.js";

// Tests run inside real browsers. `npm run check` selects Chromium; `npm run check:full` runs all three engines.
export default defineConfig({
	test: {
		include: ["src/**/*.test.js"],
		setupFiles: ["./scripts/pointer.js"],
		// One test of examples.test.js makes an element throw on purpose, and Chromium still prints that error.
		onConsoleLog: (log) => !log.includes("[x-throws]"),
		browser: {
			enabled: true,
			provider: playwright(),
			headless: true,
			screenshotFailures: false,
			// Firefox gives the focus to one window at a time, so its pages take it from one another: one file at a time.
			instances: [{ browser: "chromium" }, { browser: "firefox", fileParallelism: false }, { browser: "webkit" }],
			// What a test cannot do from inside its page runs here, in Node, on the page that holds the test.
			commands: {
				emulateMedia: ({ page }, options) => page.emulateMedia(options),
				visit,
			},
		},
	},
});
