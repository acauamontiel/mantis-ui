// Test setup, run in the page of every test file. The pointer stays where a test leaves it, for the next test and
// the next file: after a test that moved it, park it at the middle of the start edge, where no example is rendered.
import { afterEach } from "vitest";
import { userEvent } from "vitest/browser";

const hover = userEvent.hover.bind(userEvent);
let moved = false;
for (const action of ["hover", "unhover", "click", "dblClick", "tripleClick", "dragAndDrop"]) {
	const act = userEvent[action].bind(userEvent);
	userEvent[action] = (...given) => {
		moved = true;
		return act(...given);
	};
}

afterEach(async () => {
	if (!moved) return;
	moved = false;
	await hover(document.documentElement, { position: { x: 1, y: innerHeight / 2 } });
});
