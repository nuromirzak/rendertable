<div align="center">

# rendertable

**Throw any data at one function, get back a real table.**

Sortable, searchable, filterable, accessible HTML tables from JSON, CSV, JSONL, or a matrix — nested objects unwrapped automatically. Zero dependencies, 5.6 KB, one function.

[![npm](https://img.shields.io/npm/v/rendertable?color=2563ff&label=npm)](https://www.npmjs.com/package/rendertable)
[![bundle size](https://img.shields.io/bundlejs/size/rendertable?color=2563ff&label=gzip)](https://bundlejs.com/?q=rendertable)
[![zero dependencies](https://img.shields.io/badge/dependencies-0-2563ff)](https://www.npmjs.com/package/rendertable?activeTab=dependencies)
[![types included](https://img.shields.io/npm/types/rendertable?color=2563ff)](https://www.npmjs.com/package/rendertable)
[![license MIT](https://img.shields.io/npm/l/rendertable?color=2563ff)](./LICENSE)

[Live demo &amp; sandbox](https://nuromirzak.github.io/rendertable/) · [Docs](./docs/reference.md) · [Philosophy](#philosophy)

</div>

```js
renderTable("#app", data);
```

That is the whole API. `data` can be any of these and `rendertable` figures out which:

```js
renderTable("#app", [{ id: 1, user: { name: "Aida", city: "Almaty" } }]); // JSON array
renderTable("#app", { name: "life-os", domains: { count: 7 } });          // single object
renderTable("#app", { columns: ["name", "qty"], rows: [["gel", 4]] });    // {columns, rows}
renderTable("#app", [["name", "age"], ["Aida", 27]]);                     // array of arrays
renderTable("#app", '[{"a":1},{"a":2}]');                                  // JSON string
renderTable("#app", '{"run":1}\n{"run":2}');                               // JSONL / NDJSON
renderTable("#app", "ticker\tpnl\nNVDA\t42.1");                            // CSV / TSV / ; / |
```

Delimited strings detect their own separator: comma, tab, semicolon, or pipe.

## Why rendertable

|  | rendertable | Grid.js 6.2 | Tabulator 6.5 |
| --- | --- | --- | --- |
| Bundle (gzip) | **5.6 KB** | 16.5 KB | 102 KB |
| Dependencies | **0** | 1 (Preact) | 0 |
| Polyfills / runtime helpers | **0** | virtual DOM runtime | — |
| Input shapes parsed natively | **7** | JSON array | JSON array |
| Machine-readable API for agents | **`describe()`** | — | — |

Sizes from [bundlephobia](https://bundlephobia.com), August 2026.

- **Zero attack surface.** No dependencies and no polyfills means nothing to compromise in a supply-chain attack and nothing to audit but one file.
- **SSR-safe.** Importing is side-effect-free; `toRows()` and `describe()` run in Node and server components. Only `renderTable` touches the DOM - call it in `useEffect` or a plain script.
- **CSP-friendly.** No external requests, no `eval`, no remote assets - it works inside strict sandboxes (Claude artifacts included).
- **Accessible by default.** `aria-sort`, keyboard-operable sorting, labeled inputs, live-region row counts - things most micro-table libraries skip.
- **AI-native.** Agents call `describe()` and generate a working table without reading docs.

## Philosophy

**"Throw data in, get a table out" - with zero ceremony.**

Most table libraries make you describe your table before you can see your data. `rendertable` inverts that. It is an opinionated data viewer, not a table construction kit, and it is built on five convictions:

- **Data-format-agnostic.** One entry point sniffs the shape. You think about your data, never about which parser to reach for.
- **Convention over configuration.** Sane defaults do the work: sort and search are on, columns are discovered from the data. Configuration exists only to *narrow or remove*, never to stand the table up from nothing.
- **Nested is a first-class citizen.** Real-world data is nested. Auto-unwrapping objects into `a.b.c` columns is not a feature flag, it is the baseline assumption.
- **Batteries included, not headless.** Headless tables trade every line of markup you write for control you rarely need. `rendertable` keeps the markup, semantics, and styling inside and exposes only behavior, because the goal is less code, not more.
- **A portable primitive.** Zero dependencies, one function, one theme-aware stylesheet. It runs anywhere JavaScript runs and is small enough to wrap - as a web component or a React component - without rewriting the core.

The value is not in what you can configure. It is in the 90% of cases that need no configuration at all.

## Install

```bash
npm install rendertable
```

```js
import { renderTable, toRows, describe } from "rendertable";
```

Or straight from a CDN, no build step:

```html
<script src="https://cdn.jsdelivr.net/npm/rendertable/dist/index.global.js"></script>
<div id="app"></div>
<script>
  rendertable.renderTable("#app", DATA);
</script>
```

## Documentation

The full API, every option, styling variables, and accessibility notes live in **[docs/reference.md](./docs/reference.md)**. A quick taste:

```js
renderTable("#app", csv, {
  hide: ["id", "address.*"],
  filters: { role: "eng" },
  dense: true,
  pageSize: 50,
  format: { salary: (v) => "$" + v },
});
```

- **Options** — `only`, `hide`, `filters`, `sortable`, `search`, `filterRow`, `dense`, `title`, `maxHeight`, `emptyText`, `pageSize`, `format`. → [reference](./docs/reference.md#configuration)
- **Styling** — every color/size is an `--at-*` CSS variable, theme-aware. → [reference](./docs/reference.md#styling) · [design system](./docs/design-system.md)
- **Accessibility** — real table semantics, keyboard sorting, live regions. → [reference](./docs/reference.md#accessibility)
- **For agents** — `describe()` returns the whole API as JSON. → [reference](./docs/reference.md#api)

## License

[MIT](./LICENSE) © Nurmukhammed Omirzak
