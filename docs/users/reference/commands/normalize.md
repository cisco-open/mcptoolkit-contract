# `normalize`

Normalize MCP Description member order and JSON/YAML serialization without changing document values.

```bash
mcpcontract normalize spec.yaml --output normalized.yaml
mcpcontract normalize spec.json --key-order sorted --output normalized.json
mcpcontract normalize spec.json --selector 0.9.0
```

Normalization is formatting, not migration or validation. It also establishes consistent scalar handling and presentation for modern MCP Description documents.

## Key Order

- `document`: document-oriented member order
- `preserve`: retain input order
- `sorted`: sort known members
- `--selector <selector>`: pin rules when the schema or library default is not the desired selection. Schema-less 0.9.1 input otherwise uses the installed library default.

## Related

- [`validate`](validate.md)
- [`migrate`](migrate.md)
- [Versions and selectors](../../../versions-and-selectors.md)
