# `dump`

Export the observed surface of a live MCP server as an MCP Description.

```bash
mcpcontract dump [options]
```

## When to use

Use `dump` to export the observed surface of a live MCP server as an MCP Description for validation, documentation, migration, or version comparison. The observation records MCP primitives (Tools, Resources, Resource Templates, and Prompts), server metadata, and represented protocol capabilities available in the selected connection and runtime context; it may be partial rather than the server's complete durable surface.

The output is always MCP Description 0.9.1. A present list is complete for the surface observed at capture time; it says nothing about other contexts or later drift. `[]` means the server returned an empty list. An omitted list means the server does not advertise or implement it, so nothing is asserted.

## Connection modes
- **Configuration file:** Recommended for saved server definitions and repeatable automation. Use --mcp-server when the file contains multiple servers.
- **Direct HTTP or SSE:** Requires --transport streamable-http|sse and --url. HTTP headers can be supplied repeatedly with --header.
- **Direct stdio:** Requires --transport stdio and --command. Use --args and --env for the server process.
- **Interactive wizard:** Running dump without connection options starts the wizard. --wizard starts it explicitly.

## Common use cases
### Save a JSON MCP Description with a configuration file

```bash
mcpcontract dump --config mcp.json --output dump.json
```
### Capture a public HTTP server as YAML

```bash
mcpcontract dump --transport streamable-http --url https://mcp.example.com/mcp --format yaml --output dump.yaml
```
### Start a stdio server

```bash
mcpcontract dump --transport stdio --command npx --args -y @modelcontextprotocol/server-everything --output dump.json
```
### Authenticate with OAuth

```bash
mcpcontract dump --transport streamable-http --url https://mcp.example.com/mcp --auth oauth --output dump.json
```

OAuth requires browser interaction. Use --oauth-callback-url for an exact registered redirect.
### Diagnose a failed or incomplete collection

```bash
mcpcontract dump --config mcp.json --report dump-report.json --report-capture --protocol-wire-report protocol.json --output dump.json
```

These report files can contain sensitive data and must be reviewed before sharing. The report and wire-report paths must differ from the dump output path.
### Validate the result

```bash
mcpcontract validate dump.json --schema mcpdesc
```

## Options

