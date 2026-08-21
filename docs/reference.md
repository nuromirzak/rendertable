# rendertable — reference

Full API, configuration, styling, and accessibility. For the overview and philosophy, see the [README](../README.md).

## API

```js
import { renderTable, toRows, describe } from "rendertable";
```

- `renderTable(target, data, opts?)` → `{ redraw(), element }`. Renders into `target` (a CSS selector or element).
- `toRows(data)` → `Row[]`. Runs the same parsing pipeline without rendering — any supported input in, flat row objects out. DOM-free, safe on the server.
- `describe()` → `ApiDescription`. Machine-readable description of the whole API (signature, accepted shapes, options, CSS variables) for LLM agents and tooling.

`renderTable` returns a handle; call `handle.redraw()` to re-render, or read `handle.element` for the mounted root.

## Accepted data shapes

`data` can be any of these — `rendertable` detects which:

```js
renderTable("#app", [{ id: 1, user: { name: "Aida", city: "Almaty" } }]); // JSON array
renderTable("#app", { name: "life-os", domains: { count: 7 } });          // single object
renderTable("#app", { columns: ["name", "qty"], rows: [["gel", 4]] });    // {columns, rows}
renderTable("#app", [["name", "age"], ["Aida", 27]]);                     // array of arrays (first row = header)
renderTable("#app", '[{"a":1},{"a":2}]');                                  // JSON string
renderTable("#app", '{"run":1}\n{"run":2}');                               // JSONL / NDJSON
renderTable("#app", "ticker\tpnl\nNVDA\t42.1");                            // CSV / TSV / ; / |
```

Delimited strings detect their own separator (comma, tab, semicolon, pipe). Nested objects flatten into dot-columns (`user.city`). Arrays of primitives join; arrays of objects render as JSON.

## Configuration

Second argument is the data. Third argument is options — all optional.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `only` | `string[]` | all columns | Whitelist of column keys to show, in this exact order. |
| `hide` | `string[]` | none | Columns to exclude. Exact key (`"id"`) or prefix wildcard (`"address.*"`). |
| `filters` | `Record<string,string>` | none | Initial per-column substring filters, keyed by column. |
| `sortable` | `boolean` | `true` | Click-to-sort on headers. |
| `search` | `boolean` | `true` | Global search box. |
| `filterRow` | `boolean` | `false` | Per-column filter input row under the header. |
| `dense` | `boolean` | `false` | Tighter cell padding. |
| `title` | `string` | none | Accessible `<caption>` rendered above the table. |
| `maxHeight` | `string` | none | Scroll-body max-height (e.g. `"60vh"`); enables a sticky header. |
| `emptyText` | `string` | `"No matching rows"` | Text shown when no rows match. |
| `pageSize` | `number` | off | Rows per page; adds pager controls. All rows render when unset. |
| `format` | `Record<string,(value,row)=>string>` | none | Per-column cell formatters returning the display string. |

```js
renderTable("#app", csv, {
  hide: ["id", "address.*"],
  filters: { role: "eng" },
  dense: true,
  title: "Team",
  maxHeight: "60vh",
  format: { salary: (v) => "$" + v },
});
```

## Styling

Every visual knob is a CSS custom property. Set them on any ancestor of the mount point; each default carries its own light and dark value via `light-dark()`, and an explicit `data-theme="dark"` / `data-theme="light"` on `<html>` wins over the OS preference.

```css
#app {
  --at-accent: #0a7d4f;
  --at-head: #eef6f1;
  --at-font: "IBM Plex Sans", sans-serif;
  --at-radius: 4px;
}
```

| Variable | Default | Controls |
| --- | --- | --- |
| `--at-font` | `ui-sans-serif, system-ui, sans-serif` | font family |
| `--at-size` | `13px` | base font size |
| `--at-fg` | `light-dark(#1b1b1f, #e8e8ea)` | text color |
| `--at-muted` | `light-dark(#9a9aa2, #8a8a92)` | secondary text, null/empty cells |
| `--at-accent` | `light-dark(#3b4ff2, #8b95ff)` | sort indicator, focus outline |
| `--at-border` | `light-dark(#e4e4e8, #33333a)` | all borders |
| `--at-bg` | `transparent` | table background |
| `--at-head` | `light-dark(#f6f6f8, #232329)` | header background |
| `--at-hover` | `light-dark(#f6f6f8, #2a2a31)` | row and header hover |
| `--at-input-bg` | `light-dark(#fff, #1c1c20)` | search, filter, and menu backgrounds |
| `--at-radius` | `10px` | corner radius |
| `--at-pad-y` | `8px` | cell vertical padding |
| `--at-pad-x` | `12px` | cell horizontal padding |
| `--at-cell-max` | `420px` | cell max width before ellipsis |

For structural changes beyond variables, the stable class names (`.at-wrap`, `.at-scroll`, `table.at`, `.at-search`, `.at-sortbtn`, `.at-count`) accept any CSS. A ready-made Cobalt token set lives in [`tokens.css`](./tokens.css); see the [design system](./design-system.md).

## Accessibility

- Real `<table>` semantics: `<caption>` from `title`, `scope="col"` on headers.
- Sorting is keyboard-operable: each sortable header is a `<button>`, and the current order is announced via `aria-sort`.
- Search and per-column filters are labeled `type="search"` inputs.
- The column picker is a labeled toggle with `aria-expanded`, and Escape closes it.
- The scroll container is a focusable named region, so keyboard users can scroll wide tables.
- The row count updates through a polite live region.
- Focus is always visible via the `--at-accent` outline.

## SSR

Importing the module is side-effect-free — the stylesheet is injected only when `renderTable` is called. `toRows()` and `describe()` are DOM-free and run in Node and server components; call `renderTable` on the client (in `useEffect`, `onMount`, or a plain script).
