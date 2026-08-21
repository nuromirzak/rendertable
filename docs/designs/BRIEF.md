# rendertable landing — shared content brief

Every design variant renders THIS content. Order of sections b/c/d, headings, and tone may vary by theme; facts and code may not.

## a. Hero (must be first)
- Name: **rendertable**
- Thesis line: "Throw any data at one function and get back a sortable, searchable, accessible HTML table."
- Short install command visibly in hero: `npm i rendertable` (a theme may instead show `<script src="https://cdn.jsdelivr.net/npm/rendertable/dist/index.global.js">`)
- LIVE DEMO in hero: editable input with format chips (JSON / CSV / TSV / JSONL / {columns, rows}) feeding a real `rendertable.renderTable` output. The demo must work.
- Facts line: `5.6 KB gzip · 0 dependencies · 0 polyfills · 7 input shapes · 1 function`

## b. Why rendertable
Comparison table:

|  | rendertable | Grid.js 6.2 | Tabulator 6.5 |
| --- | --- | --- | --- |
| Bundle (gzip) | **5.6 KB** | 16.5 KB | 102 KB |
| Dependencies | **0** | 1 (Preact) | 0 |
| Input shapes parsed | **7** | 1 | 1 |
| Machine-readable API | **describe()** | — | — |

Caption: "Sizes from bundlephobia, August 2026."

Five points:
- **Zero attack surface** — no deps, no polyfills: nothing to compromise, one file to audit.
- **SSR-safe** — importing is side-effect-free; `toRows()` and `describe()` run on the server; only `renderTable` touches the DOM.
- **CSP-friendly** — no external requests, no eval; works in strict sandboxes.
- **Accessible by default** — aria-sort, keyboard-operable sorting, labeled inputs, live-region row counts.
- **AI-native** — agents call `describe()` and get the whole API as JSON.

## c. Install
```
npm install rendertable
import { renderTable, toRows, describe } from "rendertable";
```
```
<script src="https://cdn.jsdelivr.net/npm/rendertable/dist/index.global.js"></script>
rendertable.renderTable("#app", data);
```
CTAs: "Open the sandbox" → `../../play/` and "All options" → `https://github.com/nuromirzak/rendertable#configuration`

## d. Philosophy
Thesis: "Throw data in, get a table out — with zero ceremony." An opinionated data viewer, not a table construction kit.
Five convictions (short forms allowed):
- **Data-format-agnostic** — one entry point sniffs the shape.
- **Convention over configuration** — config only narrows, never builds.
- **Nested is first-class** — unwrapping into a.b.c columns is the baseline.
- **Batteries included, not headless** — the goal is less code, not more control.
- **A portable primitive** — runs anywhere JavaScript runs, small enough to wrap.
Closing line: "The value is not in what you can configure. It is in the 90% of cases that need no configuration at all."

## Chrome
- Nav: brand "rendertable" + links: sandbox (`../../play/`), github, npm.
- Footer: `MIT © Nurmukhammed Omirzak` + source + llms.txt links.

## Hard tech constraints
- One self-contained `index.html`. Vanilla HTML/CSS/JS. No frameworks, no build.
- Load the library with `<script src="../../rendertable.js"></script>` (path is correct from `docs/designs/<NN-slug>/index.html`).
- External assets: Google Fonts only.
- Demo wiring reference (adapt freely to the theme):

```html
<div id="out"></div>
<script src="../../rendertable.js"></script>
<script>
const SAMPLES = {
  "JSON": JSON.stringify([
    {id:1,name:"Aida",role:"eng",address:{city:"Almaty"},salary:4200},
    {id:2,name:"Timur",role:"pm",address:{city:"Astana"},salary:5100},
    {id:3,name:"Dana",role:"design",address:{city:"Almaty"},salary:3900}
  ],null,2),
  "CSV": "ticker,shares,pnl_pct\nNVDA,12,42.1\nSOXX,30,-3.4\nQCOM,20,8.7",
  "TSV": "city\televation\nAlmaty\t800\nBaku\t28",
  "JSONL": '{"run":1,"score":{"acc":0.91}}\n{"run":2,"score":{"acc":0.93}}',
  "{columns, rows}": JSON.stringify({columns:["item","qty"],rows:[["gel",4],["cap",1]]},null,2)
};
rendertable.renderTable("#out", SAMPLES["JSON"], { hide: ["id"], dense: true });
</script>
```

- The library's table adopts theme colors via CSS variables set on any ancestor:
  `--at-font, --at-size, --at-fg, --at-muted, --at-accent, --at-border, --at-bg, --at-head, --at-hover, --at-input-bg, --at-radius, --at-pad-y, --at-pad-x, --at-cell-max`.
  Set these so the demo table looks native to the theme.
- Responsive down to mobile; visible keyboard focus; `prefers-reduced-motion` respected.
- No code comments.
