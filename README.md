# Mantis UI

The component library of [mantis-js](https://github.com/acauamontiel/mantis-js), designed to be written and
maintained by AI agents. A component is a markup contract, a block in one stylesheet and, only where the platform
lacks the behaviour, a custom element in light DOM. No build step: a page loads the files as written.

Status: the foundation is being built on this branch. The original Stylus and Pug framework lives in the history
of `master`.

## Working on it

The recommended setup is Docker. The container has the pinned Node and the three browser engines:

    docker compose up -d --build
    docker compose exec dev npm ci
    docker compose exec dev npm run check

Without Docker, the same `npm` commands run directly on the Node version in `.node-version`.

[docs/spec.md](docs/spec.md) is the design rationale and the plan.
