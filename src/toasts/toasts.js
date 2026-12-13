// m-toasts: short messages rendered from the page's template, each with a timer of its own. toasts.md is the
// reference.
import { bindEvent, bindList, Component, effect, ref, signal } from "mantis-js";

const STAY = 6000;

export class MToasts extends Component {
	#toasts = signal([]);
	#last = 0;

	connect() {
		const template = ref(this, "template", HTMLTemplateElement);
		const parts = (toast) => [ref(toast, "text", HTMLElement), ref(toast, "close", HTMLButtonElement)];
		this.setAttribute("role", "log");
		bindList(
			this,
			template,
			() => this.#toasts.get(),
			(toast) => toast.id,
			(element, toast) => {
				const [text, close] = parts(element);
				const { id, text: said } = toast.get();
				const leave = () => this.#toasts.set(this.#toasts.get().filter((each) => each.id !== id));
				text.textContent = said;
				close.type = "button";
				bindEvent(close, "click", leave);
				// Its cleanup runs when the toast goes, whoever removed it, and when the list leaves the page.
				effect(() => {
					const timer = setInterval(() => this.matches(":hover, :focus-within") || leave(), STAY);
					return () => clearInterval(timer);
				});
			},
		);
		// A toast is rendered long after the page started: what is wrong with the template is said now.
		const [root] = template.content.children;
		if (root.dataset.ref !== "toast")
			throw new Error('[m-toasts] the element of the template is not the toast. Write data-ref="toast" on it.');
		if (parts(root).some((part) => part.parentNode !== root))
			throw new Error(
				"[m-toasts] the text and the close button must be children of the toast. Remove the element in between.",
			);
	}

	add(text) {
		if (typeof text !== "string" || !text.trim())
			throw new Error(
				`[m-toasts] add() got ${JSON.stringify(text)}. Pass the text of the toast, a string that is not empty.`,
			);
		this.#toasts.set([...this.#toasts.get(), { id: ++this.#last, text }]);
	}
}

customElements.define("m-toasts", MToasts);
