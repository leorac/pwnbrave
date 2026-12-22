import { test } from "node:test";
import assert from "node:assert/strict";
import { pickColor, isDisposable } from "../src/containers.js";
import { COLORS, buildRule, buildLinkRule } from "../src/rules.js";

const full = keep => Object.fromEntries(COLORS.map(color => [color, { color, keep }]));

test("new containers get the first color nobody uses", () => {
  assert.equal(pickColor({}), "blue");
  assert.equal(pickColor({ a: { color: "blue" }, b: { color: "green" } }), "cyan");
});

test("with six colors taken, closed one-offs give theirs back first", () => {
  const registry = { ...full(true), green: { color: "green" }, red: { color: "red" } };
  assert.equal(pickColor(registry, new Set(["green"])), "red");
});

test("then closed containers, and open ones only as a last resort", () => {
  assert.equal(pickColor(full(true), new Set(["blue", "cyan"])), "green");
  assert.ok(COLORS.includes(pickColor(full(true), new Set(COLORS))));
});

test("only closed containers never kept are disposable", () => {
  assert.equal(isDisposable("a", {}, new Set()), true);
  assert.equal(isDisposable("a", {}, new Set(["a"])), false);
  assert.equal(isDisposable("a", { keep: true }, new Set()), false);
});

test("a tab's own rule wins over the link rule", () => {
  const link = buildLinkRule("blue", "example.com", [7]);
  const tab = buildRule(2, 7, "red");
  assert.ok(tab.priority > link.priority);
  assert.notEqual(tab.id, link.id);
  assert.deepEqual(link.condition, {
    initiatorDomains: ["example.com"],
    excludedTabIds: [7],
    resourceTypes: ["main_frame"]
  });
});
