import renderTable, { toRows, describe } from "./index";

const fn = renderTable as typeof renderTable & {
  renderTable: typeof renderTable;
  toRows: typeof toRows;
  describe: typeof describe;
  default: typeof renderTable;
};
fn.renderTable = renderTable;
fn.toRows = toRows;
fn.describe = describe;
fn.default = renderTable;

(globalThis as unknown as { rendertable: typeof fn }).rendertable = fn;
