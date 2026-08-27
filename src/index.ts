export type TableData = unknown[] | Record<string, unknown> | string;

export type CellValue = string | number | boolean | null | undefined;

export type Row = Record<string, CellValue>;

export interface RenderOptions {
  /** Whitelist of column keys to show, in this exact order. Overrides auto-detected columns. */
  only?: string[];
  /** Column keys to exclude. Exact key ("id") or prefix wildcard ("address.*"). */
  hide?: string[];
  /** Initial per-column substring filters, keyed by column. */
  filters?: Record<string, string>;
  /** Enable click-to-sort on headers. Default true. */
  sortable?: boolean;
  /** Show the global search box. Default true. */
  search?: boolean;
  /** Show a per-column filter input row under the header. Default false. */
  filterRow?: boolean;
  /** Tighter cell padding. Default false. */
  dense?: boolean;
  /** Table caption, rendered as an accessible <caption>. */
  title?: string;
  /** CSS max-height for the scroll body (e.g. "60vh"); enables a sticky header. */
  maxHeight?: string;
  /** Text shown when no rows match. Default "No matching rows". */
  emptyText?: string;
  /** Rows per page. Pagination is off when unset; all rows render. */
  pageSize?: number;
  /** Per-column cell formatters, keyed by column, returning the display string. */
  format?: Record<string, (value: CellValue, row: Row) => string>;
}

export interface TableHandle {
  /** Re-render the current view. */
  redraw: () => void;
  /** The root element the table was mounted into. */
  element: HTMLElement;
}

export interface ApiOption {
  name: keyof RenderOptions;
  type: string;
  default: string | boolean | null;
  description: string;
}

export interface ApiDescription {
  name: string;
  summary: string;
  signature: string;
  accepts: string[];
  options: ApiOption[];
  cssVariables: { name: string; default: string; controls: string }[];
  examples: string[];
}

function detectDelimiter(text: string): string {
  const nl = text.indexOf("\n");
  const first = nl === -1 ? text : text.slice(0, nl);
  let best = ",";
  let bestCount = 0;
  for (const c of ["\t", ";", "|", ","]) {
    const n = first.split(c).length - 1;
    if (n > bestCount) {
      best = c;
      bestCount = n;
    }
  }
  return best;
}

function parseDSV(text: string): Row[] {
  text = text.replace(/^\uFEFF/, "");
  const delim = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let i = 0;
  let inQuotes = false;
  while (i < text.length) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += c;
      i++;
      continue;
    }
    if (c === '"') {
      inQuotes = true;
      i++;
      continue;
    }
    if (c === delim) {
      row.push(field);
      field = "";
      i++;
      continue;
    }
    if (c === "\r") {
      i++;
      continue;
    }
    if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i++;
      continue;
    }
    field += c;
    i++;
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  if (!rows.length) return [];
  const header = rows.shift()!.map((h) => h.trim());
  return rows
    .filter((r) => r.length && !(r.length === 1 && r[0] === ""))
    .map((r) => {
      const o: Row = {};
      header.forEach((h, idx) => {
        o[h] = coerce(r[idx]);
      });
      return o;
    });
}

function parseJSONL(text: string): unknown[] | null {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return null;
  const out: unknown[] = [];
  for (const l of lines) {
    if (l[0] !== "{" && l[0] !== "[") return null;
    try {
      out.push(JSON.parse(l));
    } catch {
      return null;
    }
  }
  return out;
}

function coerce(v: string | undefined): CellValue {
  if (v == null) return "";
  const t = v.trim();
  if (t === "") return "";
  if (t === "true") return true;
  if (t === "false") return false;
  if (t === "null") return null;
  if (/^-?\d+(\.\d+)?$/.test(t) && t.length < 16) return Number(t);
  return v;
}

function toCell(v: unknown): CellValue {
  if (v === null || v === undefined) return v as CellValue;
  if (typeof v === "object") return JSON.stringify(v);
  return v as CellValue;
}

