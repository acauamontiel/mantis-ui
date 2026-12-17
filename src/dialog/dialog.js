// m-dialog: what the native modal <dialog> lacks on the Baseline floor. dialog.md is the reference.
import { bindEvent, Component, ref, refs } from "mantis-js";

let instances = 0;

export class MDialog extends Component {
	#id = `m-dialog-${++instances}`;

	connect() {
		const dialog = ref(this, "dialog", HTMLDialogElement);
		const body = ref(this, "body", HTMLElement);
		const title = ref(this, "title", HTMLElement);
		const triggers = refs(this, "trigger", HTMLButtonElement);
		const count = dialog.children.length;
		// The body covers the dialog, so a click that reaches the dialog itself is a click outside.
		if (count !== 1)
			throw new Error(
				`[m-dialog] the dialog has ${count} children. Wrap its content in one element with data-ref="body".`,
			);
		const places = [
			[this, dialog, ...triggers],
			[dialog, body],
			[body, title, ...refs(this, "actions", HTMLElement)],
		];
		if (places.some(([parent, ...parts]) => parts.some((part) => part.parentNode !== parent)))
			throw new Error(
				"[m-dialog] the trigger and the dialog must be children of <m-dialog>, the body the child of the dialog, " +
					"and the title and the actions children of the body. Remove the element in between.",
			);
		title.id ||= `${this.#id}-title`;
		dialog.setAttribute("aria-labelledby", title.id);
		for (const trigger of triggers) {
			trigger.type = "button";
			bindEvent(trigger, "click", () => dialog.showModal());
		}
		// A button with no value only closes. As a submit button it would check the fields first, and Enter in a field
		// would press it instead of the button that acts.
		for (const button of dialog.querySelectorAll("button"))
			if (button.type === "submit" && !button.value && button.form?.method === "dialog") {
				button.type = "button";
				bindEvent(button, "click", () => dialog.close(""));
			}
		// A press that starts inside and ends outside selects text: only one that starts outside closes.
		let pressed;
		bindEvent(dialog, "pointerdown", (event) => {
			pressed = event.target;
		});
		bindEvent(dialog, "click", (event) => {
			if (event.target === dialog && pressed === dialog) dialog.close("");
		});
		// Escape, or a button with no value, would keep the returnValue of the close before it.
		for (const type of ["cancel", "submit"])
			bindEvent(dialog, type, () => {
				dialog.returnValue = "";
			});
	}
}

customElements.define("m-dialog", MDialog);
