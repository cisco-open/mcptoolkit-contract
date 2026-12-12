# `migrate`

Upgrade supported MCP Description input through explicit, reviewable migration steps.

```bash
mcpcontract migrate spec-0.8.yaml --output spec-0.9.yaml
mcpcontract migrate spec-0.8.yaml --selector 0.9.0 --key-order document --output spec-0.9.yaml
```

The current maintained destination is 0.9.0. Migration does not guess URI values or silently apply destructive fixes. Use `--patch` for explicit values and review diagnostics before publishing.

## Output

- JSON or YAML, selected by `--format` or the output extension
- `--key-order preserve|document|sorted`
- `--report <path>` writes diagnostics
- `--patch <path>` supplies explicit fixes

## Related

- [`normalize`](normalize.md)
- [`convert`](convert.md)
- [Versions and selectors](../../../versions-and-selectors.md)
