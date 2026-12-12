# `split`

Split a large MCP Description dump into focused subsets using a split configuration.

```bash
mcpcontract split federation-dump.json --config split-config.yaml --output-dir split-dumps --validate
```

## Options

- `--output-dir <path>` selects the destination
- `--dry-run` previews selected capabilities
- `--validate` validates generated documents
- `--quiet` suppresses progress text

Current filtering is tool-oriented. Resource, prompt, and other capability splitting are future capabilities.

## Related

- [Splitting tutorial](../../tutorials/splitting-large-dumps.md)
- [Split schema](../../../../schemas/split-config-schema.json)
