# `diff`

Generate a structural diff between two MCP Description documents.

```bash
mcpcontract diff --from baseline.json --to candidate.json --output diff.json
```

Use `--protocol-version` when inputs declare more than one MCP protocol revision. The structural differences are output as JSON; comparison does not decide whether changes are breaking.

## Related

- [`breaking`](breaking.md)
- [`compare`](compare.md)
- [Versions and selectors](../../../versions-and-selectors.md)
