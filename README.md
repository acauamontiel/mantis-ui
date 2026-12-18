# Mantis UI

The component library of [mantis-js](https://github.com/acauamontiel/mantis-js), designed to be written and
maintained by AI agents. A component is a markup contract, a block in one stylesheet and, only where the platform
lacks the behaviour, a custom element in light DOM. No build step: a page loads the files as written.

Status: the foundation, the visual language, sixteen components (`m-button`, `m-tabs`, `m-dialog`, `m-toasts`, the
forms `m-field`, `m-select`, `m-checkbox`, `m-radio` and `m-switch`, the navigation `m-breadcrumb`, `m-navbar` and
`m-pagination`, and the content `m-table`, `m-card`, `m-alert` and `m-prose`) and the page check are built. The
original Stylus and Pug framework lives in the history of `master`.

## Using it

[docs/components.md](docs/components.md) shows how to set a page up, lists the components and gives the check that
a page's test runs on its markup. Each component has a reference page with the markup to write, such as
[src/tabs/tabs.md](src/tabs/tabs.md).

## Working on it

The recommended setup is Docker. The container has the pinned Node and the three browser engines, and serves the
gallery at http://localhost:8081/:

    docker compose up -d --build
    docker compose exec dev npm ci
    docker compose exec dev npm run check

Without Docker, the same `npm` commands run directly on the Node version in `.node-version`.

[AGENTS.md](AGENTS.md) has the commands and the rules. [docs/spec.md](docs/spec.md) is the design rationale and
the plan.
