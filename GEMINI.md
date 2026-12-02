# Project Coding Standards

## Core Philosophy

- **Keep it as simple as possible.** Prefer the most direct, readable solution over clever abstractions.
- **Keep code concise.** Write as few lines as needed without sacrificing clarity. No boilerplate, no dead code, and no redundant wrappers.
- **Comment every function & explain dense logic.**
  - Every function (exported and internal) must have a concise, human-readable comment explaining its purpose.
  - Inside functions, add brief inline comments explaining dense, non-obvious, or complex lines (e.g., regexes, offset math, stack transitions, escaping, CodeMirror transactions).
- **No huge files — split early.**
  - Target **under 120 lines** per file.
  - Hard ceiling of **~180–200 lines** — if a file approaches this, split it into focused single-responsibility modules or Svelte components.
- **Small, pure functions over classes.** Avoid deep inheritance, factory layers, or unnecessary state managers.

## Stack & Tooling Rules

- **Always use Yarn** (`yarn`, `yarn add`, `yarn dev`, `yarn test`, `yarn build`, `yarn zip`). Never use `npm` or commit `package-lock.json`.
- **Svelte 5 runes only** (`$state`, `$derived`, `$effect`, `$props`) for Popup and Options UI. Break UI screens into small components (e.g., snippet row, snippet form, raw editor, import/export bar).
- **Tailwind CSS v4** for styling; avoid custom CSS files beyond the Tailwind import unless truly necessary.
- **Keep `src/core/` 100% pure TypeScript** — zero DOM, `chrome.*`, or Svelte imports so all logic is fast and unit-testable in isolation.
- **Keep Overleaf content scripts minimal** — never bundle Svelte or heavy libraries into `overleaf-main.content.ts`.

## Manifest V3 & Overleaf Safety

- **Never use `eval()`, `new Function()`, or remote code** (strict Chrome Web Store MV3 CSP compliance).
- **Minimal permissions only:** `storage` and `*://*.overleaf.com/*`.
- **Never scrape or mutate Overleaf's `.cm-content` DOM directly.** Always read full text from CodeMirror 6's `view.state.doc` and write via `view.dispatch(...)` transactions so Undo/Redo stays intact.

## Testing

- Write focused **Vitest** unit tests for `src/core/` covering real edge cases:
  - Math-mode detection (`$`, `$$`, `\(...\)`, `\[...\]`, environments, `\$`, `%` comments, `\text{...}`).
  - Snippet syntax parsing (including regex literals and invalid input handling).
  - Flag matching (`m`, `M`, `n`, `t`, `A`, `r`, `w`), smart auto-fractions, and tabstop navigation.
- Run `yarn test` and `yarn build` before considering any change done.