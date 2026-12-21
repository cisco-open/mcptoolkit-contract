# `project`

Export an effective protocol view or a native MCP declaration from an MCP Description document.

```bash
mcpcontract project spec.yaml --view effective --protocol-version 2026-07-28 --output spec-effective.yaml
mcpcontract project spec.yaml --view native --kind tool --identifier search --protocol-version 2026-07-28
```

Effective projection supports 0.8.0, 0.9.0, and 0.9.1 input. Native projection supports 0.9.0 and 0.9.1 with a concrete protocol revision. Key order can be controlled independently of MCP Description values.

## Output

- MCP Description effective/native JSON or YAML
- `--output <path>` writes a file; otherwise stdout receives the result
- `--key-order preserve|document` controls serialization where supported

## Related

- [`normalize`](normalize.md)
- [`migrate`](migrate.md)
- [Versions and selectors](../../../versions-and-selectors.md)
