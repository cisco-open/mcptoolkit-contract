# `changelog`

Render human-readable release notes from structural diff JSON or annotated breaking-analysis JSON.

```bash
mcpcontract changelog --diff diff-breaking.json --format release --output CHANGELOG.md
mcpcontract changelog --diff diff-breaking.json --format compact --output CHANGELOG.md
```

Run `breaking` first when the changelog should highlight backward-incompatible changes.

## Formats

- `release`: comprehensive release notes
- `compact`: concise change summary
- Custom template: `--template <path>`

## Related

- [`breaking`](breaking.md)
- [`compare`](compare.md)
- [Template guide](../../../../templates/README.md)
