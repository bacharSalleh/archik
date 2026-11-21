<p align="center">
  <img src="https://cdn.jsdelivr.net/npm/archik/docs/logo.svg" alt="archik" width="120">
</p>

<h1 align="center">archik</h1>

<p align="center">
  <em>Architecture-as-code in plain YAML — validated in CI, rendered in the browser, and read directly by your AI editor.</em>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/archik"><img src="https://badge.fury.io/js/archik.svg" alt="npm version"></a>
  <a href="https://github.com/bacharSalleh/archik/actions/workflows/ci.yml"><img src="https://github.com/bacharSalleh/archik/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/bacharSalleh/archik/stargazers"><img src="https://img.shields.io/github/stars/bacharSalleh/archik" alt="GitHub stars"></a>
  <a href="https://www.npmjs.com/package/archik"><img src="https://img.shields.io/npm/dm/archik" alt="npm downloads"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/npm/l/archik?color=blue" alt="license"></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/node/v/archik?color=339933&logo=node.js&logoColor=white" alt="node"></a>
</p>

<p align="center">
  <img src="https://cdn.jsdelivr.net/npm/archik/docs/hero.svg?v=2" alt="Sample archik diagram" width="780">
</p>

---

## What is archik?

archik keeps your architecture in **plain YAML**. You edit it with a **CLI**. A **validator** rejects drift before it merges. A **live canvas** draws it in the browser. AI agents (Claude Code, or any tool that speaks MCP) read the same YAML as a map of your system. They reason about structure and do not guess from file names.

archik is about code **structure**: which parts exist, how they nest, which way dependencies flow, and whether the code still agrees.

```
Nodes → Nesting (parentId, sub-files) → Edges → Source code
```

## Features