| Option | Description | Default |
| --- | --- | --- |
| `-w, --wizard` | Launch interactive wizard mode | - |
| `-c, --config <path>` | Path to MCP server config file (JSON/YAML) | - |
| `-s, --mcp-server <name>` | Select specific server (only required when multiple servers defined) | - |
| `-n, --server-name <name>` | Server name (required for command line) | - |
| `-t, --transport <type>` | Transport type: "streamable-http" (or "http"), "sse", or "stdio" (required for command line) | - |
| `-u, --url <url>` | Server URL (required for HTTP/SSE transport) | - |
| `-H, --header <header>` | HTTP header (repeatable, curl-style: "Key: Value") | `[]` |
| `--command <command>` | Command to execute (required for stdio transport) | - |
| `--args <args...>` | Command arguments (optional) | - |
| `--env <env>` | Environment variables (optional, format: "KEY=VALUE,KEY2=VALUE2") | - |
| `-o, --output <path>` | Output file path (default: stdout) | - |
| `-f, --format <format>` | Output format: json, yaml, or markdown | `json` |
| `--compact` | Compact JSON output (single line) | `false` |
| `-q, --quiet` | Suppress progress messages | `false` |
| `-v, --verbose` | Show detailed debugging information | `false` |
| `--protocol <mode>` | Protocol mode: legacy, auto, or 2026-07-28 | `auto` |
| `--auth <mode>` | Authentication mode for HTTP/SSE: none, auto, or oauth (omitted => none) | `none` |
| `--oauth-scope <scope>` | Request exactly these OAuth scopes (repeatable); overrides the challenge and resource metadata selection | `[]` |
| `--oauth-resource <uri>` | Override OAuth resource value discovered from server | - |
| `--oauth-callback-port <port>` | Local port to bind the OAuth callback listener (default: 6274) | - |
| `--oauth-callback-url <url>` | Override the full OAuth redirect URI, e.g. https://tunnel.example.com/oauth/callback (non-loopback must use HTTPS) | - |
| `--oauth-client-id <id>` | Pre-registered OAuth client ID (overrides default; accepts ${VAR}) | - |
| `--oauth-client-secret <secret>` | Pre-registered OAuth client secret (for confidential clients; accepts ${VAR}) | - |
| `--oauth-client-secret-file <path>` | Read the pre-registered OAuth client secret from a file | - |
| `--skip-cors-check` | Skip CORS support detection for HTTP/SSE transports | `false` |
| `--cors-origin <origin>` | Origin header for CORS preflight testing (default: http://localhost:3000) | `http://localhost:3000` |
| `--page-size <number>` | Request specific page size for pagination (hint to server, not guaranteed) | - |
| `--ping` | Probe ping support for legacy MCP protocol eras (not sent for modern protocols) | `false` |
| `--selector <selector>` | Pin MCP Description 0.9.1 output rules | - |
| `--omit-schema` | Leave $schema out of the generated MCP Description | `false` |
| `-i, --info <path>` | Enrichment info file (JSON/YAML) — adds contact, license, security, and other metadata | - |
| `--report <path>` | Write dump diagnostics report (JSON, YAML, or Markdown from file extension) | - |
| `--report-capture` | Include sensitive pre-conversion MCP declarations in the report | - |
| `--protocol-wire-report <path>` | Write sensitive SDK transport JSON-RPC messages as JSON | - |

## Detailed behavior
### `-w, --wizard`
- No connection options are also sufficient to start the wizard.
- Use this mode interactively; do not rely on prompts in a headless job.
### `-c, --config <path>`
- Use with an MCP JSON or YAML configuration file.
- Combine with --mcp-server if the file contains multiple server definitions.
### `-t, --transport <type>`
- Accepted values: streamable-http (or http), sse, and stdio.
- Network transports require --url; stdio requires --command.
### `-f, --format <format>`
- Accepted values: json, yaml, and markdown.
- The default is json.
### `--auth <mode>`
- none disables authentication.
- auto discovers and falls back; oauth requires authentication.
### `--protocol <mode>`
- legacy skips modern discovery.
- auto uses 2026-07-28 discovery and falls back to legacy initialization.
- 2026-07-28 requires modern discovery without fallback.
### `-o, --output <path>`
- If omitted, stdout receives the dump unless wizard or report behavior requires otherwise.
- Dump progress is written to stderr.
### `--report <path>`
- JSON, YAML, or Markdown is selected by the file extension.
- The report is written on success and failure.
### `--report-capture`
- Requires --report.
- Includes SDK-parsed server information and declarations before conversion and may expose sensitive metadata.
### `--protocol-wire-report <path>`
- Writes opted-in JSON-RPC messages to a separate file.
- It excludes HTTP headers, HTTP/SSE framing, OAuth exchanges, and transport-parser-rejected messages.
### `--selector <selector>`
- Omit it to use the default rules of the installed CLI release.
### `--omit-schema`
- By default, $schema identifies the exact schema this CLI release writes.
- Without $schema, readers apply their own default rules for the declared mcpdesc format.
### `-q, --quiet`
- Suppresses progress messages.
- Does not suppress errors or the requested artifact.
### `-v, --verbose`
- Adds detailed connection diagnostics.
- May reveal server names or endpoint details; review stderr before sharing.

## Output and automation
- MCP Description JSON, YAML, or Markdown by --format; JSON is the machine-readable MCP Description artifact.
- The dump is written to stdout when --output is omitted.
- Dump: --output
- Diagnostics: --report
- Sensitive capture: --report-capture with --report
- Sensitive JSON-RPC: --protocol-wire-report
- Wizard, OAuth, and some server setup flows can require terminal or browser interaction. Use --config or explicit command-line connection options in automation.

| Exit code | Meaning |
| --- | --- |
| `0` | Dump completed successfully. |
| `1` | Configuration, server, authentication, protocol, output, or report error. |

## Diagnostics
- --report writes collection diagnostics for success or failure. Reports use the extension to choose JSON, YAML, or Markdown.
- --report-capture requires --report and may expose sensitive SDK-parsed declarations.
- --protocol-wire-report is opted-in and may expose sensitive JSON-RPC contents; it must use a distinct path.

## Troubleshooting
### Server will not connect
- Verify the URL or stdio command.
- Try --verbose and a dump report.
- Check server logs and transport compatibility.
### OAuth callback is unavailable
- Check whether port 6274 is occupied.
- Set --oauth-callback-port or --oauth-callback-url.
- Use an HTTPS redirect for a non-loopback tunnel.
### Protocol negotiation fails
- Use --protocol legacy to skip modern discovery.
- Use --protocol 2026-07-28 to require modern discovery.
- Use --ping only for legacy protocol eras.

## Detailed guides
- [Dump Authentication and OAuth](dump-authentication.md) - OAuth modes, scopes, registered clients, callback URLs, secrets, and troubleshooting.

## Related commands
- `mcpcontract validate`
- `mcpcontract document`
- `mcpcontract discover`
- `mcpcontract diff`
- `mcpcontract migrate`

For focused agent guidance: `mcpcontract agents --command dump`.
