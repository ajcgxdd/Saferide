import assert from "node:assert/strict";
import test from "node:test";
import { coordinate, readObject, textField, validateId, InputError } from "../src/lib/validation.ts";

test("coordinates accept boundaries and numeric query strings", () => {
  for (const n of [-90, 0, 90]) assert.equal(coordinate(String(n), "lat"), n);
  assert.equal(coordinate(-180, "lng"), -180);
  assert.equal(coordinate(180, "lng"), 180);
});

test("absent and out-of-range fixes cannot become valid locations", () => {
  for (const n of [null, undefined, "", " ", false, [], {}, NaN, Infinity, 91]) {
    assert.throws(() => coordinate(n, "lat"), InputError);
  }
  assert.throws(() => coordinate(-181, "lng"), InputError);
});

test("payloads must be JSON objects", async () => {
  for (const body of ["null", "[]", "true", "{"]) {
    await assert.rejects(readObject(new Request("https://example.test", { method: "POST", body })), InputError);
  }
  assert.deepEqual(await readObject(new Request("https://example.test", { method: "POST", body: '{"name":"Sam"}' })), { name: "Sam" });
});

test("text fields preserve existing length limits and reject invalid types", () => {
  assert.equal(textField("  Sam  ", "name", 2), "Sa");
  assert.equal(textField(undefined, "relation", 40, "Contact"), "Contact");
  for (const value of ["  ", false, 7]) assert.throws(() => textField(value, "name", 80), InputError);
});

test("malformed record IDs fail before database access", () => {
  assert.doesNotThrow(() => validateId(crypto.randomUUID()));
  assert.throws(() => validateId("invalid"), InputError);
});