function flatten(obj: Record<string, unknown>, prefix = "", out: Row = {}): Row {
  for (const k in obj) {
    if (!Object.prototype.hasOwnProperty.call(obj, k)) continue;
    const key = prefix ? prefix + "." + k : k;
    const v = obj[k];
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      flatten(v as Record<string, unknown>, key, out);
    } else if (Array.isArray(v)) {
      out[key] = v.every((x) => x === null || typeof x !== "object")
        ? v.join(", ")
        : JSON.stringify(v);
    } else {
      out[key] = v as CellValue;
    }
  }
  return out;
}

interface ColumnsRows {
  columns: unknown[];
  rows: unknown[];
}

function isColumnsRows(d: unknown): d is ColumnsRows {
  return (
    !!d &&
    typeof d === "object" &&
    !Array.isArray(d) &&
    Array.isArray((d as ColumnsRows).columns) &&
    Array.isArray((d as ColumnsRows).rows)
  );
}

function fromColumnsRows(d: ColumnsRows): Row[] {
  const names = d.columns.map((c) =>
    c !== null && typeof c === "object"
      ? String((c as Record<string, unknown>).name ?? (c as Record<string, unknown>).label ?? "")
      : String(c),
  );
  return d.rows.map((r) => {
    if (Array.isArray(r)) {
      const o: Row = {};
      names.forEach((n, i) => {
        o[n] = toCell(r[i]);
      });
      return o;
    }
    if (r !== null && typeof r === "object") return flatten(r as Record<string, unknown>);
    return { value: toCell(r) };
  });
}

function isMatrix(d: unknown[]): d is unknown[][] {
  return d.length > 1 && d.every((r) => Array.isArray(r));
}

function fromMatrix(d: unknown[][]): Row[] {
  const header = d[0].map(String);
  return d.slice(1).map((r) => {
    const o: Row = {};
    header.forEach((h, i) => {
      o[h] = toCell(r[i]);
    });
    return o;
  });
}

function normalize(data: TableData): Row[] {
  let d: unknown = data;
  if (typeof d === "string") {
    const str = d;
    const t = str.trim();
    if (t[0] === "{" || t[0] === "[") {
      try {
        d = JSON.parse(t);
      } catch {
        d = parseJSONL(t) ?? parseDSV(str);
      }
    } else {
      d = parseDSV(str);
    }
  }
  if (isColumnsRows(d)) return fromColumnsRows(d);
  if (d && !Array.isArray(d) && typeof d === "object") d = [d];
  if (!Array.isArray(d)) return [];
  if (isMatrix(d)) return fromMatrix(d);
  return d.map((r) =>
    r !== null && typeof r === "object"
      ? flatten(r as Record<string, unknown>)
      : { value: r as CellValue },
  );
}

/**
 * Parse any supported input into flat row objects without rendering anything.
 * Accepts everything {@link renderTable} accepts: JSON array, single object,
 * `{columns, rows}` object, array of arrays (first row = header), JSON string,
 * JSONL/NDJSON string, or a CSV/TSV/`;`/`|`-delimited string (delimiter
 * auto-detected). Nested objects flatten into dot-keys.
 */
export function toRows(data: TableData): Row[] {
  return normalize(data);
}

function columnsOf(rows: Row[]): string[] {
  const seen: string[] = [];
  const set: Record<string, 1> = Object.create(null);
  rows.forEach((r) => {
    for (const k in r)
      if (!set[k]) {
        set[k] = 1;
        seen.push(k);
      }
  });
  return seen;
}

function matchHide(col: string, hide: string[]): boolean {
  return hide.some((h) =>
    h.endsWith(".*") ? col === h.slice(0, -2) || col.startsWith(h.slice(0, -1)) : col === h,
  );
}

function cellText(v: CellValue): string {
  if (v === null) return "null";
  if (v === undefined || v === "") return "";
  return String(v);
}

function cmp(a: CellValue, b: CellValue): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  const sa = cellText(a);
  const sb = cellText(b);
  const fa = parseFloat(sa);
  const fb = parseFloat(sb);
  if (!isNaN(fa) && !isNaN(fb) && String(fa) === sa && String(fb) === sb) return fa - fb;
  return sa.localeCompare(sb, undefined, { numeric: true });
}

