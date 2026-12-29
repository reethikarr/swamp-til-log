/**
 * `@reethikarr/til-log`: keep a one-line "today I learned" log and turn the
 * last 7 days into a markdown draft blog post. Local only, no network.
 *
 * @module
 */

import { z } from "npm:zod@4.4.3";

/** One logged line. */
export interface Entry {
  text: string;
  tag: string;
  createdAt: string;
}

/** Milliseconds in one day. */
const DAY_MS = 86_400_000;

/** Validate and normalize a single TIL line. */
export function makeEntry(
  text: string,
  tag: string | undefined,
  now: Date,
): Entry {
  const line = text.trim();
  if (!line) throw new Error("TIL text is empty");
  if (/[\r\n]/.test(line)) throw new Error("TIL must be a single line");
  return {
    text: line,
    tag: (tag ?? "").trim().toLowerCase() || "general",
    createdAt: now.toISOString(),
  };
}

/** Group entries from the last 7 days by tag into a draft post with front matter. */
export function weeklyPost(
  entries: Entry[],
  now: Date,
): { count: number; markdown: string } {
  const since = now.getTime() - 7 * DAY_MS;
  const recent = entries
    .filter((e) => {
      const t = Date.parse(e.createdAt);
      return t >= since && t <= now.getTime();
    })
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  const date = now.toISOString().slice(0, 10);
  const head = [
    "---",
    `title: "TIL: week ending ${date}"`,
    `date: ${date}`,
    "draft: true",
    "---",
    "",
  ];
  if (recent.length === 0) {
    return {
      count: 0,
      markdown: [...head, "Nothing logged this week."].join("\n") + "\n",
    };
  }
  const groups = new Map<string, Entry[]>();
  for (const e of recent) groups.set(e.tag, [...(groups.get(e.tag) ?? []), e]);
  const body: string[] = [];
  for (const tag of [...groups.keys()].sort()) {
    body.push(`## ${tag}`, "");
    for (const e of groups.get(tag)!) {
      body.push(`- ${e.text} (${e.createdAt.slice(0, 10)})`);
    }
    body.push("");
  }
  return { count: recent.length, markdown: [...head, ...body].join("\n") };
}

/** The subset of the swamp method context these methods use. */
type Context = {
  readModelData: (
    behavior: string,
    spec?: string,
  ) => Promise<{ attributes: unknown }[]>;
  writeResource: (
    spec: string,
    name: string,
    data: Record<string, unknown>,
  ) => Promise<unknown>;
};

/** The `@reethikarr/til-log` model: `entry` and `post` resources plus `add` and `weekly` methods. */
export const model = {
  type: "@reethikarr/til-log",
  version: "2026.12.29.1",
  globalArguments: z.object({}),
  /** Stored data shapes: `entry` (one TIL line) and `post` (generated draft). */
  resources: {
    entry: {
      description: "One today-I-learned line",
      schema: z.object({
        text: z.string(),
        tag: z.string(),
        createdAt: z.string(),
      }),
      lifetime: "infinite",
      garbageCollection: 1000,
    },
    post: {
      description: "Markdown draft blog post for the last 7 days",
      schema: z.object({
        count: z.number(),
        markdown: z.string(),
        generatedAt: z.string(),
      }),
      lifetime: "30d",
      garbageCollection: 10,
    },
  },
  /** Methods exposed to swamp: `add` and `weekly`. */
  methods: {
    /** Log one TIL line with an optional tag. */
    add: {
      description: "Log one TIL line, with an optional tag",
      arguments: z.object({
        text: z.string().describe("One line: what you learned"),
        tag: z.string().optional().describe("Optional tag, default general"),
      }),
      execute: async (
        args: { text: string; tag?: string },
        ctx: Context,
      ) => {
        const now = new Date();
        const e = makeEntry(args.text, args.tag, now);
        const handle = await ctx.writeResource(
          "entry",
          `til-${now.getTime()}`,
          { ...e },
        );
        return { dataHandles: [handle] };
      },
    },
    /** Build the 7-day markdown draft post from stored entries. */
    weekly: {
      description:
        "Group the last 7 days of TILs into a markdown draft blog post",
      arguments: z.object({
        behavior: z.string().default("til-log").describe(
          "Name of the til-log behavior holding the entries",
        ),
      }),
      execute: async (args: { behavior: string }, ctx: Context) => {
        const entries = (await ctx.readModelData(args.behavior, "entry"))
          .map((r) => r.attributes as Entry);
        const now = new Date();
        const out = weeklyPost(entries, now);
        const handle = await ctx.writeResource("post", "weekly", {
          ...out,
          generatedAt: now.toISOString(),
        });
        return { dataHandles: [handle] };
      },
    },
  },
};
