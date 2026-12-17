import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseMarkdown, slugId, inlineTokens } from "../src/lib/markdown-lite.js";

test("headings, lists, checkboxes and bold-only lines parse", () => {
  const b = parseMarkdown("# 1. ONE\n\n## 1.1 Sub\n\nText here.\n\n- a\n- b\n\n1. x\n2. y\n\n- [ ] done\n\n**Stage 1**\n\nBody");
  assert.deepEqual(b.map((x) => x.type), ["h2", "h3", "p", "ul", "ol", "check", "h4", "p"]);
  assert.deepEqual(b[3].items, ["a", "b"]);
});
test("raw HTML stays plain text data, never markup", () => assert.deepEqual(parseMarkdown("<script>alert(1)</script>"), [{ type: "p", text: "<script>alert(1)</script>" }]));
test("inline bold and italic are tokenised", () => assert.deepEqual(inlineTokens("a **b** *c*"), [{ t: "text", v: "a " }, { t: "b", v: "b" }, { t: "text", v: " " }, { t: "i", v: "c" }]));
test("section anchors", () => { assert.equal(slugId("7. TECHNICAL"), "section-7"); assert.equal(slugId("OUR COMMITMENT"), "our-commitment"); });

test("the publishing guidelines document is complete: sections 1 to 20 in order plus the closing commitment", () => {
  const blocks = parseMarkdown(readFileSync(new URL("../content/publishing-guidelines.md", import.meta.url), "utf8"));
  const h2 = blocks.filter((b) => b.type === "h2").map((b) => b.text);
  assert.equal(h2.length, 21);
  for (let i = 1; i <= 20; i++) assert.ok(h2[i - 1].startsWith(`${i}. `), `section ${i} missing or out of order: ${h2[i - 1]}`);
  assert.equal(h2[20], "OUR COMMITMENT");
  assert.equal(blocks.filter((b) => b.type === "check")[0].items.length, 15);
  const text = JSON.stringify(blocks);
  assert.ok(!/First Light Studio(?!s)/.test(text), "brand name must read First Light Studios");
});
