# `dump` Authentication and OAuth

This guide covers authenticated `dump` calls over Streamable HTTP or SSE. OAuth does not apply to stdio transport. Check `mcpcontract dump --help` for the exact options supported by your installed CLI; this guide describes the repository's current documented behavior.

## Choose an authentication mode

| Mode | Behavior | Use when |
| --- | --- | --- |
| `none` | Do not attempt OAuth. This is the default. | The endpoint is public or you provide an authorization header yourself. |
| `auto` | Discover OAuth and authenticate when metadata is available. If OAuth discovery is unavailable, continue without OAuth. | You want discovery without requiring every server to support OAuth. |
| `oauth` | Require OAuth discovery and authentication. Missing discovery metadata is an error. | The server requires OAuth and an unauthenticated attempt is not useful. |

OAuth modes work with `streamable-http` and `sse`; they do not start an OAuth flow for `stdio`.

## Common invocations

Probe for OAuth and fall back to unauthenticated access if OAuth metadata is unavailable:

```bash
mcpcontract dump \
  --transport streamable-http \
  --url https://mcp.example.com/mcp \
  --auth auto \
  --output dump.json
```

Require OAuth authentication:

```bash
mcpcontract dump \
  --transport streamable-http \
  --url https://mcp.example.com/mcp \
  --auth oauth \
  --output dump.json
```

For a server that uses a static bearer token instead of OAuth discovery, prefer a config file with environment interpolation:

```json
{
  "mcpServers": {
    "private-server": {
      "type": "streamable-http",
      "url": "https://mcp.example.com/mcp",
      "headers": {
        "Authorization": "Bearer ${MCP_ACCESS_TOKEN}"
      }
    }
  }
}
```

```bash
export MCP_ACCESS_TOKEN='replace-with-token'
mcpcontract dump --config private-server.json --output dump.json
```

## What the OAuth flow does

For an HTTP or SSE endpoint, `dump` discovers Protected Resource Metadata and authorization-server metadata, resolves the resource and scopes, starts a local callback listener, and runs an authorization-code flow with PKCE. The browser may open for the user to authenticate and approve access.

When the authorization server advertises a Dynamic Client Registration endpoint, the CLI attempts to register a client and stores registration details for reuse. If registration is unavailable, the server may require a client ID registered with its provider. Supplying `--oauth-client-id` uses that pre-registered client and skips dynamic registration.

## Scopes and resource

By default, the CLI selects scopes in this order:

1. Scopes supplied explicitly with repeatable `--oauth-scope` options.
2. Scopes requested in the server's `WWW-Authenticate` challenge.
3. All scopes advertised by Protected Resource Metadata.
4. No scope parameter when none are advertised.

An explicit `--oauth-scope` selection overrides the discovered selections. Request only scopes needed for the server operations you intend to use.

The OAuth resource value is discovered from metadata. Use `--oauth-resource <uri>` only when the provider requires a different resource identifier.

## Pre-registered clients and secrets

If OAuth discovery reports that the authorization server does not support Dynamic Client Registration, register an application with that provider and pass its client ID:

```bash
mcpcontract dump \
  --transport streamable-http \
  --url https://mcp.example.com/mcp \
  --auth oauth \
  --oauth-client-id "${MCP_OAUTH_CLIENT_ID}" \
  --output dump.json
```

Confidential clients may also require a client secret. Prefer a secret file with restrictive permissions:

```bash
export MCP_OAUTH_CLIENT_ID='registered-client-id'
chmod 600 oauth-client-secret.txt
mcpcontract dump \
  --transport streamable-http \
  --url https://mcp.example.com/mcp \
  --auth oauth \
  --oauth-client-id "${MCP_OAUTH_CLIENT_ID}" \
  --oauth-client-secret-file oauth-client-secret.txt \
  --output dump.json
```

Alternatively, pass a single-quoted environment-variable reference so the CLI, rather than the shell, resolves the value:

```bash
mcpcontract dump \
  --transport streamable-http \
  --url https://mcp.example.com/mcp \
  --auth oauth \
  --oauth-client-id '${MCP_OAUTH_CLIENT_ID}' \
  --oauth-client-secret '${MCP_OAUTH_CLIENT_SECRET}' \
  --output dump.json
```

Do not put a literal secret in the command. A literal `--oauth-client-secret` value can be exposed in shell history and the process list; the CLI warns when it detects one. Use either `--oauth-client-secret` or `--oauth-client-secret-file`, not both.

## Callback URLs and ports

The default local callback is `http://127.0.0.1:6274/oauth/callback`. If that default port is busy and no callback option was explicitly set, `dump` tries a random local port up to three times.

Use `--oauth-callback-port <port>` when the local listener must bind to a known port. An explicit callback option disables the automatic random-port fallback, so ensure the selected port is available.

Use `--oauth-callback-url <url>` when the provider requires an exact redirect URI or when using a tunnel. Non-loopback callback URLs must use HTTPS. The tunnel must forward to the local listener port; set `--oauth-callback-port` if the tunnel forwards to a port other than `6274`.

For a tunnel registered with the provider as `https://mcp-tunnel.example.com/oauth/callback` and forwarding to local port `6274`:

```bash
mcpcontract dump \
  --transport streamable-http \
  --url https://mcp.example.com/mcp \
  --auth oauth \
  --oauth-callback-url https://mcp-tunnel.example.com/oauth/callback \
  --oauth-callback-port 6274 \
  --output dump.json
```

The callback URL must match the redirect URI registered with the provider, including its path. The local listener must be reachable through the tunnel at that path.

## Troubleshooting

### `auto` continues without authenticating

That is expected when discovery metadata is unavailable. Use `--auth oauth` if authentication is mandatory; it reports an error instead of continuing unauthenticated.

### OAuth discovery fails

Check that the MCP endpoint is reachable over HTTP/SSE and that its authentication challenge and Protected Resource Metadata are accessible. Use `mcpcontract discover --transport streamable-http --url <url>` to inspect public authentication metadata before attempting the interactive OAuth flow.

### The authorization server requires a registered client

Register the application with the provider, then pass `--oauth-client-id`. For confidential clients, pass the secret using `--oauth-client-secret-file` or a quoted `${VAR}` reference. A custom client ID skips dynamic registration.

### The callback listener cannot bind

Check whether port `6274` is occupied. If the CLI is using the implicit default, it retries random local ports three times. If a callback port or URL was explicitly supplied, ensure the corresponding local listener port is available and matches any tunnel forwarding configuration.

### The provider rejects the requested scope or resource

Use the provider's documented resource identifier with `--oauth-resource`. Narrow or explicitly select the scopes with repeatable `--oauth-scope` options. Explicit scopes replace scopes discovered from the challenge or metadata.

### The dump fails after authentication

Use `--verbose` for connection diagnostics. Add `--report <path>` to record collection findings on success or failure. Reports, captured declarations, and protocol-wire reports can contain sensitive server data; review them before sharing. See the [`dump` command reference](dump.md#output-and-automation).

## Related references

- [`dump` command reference](dump.md)
- [`discover` command reference](discover.md)
- [Exit codes](../exit-codes.md)
- [CI/CD guidance](../../cicd/README.md)
