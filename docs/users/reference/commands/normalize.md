# `normalize`

Normalize MCP Description member order and JSON/YAML serialization without changing document values.

```bash
mcpcontract normalize spec.yaml --output normalized.yaml
mcpcontract normalize spec.json --key-order sorted --output normalized.json
```

Normalization is formatting, not migration or validation. It also establishes consistent scalar handling and presentation for modern MCP Description documents.

## Key Order

- `document`: document-oriented member order
- `preserve`: retain input order
- `sorted`: sort known members

## Related

- [`validate`](validate.md)
- [`migrate`](migrate.md)
- [Versions and selectors](../../../versions-and-selectors.md)