- **Plain YAML model.** Nodes, edges and nesting in one file. Layout is computed, so diffs stay small.
- **Live canvas.** Edit and review the diagram in the browser at `http://localhost:5173`.
- **Validator and drift checks.** Check the schema, the `sourcePath`s, the import graph and governance rules.
- **Structural smells.** Find folder import loops and oversized files, with real imports as proof.
- **Headless SVG render.** Make diagrams in CI with `archik render`.
- **AI integration.** A Claude Code skill and slash commands, plus an MCP server for other agents.
- **Decision records.** Every accepted change writes a numbered markdown record that says why.
- **Themes.** Dark (default), Light and Soft Mint, for both the canvas and SVG export. See [Themes](#themes).
- **CI support.** A GitHub Action that posts the architecture diff on pull requests.

## Requirements

- **Node.js 20 or newer.**
- To work on archik itself: `git` and `npm`.

## Install and run

### Use archik in your project

```bash
npx archik@latest init
```

`init` creates `.archik/main.archik.yaml`. It also installs the Claude Code skill and the `/archik:*` slash commands. To use the Claude Code plugin instead:

```
/plugin marketplace add bacharSalleh/archik
/plugin install archik@archik
```

Both ways install the same skill and commands. Both use the `archik` npm binary, so Node is required.

### Quick start

```bash
npx archik init     # scaffold
npx archik start    # live canvas at http://localhost:5173
```

Then, in Claude Code, start every project with:

```
/archik:bootstrap   # detects project state, routes to the next step
```

Day to day:

| You type | You get |
| --- | --- |
| `/archik:suggest <feature>` | A staged diagram change, shown as a green/red diff on the canvas. Accept or reject it. |
| `/archik:evolve [area]` | A proposed cleaner refactor, backed by drift and smells |

Already have docker-compose or Mermaid? Start from it instead of a blank canvas:

```bash
npx archik import compose --out .archik/main.archik.yaml
npx archik import mermaid docs/architecture.mmd --out .archik/main.archik.yaml
```

Compose services become nodes (`postgres` → `database`, `kafka` → `stream`, …). Build contexts become `sourcePath`s. `depends_on` becomes edges.

### Run from source

```bash
git clone https://github.com/bacharSalleh/archik.git
cd archik
npm install
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server at `http://localhost:5173`. It shows this repo's own `.archik/main.archik.yaml`. |
| `npm run build` | Build the canvas and bundle the CLI to `dist/` |
| `npm test` | Run all tests (vitest) |
| `npm run typecheck` | Check types with `tsc` |
| `npm run archik -- <command>` | Run the CLI from source, for example `npm run archik -- --help` |

`bin/archik.js` uses the bundle in `dist/` when it exists. Otherwise it runs the TypeScript source with `tsx`.

## The model

```yaml
version: "1.0"
name: Support Hub
nodes:
  - id: api
    kind: service
    name: Support API
    sourcePath: src/api          # must exist on disk — validator-enforced
    description: REST API serving the customer support frontend.
    owner: team-support          # optional — who to talk to
  - id: claude
    kind: llm
    name: Claude
    description: LLM backend for draft generation.
edges:
  - id: api-claude
    from: api
    to: claude
    relationship: invokes
```

There are no coordinates — layout is computed by [ELK](https://eclipse.dev/elk/) on every render, so diffs stay meaningful. Each concern is a separate file, cross-checked by the validator:

| Layer | File | Captures |
| --- | --- | --- |
| Structure | `.archik/main.archik.yaml` | Services, databases, queues, agents, LLMs, edges |
| Sub-architecture | `.archik/*.archik.yaml` | A node's internals, linked via `archikFile` |
| Decisions | `.archik/decisions/NNNN-*.md` | Why each accepted change was made — context, decision, alternatives, consequences |

The diagram says *what*; decision records say *why*. Every staged change carries one under `metadata.suggestion.decision` — `suggest set` refuses a draft without it — and accepting the change writes it as a numbered markdown record with the node and edge changes listed as evidence. Records are never edited; a later decision that changes course lists the old numbers in `supersedes`.

Each change is also labelled by how hard it is to undo. A **one-way door** — a new data store, queue, external system, gateway, LLM or top-level module, a removal, or a boundary move — gets its own canvas review before the build plan; if it adds data, an outside system or public traffic, its record must say how it is secured, observed and rolled back. A **two-way door** goes through one combined review of model and plan.

Print the full schema with `npx archik schema`.

## Keeping the model honest

These commands check that the diagram still matches reality:

```bash
npx archik validate            # schema + cross-file integrity + governance constraints
npx archik drift               # nodes vs the source tree
npx archik drift --edges       # edges vs the TS/JS import graph (shadow + phantom edges)
npx archik smells              # folder import loops + oversized files, read from the code
npx archik affected --since main         # changed files → nodes → dependents
npx archik otel check --graph deps.json  # edges vs a production service-dependency graph
```

`validate` proves the model is internally consistent, `drift` that it matches the code, and `otel check` that it matches production traffic. `smells` needs no model: it reports folder loops with the real imports as evidence (only relative imports are resolved, so every loop is real) and points at the cheapest import to cut. On existing code, `archik smells --update-baseline` saves today's findings as known debt, so `--fail-on-warn` fails only on new loops and growing files. Gate every commit locally:

```bash
npx archik hooks install       # pre-commit: archik validate
```

Large models stay readable: `archik complexity` flags over-large files, hub nodes, and deep nesting with a concrete fix for each, and `archik q neighbors <id>` / `archik render --focus <id>` show one node's neighbourhood instead of the whole map.

## AI integration

**Claude Code.** `archik init` installs a skill that enforces one rule — *Claude talks to archik only through the CLI*, never by editing YAML directly. Reads go through `archik q`, writes through `archik suggest set`, and you approve every structural change on the canvas.

**Everything else (MCP).** `archik mcp` runs a stdio [Model Context Protocol](https://modelcontextprotocol.io) server exposing the same contract — tools for schema, queries, validate, drift, smells, and the suggestion lifecycle, plus resources (`archik://schema`, `archik://stats`, `archik://smells`) and prompts that encode the same loop:

```jsonc
// .cursor/mcp.json, claude_desktop_config.json, etc.
{
  "mcpServers": {
    "archik": { "command": "npx", "args": ["archik", "mcp"] }
  }
}
```

## Teams and governance

- **Semantic merges.** Nodes and edges are id-keyed, so most YAML merges are mechanical instead of line-based conflicts: `archik merge-driver --install`.
- **Ownership.** `owner:` on a node answers "who do I talk to" (`archik q list --owner team-billing`), and `archik owners sync` writes one CODEOWNERS rule per owned node into a managed block.
- **Governance constraints.** Architecture fitness rules enforced by `archik validate`:

```yaml
constraints:
  - id: billing-isolation
    description: Only billing-context nodes may write to billing-db.
    forbidEdge:
      relationship: writes
      from: { notParent: billing }
      to: { id: billing-db }
  - id: services-owned
    description: Every service and worker declares an owning team.
    requireOwner: { kinds: [service, worker] }
```

Intentional exceptions are grandfathered by id in an `except` list — visible in review, never silent.

## CI

Run the commands directly, or use the GitHub Action, which validates, checks drift, reports smells, and posts a sticky PR comment with the architecture diff against the base branch:

```yaml
# .github/workflows/archik.yml
name: archik
on: [pull_request]
permissions:
  contents: read
  pull-requests: write
jobs:
  archik:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: bacharSalleh/archik@main
        with:
          smells-fail: true   # optional gate; with a committed baseline, fails only on new smells
```

Inputs: `path`, `working-directory`, `validate`, `drift`, `smells-fail`, `compare-ref`, `comment`, `github-token`, `version`.

## Self-evolution

Opt-in, local-only, and human-gated: `archik evolution` observes how you use it (accepts, rejects, validate/drift runs), turns recurring friction into proposals you review, and records approved lessons in `.archik/evolution/learned.md` — which the Claude skill reads at session start, so the AI improves across sessions without anyone editing prompts. The same designs ship as a reusable library via `archik patterns`. See [docs/advanced-topics](./docs/advanced-topics/README.md).

## CLI reference

Every command supports `--help`; agent-facing commands support `--json`.

| Command | What it does |
| --- | --- |
| `archik init` | Scaffold + install the Claude skill and slash commands |
| `archik dev` / `start` / `stop` / `status` | Live canvas lifecycle (foreground / detached) |
| `archik validate [path]` | Schema + cross-file + constraints (exit 1 on error) |
| `archik complexity [path]` | Flag over-large files, hub nodes, deep nesting (`--fail-on-warn` to gate) |
| `archik smells [dir]` | Folder import loops + oversized source files, from the code (`--max-file-lines`, `--fail-on-warn`, `--update-baseline`) |
| `archik render --out <svg>` | Headless SVG render (`--focus <id>`, `--hide-structural`) |
| `archik watch` | Re-render SVG on every change |
| `archik q <sub>` | Query: `describe` `deps` `dependents` `neighbors` `impact` `list` `edges` `stats` |
| `archik diff <a> [b]` | Diff two files **or git refs**; one arg = that ref vs working tree |
| `archik affected` | Changed files → nodes, dependents, model files, unmapped (`--since <ref>`, `--files`) |
| `archik drift` | sourcePath gaps (`--edges` verifies edges vs the import graph) |
| `archik otel check --graph <f>` | Verify edges against a production service-dependency graph |
| `archik suggest <sub>` | Suggestion sidecar lifecycle: `show` `set` `accept` `reject` — accept writes the decision record to `.archik/decisions/` |
| `archik evolution <sub>` | Self-evolution loop: `enable` `reflect` `proposals` `approve` `reject` `report` |
| `archik patterns <sub>` | Pattern library: `list` `show <id>` `apply <id>` |
| `archik import compose\|mermaid [file]` | Bootstrap from docker-compose or a Mermaid flowchart |
| `archik merge-driver --install` | Semantic git merge for `*.archik.yaml` |
| `archik hooks install` | Pre-commit hook running `archik validate` (`--with-drift` optional) |
| `archik owners sync\|check` | Keep CODEOWNERS in step with node owners |
| `archik mcp` | MCP server over stdio for non-Claude-Code agents |
| `archik schema` | Print the document schema |
| `archik upgrade` | Upgrade + refresh installed skill/commands (`--migrate` also runs `archik migrate` with the new version) |
| `archik migrate` | Bring the project's archik files up to the installed version — archives first, validates after (`--dry-run`) |

Default file resolution: `.archik/main.archik.yaml`, falling back to the legacy `architecture.archik.yaml` (both present is an error).

## Themes

archik has three themes:

| Theme | Id | Look |
| --- | --- | --- |
| Dark | `dark` | Black surfaces, white text, cyan accent. This is the default. |
| Light | `light` | Slate text on a white canvas, blue accent |
| Soft Mint | `soft-mint` | Light theme with a mint canvas, dark green text and a green accent |

All text and accent colors are chosen to meet WCAG AA contrast (4.5:1). Soft Mint is checked on the canvas, panel, surface and hover colors.

**In the canvas.** Use the **Theme** menu in the toolbar. Your choice is saved in the browser (`localStorage`, key `archik-theme`) and restored before the first paint. A theme is a `data-theme` attribute on `<html>`, and each theme is a set of `--archik-*` CSS variables in `src/index.css`.

**In exported SVG.** Pass `--theme` to `render`, `watch` or `diff`. The default is `dark`.

```bash
npx archik render --out diagram.svg --theme soft-mint
```

### Add a theme

1. `src/ui/theme.ts`: add the id to the `Theme` type and an entry to `THEMES`. The toolbar menu is built from `THEMES`.
2. `src/index.css`: add a `[data-theme="<id>"]` block that sets every `--archik-*` variable. Copy an existing theme as a start.
3. `src/cli/themeTokens.ts`: add a token map with the same values, and add the id to `ThemeName`, `THEME_NAMES` and `tokensFor`. SVG files are written outside the browser and need the values inlined.
4. `index.html`: add the id to the list of stored themes that the inline script restores.
5. `src/cli/index.ts`, `src/cli/help.ts` and `src/cli/commands/render.ts`: update the list of names in the `--theme` help and error text.
6. Add tests next to the existing ones (see `src/cli/softMint.test.ts`). Check contrast for text on every surface.

## Project structure

```
bin/archik.js     CLI entry point (dist bundle, or tsx fallback)
src/cli/          CLI commands, help text and SVG theme tokens
src/server/       Dev server and the HTTP handlers shared with Vite
src/domain/       Pure logic: schema, validation, diff, queries, constraints, evolution
src/drift/        Drift detection (nodes and edges vs the code)
src/structure/    Structural smells and baselines
src/io/           YAML/JSON, file adapters, exports, decision records
src/layout/       ELK layout
src/render/       React + SVG diagram renderer
src/ui/           Canvas app: toolbar, inspectors, theme selector
src/migrate/      Migrations for archik files between versions
vite/             Vite plugin used by `npm run dev`
skills/ commands/ Claude Code skill and slash commands that `init` installs
patterns/         Pattern library for `archik patterns`
docs/             Logo, sample model, templates and advanced topics
.archik/          This project's own architecture
```

## When to use it

Use archik when a project has more than a few components, uses an AI agent that should reason about structure, needs folder loops found with real import evidence, or needs CI to fail on architecture drift. Skip it for one-file scripts, slide-deck diagrams (use Mermaid), or projects with no build or CI.

## Contributing

Read [CONTRIBUTING.md](./CONTRIBUTING.md) first.

Found a bug or have an idea? [Open an issue](https://github.com/bacharSalleh/archik/issues).

Branch flow:

- Do your work on a branch from `develop` and merge it back into `develop`.
- `main` is for releases. A release is a version tag such as `v0.22.3`, which publishes to npm. See [.github/RELEASING.md](./.github/RELEASING.md).
- Use conventional commits (`feat:`, `fix:`, `docs:`, …).

Before you open a pull request:

```bash
npm run typecheck
npm test
npm run build
node bin/archik.js validate    # after any change to .archik/*.archik.yaml
```

Changes that add, remove or rewire a node or edge must also update `.archik/main.archik.yaml`.

## License

MIT © [Bashar](https://github.com/bacharSalleh). See [LICENSE](./LICENSE).
