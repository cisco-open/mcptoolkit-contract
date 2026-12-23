# `diff`

Generate a structural diff between two MCP Description documents.

```bash
mcpcontract diff --from baseline.json --to candidate.json --output diff.json
```

Use `--protocol-version` when inputs declare more than one MCP protocol revision. The structural differences are output as JSON; comparison does not decide whether changes are breaking.

Server capability comparisons include completions and individual advertised
extensions. Added, removed, and changed instructions are also reported. The
comparison describes the selected observed surface, not runtime behavior or
every field in the document.

## Related

- [`breaking`](breaking.md)
- [`compare`](compare.md)
- [Versions and selectors](../../../versions-and-selectors.md)
