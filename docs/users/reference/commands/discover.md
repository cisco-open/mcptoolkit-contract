# `discover`

Inspect public HTTP or SSE endpoint metadata without authenticating or initializing an MCP server.

```bash
mcpcontract discover --transport streamable-http --url https://mcp.example.com/mcp
```

Discovery checks authentication challenges, protected-resource metadata, authorization-server metadata, scopes, grant types, PKCE, and registration support. It does not open a browser, register a client, acquire a token, or initialize the server.

## Output

- `--format text|json|yaml|markdown`, defaulting to text
- `--output <path>` writes a discovery report
- `--evidence-dir <path>` writes redacted HTTP evidence

## Related

- [`dump`](dump.md)
- [Authentication and reporting](../../../101-tutorial.md)
- `mcpcontract agents --command discover`
