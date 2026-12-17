# AGENTS.md

The component library of `mantis-js`, written and maintained by AI agents. A component is a reference page, a
block in the one stylesheet and, only where the platform lacks the behaviour, a custom element in light DOM.
The source is plain JavaScript and CSS in `src/`: no build step, a page loads the files as written.

## Commands

Develop in Docker: the `dev` container has the pinned Node and the three browser engines. Start it once, then
prefix every command below with `docker compose exec dev`.

- `docker compose up -d --build` builds the image and starts the container. No `brain` network: nothing here
  talks to another project.
- `npm ci` installs the toolchain and the core. Run it on the first start and whenever `package-lock.json` changes.
- `npm run check` is the only verification command: lint, tests in Chromium, size budgets and context budgets,
  in that order. It prints one line per step, or the first failure and how to fix it.
- `npm run fix` applies formatting and safe lint fixes. Run it before fixing lint failures by hand.
- `npm run check:full` also runs the tests in Firefox and WebKit. CI runs it in this container on every push.
- `npm run demo` serves the gallery. The container already runs it: http://localhost:8081/

Where Docker is not available, the same commands run directly on the Node version in `.node-version`.
A Claude Code `Stop` hook runs the check when a task ends, in the container when it is up, and hands a failure
back to the agent once. If it still fails, stop and explain.

## Rules

1. Run `npm run check` before every commit. Never commit while it fails, and never use `--no-verify`.
2. Never make the check pass by weakening it: no disabled lint rule, no skipped or deleted test, no raised
   budget. If you are stuck, stop and explain, with the measured number.
3. The core is the only runtime dependency, a peer pinned by commit. Never patch or wrap it: what it lacks
   becomes a proposal for `mantis-js`. A development dependency needs a justification in `docs/spec.md`.
4. One way to do each thing. Before adding a component, an option, a token or an alternative, stop and ask.
5. Write the reference page first, then the tests, then the code. The page is the contract: shared tests run
   its examples and read its tables. Tests run in a real browser and sit next to the code (`tabs.test.js`).
   Focus the element that keys start from, and mount the stop a Tab lands on: engines differ at a document's ends.
6. A page writes only what first paint and meaning need; the element adds what follows. No markup in JavaScript.
7. An element that finds its markup or an option wrong throws `[m-tabs] …`: in one line, what it found and how
   to fix it. Every `throw` has a test.
8. A component module imports only `mantis-js`, defines one element and reads no layout.
9. Target Baseline Widely available with no fallback. Anything newer follows `docs/spec.md`, Browsers.
10. Make small commits, one per step that leaves the check green.
11. Write code, identifiers, commits and docs in English. Talk to the maintainer in Portuguese.
12. Every line an agent reads costs tokens: keep code comments, docs and tool output short.

## Budgets

`npm run check` enforces all of them:

- a component module (as written, gzip -9): 1500 bytes
- the stylesheet (as written, gzip -9): 14 000 bytes, and a component's block in it: 60 lines
- a reference page and `AGENTS.md`: 60 lines each; `docs/components.md`: 71 and one for each component
- a line of any of them: 120 characters; the whole check: 10 seconds

## Docs

- `docs/components.md`: the page setup, the conventions of every component, the list and the page check. Read it first.
- `src/tabs/`: a complete component. Copy its shape, then add a block to `src/mantis-ui.css` and a line to the list.
- `DESIGN.md`: the look as built and its rules, about 3300 tokens. Read it before writing a component's block.
- `node_modules/mantis-js/docs/api.md`, inside the container: the core's API reference at the version pinned here.
- `docs/spec.md`: decisions and their reasons, about 11 500 tokens. Open a section only when a rule needs its why.
