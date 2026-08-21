import { test } from "node:test";
import assert from "node:assert/strict";
import { toRows, describe as describeApi } from "../dist/index.js";

const eq = (got, want) => assert.deepEqual(got, want);

test("json array", () => {
  eq(toRows([{ a: 1 }]), [{ a: 1 }]);
});

test("nested object flattens to dot-columns", () => {
  eq(toRows({ a: { b: 1 } }), [{ "a.b": 1 }]);
});

test("jsonl with nested fields", () => {
  eq(toRows('{"a":1,"n":{"x":2}}\n{"a":3}'), [{ a: 1, "n.x": 2 }, { a: 3 }]);
});

test("csv with type coercion", () => {
  eq(toRows("name,age,ok\nAida,27,true"), [{ name: "Aida", age: 27, ok: true }]);
});

test("tsv auto-detected", () => {
  eq(toRows("name\tage\nAida\t27"), [{ name: "Aida", age: 27 }]);
});

test("semicolon auto-detected", () => {
  eq(toRows("name;age\nAida;27"), [{ name: "Aida", age: 27 }]);
});

test("pipe auto-detected", () => {
  eq(toRows("name|age\nAida|27"), [{ name: "Aida", age: 27 }]);
});

test("csv quoted fields with embedded delimiter and quotes", () => {
  eq(toRows('name,note\n"Ai,da","say ""hi"""'), [{ name: "Ai,da", note: 'say "hi"' }]);
});

test("matrix: first row is header", () => {
  eq(toRows([["name", "age"], ["Aida", 27]]), [{ name: "Aida", age: 27 }]);
});

test("matrix as json string", () => {
  eq(toRows('[["a","b"],[1,2]]'), [{ a: 1, b: 2 }]);
});

test("{columns, rows} with array rows", () => {
  eq(toRows({ columns: ["n", "q"], rows: [["gel", 4]] }), [{ n: "gel", q: 4 }]);
});

test("{columns, rows} with object rows and nesting", () => {
  eq(toRows({ columns: [{ name: "n" }], rows: [{ n: "gel", meta: { x: 1 } }] }), [
    { n: "gel", "meta.x": 1 },
  ]);
});

test("arrays of primitives join, arrays of objects stringify", () => {
  eq(toRows([{ tags: ["a", "b"], deep: [{ x: 1 }] }]), [
    { tags: "a, b", deep: '[{"x":1}]' },
  ]);
});

test("garbage input yields empty, never throws", () => {
  eq(toRows(42), []);
  eq(toRows(null), []);
});

test("describe() exposes full machine-readable API", () => {
  const d = describeApi();
  assert.equal(d.name, "renderTable");
  assert.ok(d.accepts.length >= 7);
  assert.ok(d.options.length >= 12);
  assert.ok(d.cssVariables.length >= 14);
  assert.ok(d.examples.length > 0);
});
