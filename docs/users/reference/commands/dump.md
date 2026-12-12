# `dump`

Extract capabilities from a live MCP server and write an MCP Description document.

```bash
mcpcontract dump --transport streamable-http --url https://learn.microsoft.com/api/mcp --output dump.yaml
```

## Modes

Use `--config` for an MCP configuration file, or pass HTTP/SSE/stdin server settings on the command line. `--wizard` starts interactive setup when connection details are incomplete.

```bash
mcpcontract dump --config mcp.json --output dump.json
mcpcontract dump --transport stdio --command npx --args -y @modelcontextprotocol/server-everything --output dump.json
mcpcontract dump --transport streamable-http --url https://mcp.example.com/mcp --auth oauth --report dump-report.json
```

## Output

- Default format: JSON
- `--format json|yaml|markdown`
- `--output <path>` writes a file; otherwise the description is written to stdout
- `--to-version 0.9.0|0.8.0` selects the output format; stable 0.9.0 is the default
- `--report` writes separate collection diagnostics
- `--protocol-wire-report` writes opted-in sensitive protocol messages

## Automation

Exit code `0` means success and `1` means an extraction or configuration error. OAuth and interactive flows may require a browser or terminal input.

## Related

- [`validate`](validate.md)
- [`discover`](discover.md)
- [Versions and selectors](../../../versions-and-selectors.md)
- `mcpcontract agents --command dump`
