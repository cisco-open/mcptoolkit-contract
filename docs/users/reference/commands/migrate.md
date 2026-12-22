# `migrate`

Upgrade an MCP Description to the next format version. Each run takes one reviewable step.

| Input | Result |
| --- | --- |
| 0.8.0 | 0.9.0 |
| 0.9.0 | 0.9.1 |
| 0.9.1 | Validated and returned unchanged |

```bash
mcpcontract migrate spec-0.8.yaml --output spec-0.9.0.yaml
mcpcontract migrate spec-0.9.0.yaml --key-order document --output spec-0.9.1.yaml
```

Migration does not guess URI values or silently apply destructive fixes. `--fixes` applies only to 0.8.0 input. Review diagnostics before publishing. There is no conversion back from 0.9.1.

In 0.9.1, a present `tools`, `resources`, `resourceTemplates`, or `prompts` list is complete for the surface the document describes. Migration keeps present lists as they are and leaves omitted lists omitted, so check that each present list is complete for your described surface.

## Output

- JSON or YAML, selected by `--format` or the output extension
- `--key-order preserve|document|sorted`
- `--selector <selector>` pins the rules of the next format
- `--report <path>` writes diagnostics
- `--patch <path>` writes the applied JSON Patch

## Related

- [`normalize`](normalize.md)
- [`convert`](convert.md)
- [Versions and selectors](../../../versions-and-selectors.md)
