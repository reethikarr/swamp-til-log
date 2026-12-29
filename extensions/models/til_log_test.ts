import { assertEquals, assertThrows } from "jsr:@std/assert@1";
import { makeEntry, model, weeklyPost } from "./til_log.ts";

const now = new Date("2026-12-29T12:00:00Z");

Deno.test("makeEntry trims the line and lowercases the tag", () => {
  const e = makeEntry("  Rebase beats merge  ", " Git ", now);
  assertEquals(e.text, "Rebase beats merge");
  assertEquals(e.tag, "git");
  assertEquals(e.createdAt, now.toISOString());
});

Deno.test("makeEntry defaults the tag to general", () => {
  assertEquals(makeEntry("x", undefined, now).tag, "general");
});

Deno.test("makeEntry rejects empty and multi-line text", () => {
  assertThrows(() => makeEntry("   ", undefined, now));
  assertThrows(() => makeEntry("a\nb", undefined, now));
});

Deno.test("weeklyPost keeps only the last 7 days and groups by tag", () => {
  const entries = [
    { text: "old", tag: "git", createdAt: "2026-12-10T00:00:00Z" },
    { text: "a", tag: "git", createdAt: "2026-12-28T00:00:00Z" },
    { text: "b", tag: "chef", createdAt: "2026-12-27T00:00:00Z" },
    { text: "c", tag: "git", createdAt: "2026-12-23T00:00:00Z" },
  ];
  const p = weeklyPost(entries, now);
  assertEquals(p.count, 3);
  assertEquals(p.markdown.startsWith("---\n"), true);
  assertEquals(p.markdown.includes("draft: true"), true);
  assertEquals(p.markdown.includes("date: 2026-12-29"), true);
  assertEquals(p.markdown.includes("old"), false);
  const chef = p.markdown.indexOf("## chef");
  const git = p.markdown.indexOf("## git");
  assertEquals(chef > -1 && git > chef, true); // tags sorted
  assertEquals(p.markdown.includes("- a (2026-12-28)"), true);
});

Deno.test("weeklyPost with no entries says so", () => {
  const p = weeklyPost([], now);
  assertEquals(p.count, 0);
  assertEquals(p.markdown.includes("Nothing logged"), true);
});

Deno.test("extension type and methods", () => {
  assertEquals(model.type, "@reethikarr/til-log");
  const names = Object.keys(model.methods);
  assertEquals(names.sort(), ["add", "weekly"]);
});
