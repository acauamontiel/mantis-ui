# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Any project that builds its pages with AI agents. The agent writes the markup that a reference page documents, and
a maintainer reviews it. There is no primary kind of interface: the library is generic (confirmed 2026-12-12).
The people who see the result are the users of whatever each project builds.

## Product Purpose

`mantis-ui` is the component library of `mantis-js`: markup contracts, one stylesheet and custom elements in light
DOM, written and maintained by AI agents. It succeeds when an agent builds an accessible, fast page from one index
and one page per component, and that page looks finished before anyone themes it.

## Positioning

A component is the page's own HTML and one stylesheet, with no build step and no runtime beyond the core. Every
rule that can be checked by a machine is: tests in real browsers, budgets, and errors that name the fix.

## Capabilities and Constraints

- The default look is a base to theme: complete on its own and made to recede. Each project replaces the tokens,
  and the library imposes no personality (confirmed 2026-12-12).
- `docs/spec.md` holds the technical constraints the look works inside: semantic tokens only, light and dark from
  `color-scheme`, the system font stack, no icon set, logical properties, the size budgets.
- Components so far: `m-button`, `m-tabs`. Planned: `m-dialog`, `m-toasts`, then forms, navigation and content.

## Brand Commitments

- The name Mantis stays and may inspire the look (confirmed 2026-12-12).
- The legacy logo (a green rounded square with "Ui") and the legacy Flat UI palette are not binding.

## Evidence on Hand

- The gallery, `index.html`, renders every documented example.
- The measured numbers in `docs/spec.md`. There are no testimonials, customers or benchmarks against other
  libraries, and none may be invented.

## Product Principles

1. Easy for an agent: few tokens to read and to write, few ways to be wrong, errors that name the fix.
2. Fast: few bytes, no request that waits for another, no layout shift when an element starts.
3. The platform first: start from the native element and add only what it lacks.
4. One way to do each thing.

## Accessibility & Inclusion

WCAG 2.2 AA in both schemes, a visible focus ring on every Tab stop, targets of at least 24 by 24 CSS pixels and
reduced motion respected. Tests enforce all four on every documented example.
