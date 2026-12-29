# @reethikarr/til-log

Keep a one-line "today I learned" log, then turn the last 7 days into a markdown draft blog post. Local only: no network, no secrets, no sign-in.

## Setup

None. There are no global arguments. Create a behavior of this type (for example named `til-log`) and run its methods.

## Methods

### `add`

Log one TIL line. The text is trimmed and the tag is trimmed and lowercased.

| Argument | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `text` | string | yes | none | One line: what you learned |
| `tag` | string | no | `general` | Optional tag |

```bash
swamp behavior run til-log add --input text="Rebase beats merge" --input tag=git
```

Output: one `entry` resource named `til-<epoch-millis>` with this shape:

```json
{ "text": "Rebase beats merge", "tag": "git", "createdAt": "<ISO 8601 timestamp>" }
```

### `weekly`

Group entries created in the last 7 days by tag into a draft post.

| Argument | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `behavior` | string | no | `til-log` | Name of the til-log behavior holding the entries |

```bash
swamp behavior run til-log weekly
```

Output: one `post` resource named `weekly` with `count`, `markdown` and `generatedAt` (ISO 8601). Tags are sorted alphabetically and entries within a tag are oldest first. The markdown looks like:

```markdown
---
title: "TIL: week ending <YYYY-MM-DD>"
date: <YYYY-MM-DD>
draft: true
---

## git

- Rebase beats merge (<YYYY-MM-DD>)
```

With no entries in the window, `count` is 0 and the body is `Nothing logged this week.`

## Limits

- Single line only: empty text, or text containing a newline, is rejected.
- `weekly` reads only `entry` data from the named behavior; entries older than 7 days are left out.
- `entry` data is kept indefinitely (up to 1000 versions); `post` data is kept 30 days (up to 10 versions).
- Each `weekly` run overwrites the `weekly` post with a fresh one.

## Troubleshooting

- `TIL text is empty`: pass a non-blank `text`.
- `TIL must be a single line`: remove line breaks from `text`.
- `weekly` says `Nothing logged this week.`: check `behavior` matches the name you used for `add`, and that entries are under 7 days old.
