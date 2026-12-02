# Math Snippets for Overleaf

A lightweight Manifest V3 Chrome extension bringing fast, **context-aware LaTeX math snippets** to **Overleaf's Code Editor** (raw LaTeX), inspired by [Obsidian LaTeX Suite](https://github.com/artisticat1/obsidian-latex-suite) and [TeXpress](https://chromewebstore.google.com/search/TeXpress).

> *Unofficial community extension — not affiliated with or endorsed by Overleaf.*

## Why This Exists

Traditional LaTeX shortcut extensions often misfire outside math mode — for instance, turning `1/` into `\frac{1}{}` in plain prose. **Math Snippets for Overleaf** scans the full CodeMirror 6 document up to your cursor so math shortcuts only expand in math mode, text shortcuts only expand in prose, and custom shortcuts can be organized, searched, and shared effortlessly.

## Features

- **Accurate LaTeX Math-Mode Detection**
  - Reads the full document via CodeMirror 6 state (not virtualized DOM nodes).
  - Recognizes `$ ... $`, `$$ ... $$`, `\(...\)`, `\[...\]`, and math environments (`equation`, `align`, `gather`, `multline`, `flalign`, `alignat`, `eqnarray`, `math`, `displaymath`, plus `*` variants).
  - Ignores escaped `\$`, `\\$`, `\%`, and `%` comments.
  - Exits math mode inside text commands (`\text{...}`, `\mathrm{...}`, `\intertext{...}`, `\label{...}`, etc.), while supporting nested `$ ... $` inside `\text{...}`.
  - Optional floating `TEXT` / `MATH` / `DISPLAY` status badge.

- **Obsidian LaTeX Suite–Compatible Snippet Engine**
  - Supports `{ trigger, replacement, options }` syntax (with regex literals `/.../`) and JSON without `eval()` or `new Function()`.
  - Flags: `m` (any math), `M` (display math), `n` (inline math), `t` (text mode), `A` (auto-expand; otherwise `Tab`), `r` (regex with `[[1]]` capture groups), `w` (word boundary).
  - **Nested Tabstops & Bracket Jumping:** `$0`, `$1`, `${n:default}` placeholders with `Tab` / `Shift+Tab` jumping, automatic cursor placement inside empty `{}`, `()`, `[]` replacements, and `Tab` stepping past closing math brackets (`}`, `)`, `]`, `\rangle`, `\right)`) and math delimiters (`$`, `$$`, `\)`, `\]`, `\end{...}`).
  - **Smart Auto-Fractions:** `1/`, `(a+b)/`, `\sin(x)/`, `x_1^2/`, `\alpha/` → `\frac{...}{$0}$1`.

- **Categorized Snippet Manager UI**
  - **Popup:** Global enable toggle, status badge toggle, smart auto-fractions toggle, and quick link to the full-tab Snippet Manager.
  - **Options / Snippet Manager:** Collapsible categories (`Math Openers & Environments`, `Fractions & Roots`, `Powers & Subscripts`, `Greek Letters`, `Operators & Relations`, `Calculus & Functions`, `Delimiters`, `Accents`, `Fonts & Sets`), search & filters, category dropdown, visual form + raw LaTeX Suite editor, import/export, and reset defaults.
  - Stored locally in `chrome.storage.local`.

## Architecture

```text
public/icon/                      # Extension icons (16, 32, 48, 128 px)
src/
├── core/                         # 100% pure TypeScript (Vitest unit-tested)
│   ├── math/
│   │   ├── mathConstants.ts      # Context frames, environments & text commands
│   │   ├── mathContext.ts        # Full-document LaTeX math-mode scanner
│   │   └── mathExit.ts           # Tab-exit detection for closing brackets & math blocks
│   ├── parser/
│   │   ├── snippetLexerReaders.ts# String & regex literal readers
│   │   ├── snippetLexer.ts       # Zero-eval tokenizer
│   │   ├── snippetFormatter.ts   # Obsidian LaTeX Suite serializer
│   │   └── snippetParser.ts      # Safe parser & regex validator
│   ├── engine/
│   │   ├── autoFraction.ts       # Smart numerator extraction for `/`
│   │   ├── snippetEngine.ts      # Flag matching, regex groups & priorities
│   │   └── tabstops.ts           # Tabstop parsing, empty-bracket inference & mapping
│   ├── defaultSnippets.ts        # Categorized default math & text snippets
│   └── tests/                    # Vitest unit tests
├── overleaf/                     # Minimal CodeMirror 6 integration helpers
│   ├── cm6Adapter.ts             # EditorView lookup on `.cm-content`
│   ├── snippetRunner.ts          # Native CM6 transactions & nested tabstop stack
│   └── statusBadge.ts            # Floating MATH / DISPLAY / TEXT badge
├── entrypoints/
│   ├── overleaf-bridge.content.ts# ISOLATED world: storage <-> MAIN bridge
│   ├── overleaf-main.content.ts  # MAIN world: Overleaf CM6 event hooks
│   ├── popup/                    # Svelte 5 + Tailwind v4 toolbar popup
│   └── options/                  # Svelte 5 + Tailwind v4 Snippet Manager
└── shared/
    ├── storage.ts                # chrome.storage.local persistence
    └── types.ts                  # Shared TypeScript interfaces
```

## Load Unpacked in Chrome

1. Install dependencies and build:
   ```bash
   yarn install
   yarn build
   ```
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select `.output/chrome-mv3`.

## Development & Packaging

```bash
yarn dev         # Start WXT dev mode
yarn test        # Run Vitest unit tests
yarn typecheck   # Run TypeScript type check (tsc --noEmit)
yarn build       # Production build -> .output/chrome-mv3
yarn zip         # Package Chrome Web Store zip -> .output/
```

## Privacy

Zero telemetry, zero external network requests, and minimal permissions (`storage` only, running exclusively on `https://*.overleaf.com/*`). See [PRIVACY.md](./PRIVACY.md).

## Credits & License

- Licensed under the [MIT License](./LICENSE).
- Curated default snippets and trigger conventions draw inspiration from [Obsidian LaTeX Suite](https://github.com/artisticat1/obsidian-latex-suite) (MIT License) and the Overleaf workflow of **TeXpress**.
