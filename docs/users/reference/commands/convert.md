# `convert`

Show historical MCP Description conversion guidance. The current command does not convert files.

```bash
mcpcontract convert --guide
mcpcontract convert spec-0.7.yaml
```

A normal invocation prints guidance and exits without reading or writing files. `--guide` prints guidance and succeeds. Use the documented historical CLI bridge for actual legacy migration.

```bash
npx --package=@cisco_open/mcptoolkit-contract@2.0.5 mcpcontract convert spec-0.7.yaml --output spec-0.8.yaml
```

For 0.8.0 input in modern CLI releases, use [`migrate`](migrate.md).

## Related

- [Legacy conversion reference](../convert-legacy.md)
- [Versions and selectors](../../../versions-and-selectors.md)