const CSS_ID = "__rendertable_css";

const CSS = `
.at-wrap{
  color-scheme:light dark;
  font-family:var(--at-font,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif);
  font-size:var(--at-size,13px);
  line-height:1.45;
  color:var(--at-fg,light-dark(#1b1b1f,#e8e8ea));
}
:root[data-theme="dark"] .at-wrap{color-scheme:dark}
:root[data-theme="light"] .at-wrap{color-scheme:light}
.at-wrap *{box-sizing:border-box}
.at-wrap :focus-visible{outline:2px solid var(--at-accent,light-dark(#3b4ff2,#8b95ff));outline-offset:-2px}
.at-tools{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;align-items:center}
.at-search{flex:1;min-width:160px;padding:6px 10px;border:1px solid var(--at-border,light-dark(#d5d5d9,#33333a));border-radius:calc(var(--at-radius,10px) - 2px);background:var(--at-input-bg,light-dark(#fff,#1c1c20));color:inherit;font:inherit}
.at-cols{position:relative}
.at-colsbtn{padding:6px 10px;border:1px solid var(--at-border,light-dark(#d5d5d9,#33333a));border-radius:calc(var(--at-radius,10px) - 2px);background:var(--at-input-bg,light-dark(#fff,#1c1c20));color:inherit;cursor:pointer;font:inherit}
.at-colsmenu{position:absolute;right:0;top:calc(100% + 4px);z-index:5;background:var(--at-input-bg,light-dark(#fff,#1c1c20));border:1px solid var(--at-border,light-dark(#d5d5d9,#33333a));border-radius:calc(var(--at-radius,10px) - 2px);padding:6px;max-height:260px;overflow:auto;box-shadow:0 8px 24px rgba(0,0,0,.15);min-width:180px}
.at-colsmenu label{display:flex;gap:8px;align-items:center;padding:4px 6px;border-radius:6px;cursor:pointer;white-space:nowrap}
.at-colsmenu label:hover{background:var(--at-hover,light-dark(#f2f2f5,#2a2a31))}
.at-scroll{overflow:auto;border:1px solid var(--at-border,light-dark(#e4e4e8,#33333a));border-radius:var(--at-radius,10px);background:var(--at-bg,transparent)}
table.at{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}
table.at caption{text-align:left;font-weight:600;padding:var(--at-pad-y,8px) var(--at-pad-x,12px);caption-side:top}
table.at th,table.at td{text-align:left;padding:var(--at-pad-y,8px) var(--at-pad-x,12px);border-bottom:1px solid var(--at-border,light-dark(#ececee,#33333a));vertical-align:top;max-width:var(--at-cell-max,420px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
table.at.dense{--at-pad-y:4px;--at-pad-x:8px}
table.at thead th{position:sticky;top:0;background:var(--at-head,light-dark(#f6f6f8,#232329));font-weight:600;z-index:1}
table.at thead th.sort{padding:0}
.at-sortbtn{display:flex;width:100%;align-items:center;gap:4px;padding:var(--at-pad-y,8px) var(--at-pad-x,12px);background:none;border:0;font:inherit;font-weight:600;color:inherit;cursor:pointer;text-align:left}
.at-sortbtn:hover{background:var(--at-hover,light-dark(#f0f0f3,#2a2a31))}
.at-arrow{opacity:.45;font-size:10px}
th[aria-sort="ascending"] .at-arrow,th[aria-sort="descending"] .at-arrow{opacity:1;color:var(--at-accent,light-dark(#3b4ff2,#8b95ff))}
table.at tbody tr:hover{background:var(--at-hover,light-dark(#f6f6f8,#2a2a31))}
table.at td.num{text-align:right}
table.at td.null,table.at td.empty{color:var(--at-muted,light-dark(#9a9aa2,#8a8a92));font-style:italic}
.at-filter input{width:100%;padding:3px 6px;border:1px solid var(--at-border,light-dark(#d5d5d9,#33333a));border-radius:6px;background:var(--at-input-bg,light-dark(#fff,#1c1c20));color:inherit;font:inherit;font-size:11px;font-weight:400}
.at-empty{padding:18px;text-align:center;color:var(--at-muted,light-dark(#9a9aa2,#8a8a92))}
.at-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px}
.at-count{font-size:11px;color:var(--at-muted,light-dark(#8a8a92,#8a8a92))}
.at-pager{display:flex;align-items:center;gap:6px}
.at-pagebtn{padding:2px 9px;border:1px solid var(--at-border,light-dark(#d5d5d9,#33333a));border-radius:6px;background:var(--at-input-bg,light-dark(#fff,#1c1c20));color:inherit;cursor:pointer;font:inherit}
.at-pagebtn:disabled{opacity:.4;cursor:default}
.at-pagelabel{font-size:11px;color:var(--at-muted,light-dark(#8a8a92,#8a8a92));font-variant-numeric:tabular-nums}
`;

