# `breaking`

Apply compatibility rules to structural diff JSON and annotate breaking changes.

```bash
mcpcontract breaking --diff diff.json --rules rules/breaking-changes.yaml --suggest-version --output diff-breaking.json
```

The default rules treat extension additions as compatible and removals as
breaking. A changed extension payload is conservatively treated as breaking
because its semantics are extension-specific. Instruction changes are reported
as informational with a patch recommendation when no other changes are present;
review them manually, since their effect on client behavior is unknown. Custom
rules can choose a different policy.

## Exit Codes

- `0`: no breaking changes
- `1`: one or more breaking changes
- `2`: input, file, parse, or rules error

## Related

- [`diff`](diff.md)
- [`changelog`](changelog.md)
- [`rules`](rules.md)
- [Compatibility philosophy](../compatibility.md)
