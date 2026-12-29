# @reethikarr/til-log

Save one-line today-I-learned notes and turn the last 7 days into a draft blog post. Local only, no network. Methods: add, weekly.

## Methods

- `add`: saves one line with an optional `tag`.
- `weekly`: groups the last 7 days by tag into a markdown draft with front matter.

## Example

```bash
swamp behavior run til-log add --input text="Rebase beats merge" --input tag=git
swamp behavior run til-log weekly
```

## Limits

- Runs locally with no network, no secrets and no sign-in.