function injectCSS(doc: Document): void {
  if (doc.getElementById(CSS_ID)) return;
  const s = doc.createElement("style");
  s.id = CSS_ID;
  s.textContent = CSS;
  doc.head.appendChild(s);
}

function cssEsc(s: string): string {
  return s.replace(/["\\]/g, "\\$&");
}

/**
 * Render any supported data shape into a sortable, searchable, filterable,
 * accessible HTML table. Nested objects unwrap into dot-columns. Zero
 * dependencies; one theme-aware stylesheet injected on first call, fully
 * customizable via `--at-*` CSS variables.
 *
 * @param target CSS selector or the element to mount into.
 * @param data JSON array, single object, `{columns, rows}` object, array of
 * arrays (first row = header), JSON string, JSONL/NDJSON string, or a
 * delimiter-separated string (`,` `\t` `;` `|` auto-detected).
 * @param opts Optional configuration; see {@link RenderOptions}.
 * @returns A {@link TableHandle} with `redraw()` and the root `element`.
 */
export function renderTable(
  target: string | HTMLElement,
  data: TableData,
  opts: RenderOptions = {},
): TableHandle {
  const el =
    typeof target === "string" ? (document.querySelector(target) as HTMLElement | null) : target;
  if (!el) throw new Error("renderTable: target not found");
  injectCSS(el.ownerDocument || document);

  const rows = normalize(data);
  let cols = columnsOf(rows);
  if (opts.only && opts.only.length) cols = opts.only.filter((c) => cols.indexOf(c) !== -1);
  const hide = opts.hide || [];
  let visible = cols.filter((c) => !matchHide(c, hide));

  const sortable = opts.sortable !== false;
  const showSearch = opts.search !== false;
  const filterRow = !!opts.filterRow;
  const dense = !!opts.dense;
  const fmt = opts.format || {};

  let search = "";
  const colFilters: Record<string, string> = Object.assign({}, opts.filters || {});
  let sortCol: string | null = null;
  let sortDir = 1;
  const pageSize = opts.pageSize && opts.pageSize > 0 ? Math.floor(opts.pageSize) : 0;
  let page = 0;
  // draw() rebuilds the whole <table>, destroying the filter inputs. Remember which
  // filter column was focused (and its caret) so we can restore it after the redraw.
  let focusFilter: { col: string; start: number | null; end: number | null } | null = null;

  const numeric: Record<string, boolean> = {};
  visible.forEach((c) => {
    const vals = rows.map((r) => r[c]).filter((v) => v !== "" && v != null);
    numeric[c] = vals.length > 0 && vals.every((v) => typeof v === "number");
  });

  el.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "at-wrap";
  el.appendChild(wrap);

  const tools = document.createElement("div");
  tools.className = "at-tools";
  wrap.appendChild(tools);

  if (showSearch) {
    const inp = document.createElement("input");
    inp.className = "at-search";
    inp.type = "search";
    inp.placeholder = "Search…";
    inp.setAttribute("aria-label", "Search table");
    inp.addEventListener("input", () => {
      search = inp.value.toLowerCase();
      page = 0;
      draw();
    });
    tools.appendChild(inp);
  }

  const colsBox = document.createElement("div");
  colsBox.className = "at-cols";
  const colsBtn = document.createElement("button");
  colsBtn.className = "at-colsbtn";
  colsBtn.type = "button";
  colsBtn.textContent = "Columns";
  colsBtn.setAttribute("aria-haspopup", "true");
  colsBtn.setAttribute("aria-expanded", "false");
  const menu = document.createElement("div");
  menu.className = "at-colsmenu";
  menu.style.display = "none";
  function setMenu(open: boolean): void {
    menu.style.display = open ? "block" : "none";
    colsBtn.setAttribute("aria-expanded", String(open));
  }
  cols.forEach((c) => {
    const lab = document.createElement("label");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = visible.indexOf(c) !== -1;
    cb.setAttribute("data-c", c);
    cb.addEventListener("change", () => {
      visible = cols.filter((x) => {
        const b = menu.querySelector<HTMLInputElement>('input[data-c="' + cssEsc(x) + '"]');
        return b ? b.checked : false;
      });
      draw();
    });
    lab.appendChild(cb);
    lab.appendChild(document.createTextNode(" " + c));
    menu.appendChild(lab);
  });
  colsBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    setMenu(menu.style.display === "none");
  });
  document.addEventListener("click", () => setMenu(false));
  menu.addEventListener("click", (e) => e.stopPropagation());
  menu.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      setMenu(false);
      colsBtn.focus();
    }
  });
  colsBox.appendChild(colsBtn);
  colsBox.appendChild(menu);
  tools.appendChild(colsBox);

  const scroll = document.createElement("div");
  scroll.className = "at-scroll";
  scroll.setAttribute("tabindex", "0");
  scroll.setAttribute("role", "region");
  scroll.setAttribute("aria-label", opts.title || "Data table");
  if (opts.maxHeight) scroll.style.maxHeight = opts.maxHeight;
  wrap.appendChild(scroll);
  const table = document.createElement("table");
  table.className = "at" + (dense ? " dense" : "");
  scroll.appendChild(table);

  const foot = document.createElement("div");
  foot.className = "at-foot";
  wrap.appendChild(foot);

  const count = document.createElement("div");
  count.className = "at-count";
  count.setAttribute("aria-live", "polite");
  foot.appendChild(count);

  let pageLabel: HTMLElement | null = null;
  let prevBtn: HTMLButtonElement | null = null;
  let nextBtn: HTMLButtonElement | null = null;
  if (pageSize) {
    const pager = document.createElement("div");
    pager.className = "at-pager";
    prevBtn = document.createElement("button");
    prevBtn.className = "at-pagebtn";
    prevBtn.type = "button";
    prevBtn.textContent = "‹";
    prevBtn.setAttribute("aria-label", "Previous page");
    prevBtn.addEventListener("click", () => {
      page--;
      draw();
    });
    pageLabel = document.createElement("span");
    pageLabel.className = "at-pagelabel";
    nextBtn = document.createElement("button");
    nextBtn.className = "at-pagebtn";
    nextBtn.type = "button";
    nextBtn.textContent = "›";
    nextBtn.setAttribute("aria-label", "Next page");
    nextBtn.addEventListener("click", () => {
      page++;
      draw();
    });
    pager.appendChild(prevBtn);
    pager.appendChild(pageLabel);
    pager.appendChild(nextBtn);
    foot.appendChild(pager);
  }

  function filteredRows(): Row[] {
    let out = rows;
    const cf = Object.keys(colFilters).filter((k) => colFilters[k] !== "" && colFilters[k] != null);
    if (cf.length)
      out = out.filter((r) =>
        cf.every(
          (k) => cellText(r[k]).toLowerCase().indexOf(String(colFilters[k]).toLowerCase()) !== -1,
        ),
      );
    if (search)
      out = out.filter((r) =>
        visible.some((c) => cellText(r[c]).toLowerCase().indexOf(search) !== -1),
      );
    if (sortCol !== null) {
      const sc = sortCol;
      out = out.slice().sort((a, b) => cmp(a[sc], b[sc]) * sortDir);
    }
    return out;
  }

  function draw(): void {
    table.innerHTML = "";

    if (opts.title) {
      const cap = document.createElement("caption");
      cap.textContent = opts.title;
      table.appendChild(cap);
    }

    const thead = document.createElement("thead");
    const htr = document.createElement("tr");
    visible.forEach((c) => {
      const th = document.createElement("th");
      th.setAttribute("scope", "col");
      if (sortable) {
        th.className = "sort";
        th.setAttribute(
          "aria-sort",
          sortCol === c ? (sortDir === 1 ? "ascending" : "descending") : "none",
        );
        const btn = document.createElement("button");
        btn.className = "at-sortbtn";
        btn.type = "button";
        btn.addEventListener("click", () => {
          if (sortCol === c) sortDir = -sortDir;
          else {
            sortCol = c;
            sortDir = 1;
          }
          draw();
        });
        const label = document.createElement("span");
        label.textContent = c;
        const arrow = document.createElement("span");
        arrow.className = "at-arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = sortCol === c ? (sortDir === 1 ? "▲" : "▼") : "↕";
        btn.appendChild(label);
        btn.appendChild(arrow);
        th.appendChild(btn);
      } else {
        th.textContent = c;
      }
      htr.appendChild(th);
    });
    thead.appendChild(htr);

    if (filterRow) {
      const ftr = document.createElement("tr");
      ftr.className = "at-filter";
      visible.forEach((c) => {
        const th = document.createElement("th");
        const inp = document.createElement("input");
        inp.type = "search";
        inp.placeholder = "filter…";
        inp.setAttribute("aria-label", "Filter " + c);
        inp.value = colFilters[c] || "";
        inp.addEventListener("input", () => {
          colFilters[c] = inp.value;
          page = 0;
          focusFilter = { col: c, start: inp.selectionStart, end: inp.selectionEnd };
          draw();
        });
        inp.addEventListener("click", (e) => e.stopPropagation());
        th.appendChild(inp);
        if (focusFilter && focusFilter.col === c) {
          const f = focusFilter;
          focusFilter = null;
          inp.focus();
          try {
            inp.setSelectionRange(f.start, f.end);
          } catch (e) {
            /* setSelectionRange throws on some input types; focus alone is fine */
          }
        }
        ftr.appendChild(th);
      });
      thead.appendChild(ftr);
    }
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    const data2 = filteredRows();
    let pageRows = data2;
    if (pageSize) {
      const totalPages = Math.max(1, Math.ceil(data2.length / pageSize));
      page = Math.min(Math.max(page, 0), totalPages - 1);
      pageRows = data2.slice(page * pageSize, (page + 1) * pageSize);
      if (pageLabel) pageLabel.textContent = page + 1 + " / " + totalPages;
      if (prevBtn) prevBtn.disabled = page === 0;
      if (nextBtn) nextBtn.disabled = page >= totalPages - 1;
    }
    pageRows.forEach((r) => {
      const tr = document.createElement("tr");
      visible.forEach((c) => {
        const td = document.createElement("td");
        const v = r[c];
        if (fmt[c]) {
          td.textContent = fmt[c](v, r);
        } else if (v === null) {
          td.textContent = "null";
          td.className = "null";
        } else if (v === undefined || v === "") {
          td.textContent = "";
          td.className = "empty";
        } else {
          td.textContent = String(v);
          if (numeric[c]) td.className = "num";
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);

    const old = scroll.querySelector(".at-empty");
    if (old) old.remove();
    if (!data2.length) {
      const er = document.createElement("div");
      er.className = "at-empty";
      er.textContent = opts.emptyText || "No matching rows";
      scroll.appendChild(er);
    }
    count.textContent = data2.length + " / " + rows.length + " rows · " + visible.length + " cols";
  }

  draw();
  return { redraw: draw, element: wrap };
}

const API: ApiDescription = {
  name: "renderTable",
  summary:
    "Render any JSON, JSONL, CSV/TSV, matrix, or {columns, rows} data into a sortable, searchable, filterable, accessible HTML table with nested fields auto-unwrapped.",
  signature:
    "renderTable(target: string | HTMLElement, data: TableData, opts?: RenderOptions): TableHandle",
  accepts: [
    "JSON array of objects",
    "single object",
    "{columns, rows} object (rows as arrays or objects)",
    "array of arrays (first row = header)",
    "JSON string",
    "JSONL / NDJSON string",
    "delimiter-separated string (comma, tab, semicolon, pipe — auto-detected)",
  ],
  options: [
    { name: "only", type: "string[]", default: null, description: "Whitelist of column keys to show, in order." },
    { name: "hide", type: "string[]", default: null, description: 'Exclude columns; exact key or prefix wildcard "a.*".' },
    { name: "filters", type: "Record<string,string>", default: null, description: "Initial per-column substring filters." },
    { name: "sortable", type: "boolean", default: true, description: "Click-to-sort on headers." },
    { name: "search", type: "boolean", default: true, description: "Global search box." },
    { name: "filterRow", type: "boolean", default: false, description: "Per-column filter input row." },
    { name: "dense", type: "boolean", default: false, description: "Tighter cell padding." },
    { name: "title", type: "string", default: null, description: "Accessible <caption> above the table." },
    { name: "maxHeight", type: "string", default: null, description: "Scroll-body max-height; sticky header." },
    { name: "emptyText", type: "string", default: null, description: "Text shown when no rows match." },
    { name: "pageSize", type: "number", default: null, description: "Rows per page; adds pager controls. Off when unset." },
    { name: "format", type: "Record<string,(value,row)=>string>", default: null, description: "Per-column cell formatters." },
  ],
  cssVariables: [
    { name: "--at-font", default: "ui-sans-serif, system-ui, sans-serif", controls: "font family" },
    { name: "--at-size", default: "13px", controls: "base font size" },
    { name: "--at-fg", default: "light-dark(#1b1b1f, #e8e8ea)", controls: "text color" },
    { name: "--at-muted", default: "light-dark(#9a9aa2, #8a8a92)", controls: "secondary text, null/empty cells" },
    { name: "--at-accent", default: "light-dark(#3b4ff2, #8b95ff)", controls: "sort indicator, focus outline" },
    { name: "--at-border", default: "light-dark(#e4e4e8, #33333a)", controls: "all borders" },
    { name: "--at-bg", default: "transparent", controls: "table background" },
    { name: "--at-head", default: "light-dark(#f6f6f8, #232329)", controls: "header background" },
    { name: "--at-hover", default: "light-dark(#f6f6f8, #2a2a31)", controls: "row and header hover" },
    { name: "--at-input-bg", default: "light-dark(#fff, #1c1c20)", controls: "search, filter, menu backgrounds" },
    { name: "--at-radius", default: "10px", controls: "corner radius" },
    { name: "--at-pad-y", default: "8px", controls: "cell vertical padding" },
    { name: "--at-pad-x", default: "12px", controls: "cell horizontal padding" },
    { name: "--at-cell-max", default: "420px", controls: "cell max width before ellipsis" },
  ],
  examples: [
    "renderTable('#app', jsonArray)",
    "renderTable('#app', csvOrTsvString, { hide: ['id', 'address.*'], dense: true })",
    "renderTable('#app', jsonlString, { title: 'LLM runs', pageSize: 50 })",
    "renderTable(el, { columns: ['name', 'qty'], rows: [['gel', 4]] })",
    "renderTable(el, obj, { only: ['name', 'salary'], format: { salary: v => '$' + v } })",
    "toRows(anySupportedInput)",
  ],
};

/**
 * Return a machine-readable description of the public API: the signature,
 * every accepted data shape, every option, and every `--at-*` CSS variable
 * with type, default, and purpose. Intended for LLM agents and tooling to
 * consume without reading docs.
 */
export function describe(): ApiDescription {
  return JSON.parse(JSON.stringify(API));
}

export default renderTable;
