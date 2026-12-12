# `breaking`

Apply compatibility rules to structural diff JSON and annotate breaking changes.

```bash
mcpcontract breaking --diff diff.json --rules rules/breaking-changes.yaml --suggest-version --output diff-breaking.json
```

## Exit Codes

- `0`: no breaking changes
- `1`: one or more breaking changes
- `2`: input, file, parse, or rules error

## Related

- [`diff`](diff.md)
- [`changelog`](changelog.md)
- [`rules`](rules.md)
- [Compatibility philosophy](../compatibility.md)
