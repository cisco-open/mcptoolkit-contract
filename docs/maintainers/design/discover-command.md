# Design: `discover` command and `dump --report`

**Status:** Proposed. Not implemented.
**Author:** design note for maintainers.
**Related:** [architecture.md](architecture.md),
[design-decisions.md](design-decisions.md),
[versions-and-selectors.md](versions-and-selectors.md),
[compare-command.md](compare-command.md) (precedent for a human-oriented command).
**MCP references:** [Authorization (2026-07-28)](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization),
[Authorization Server Discovery (2026-07-28)](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/authorization-server-discovery).
**Field input:** Observatoire automation log (2026-11-24, first observation
`canva/mcp` with mcpcontract 2.2.1), entries A2–A13, B1–B7, C, and D. Each
entry is mapped to a disposition in §9. In this document, Observatoire entries
are written `O-A10`, `O-B2`, and so on. Spec conformance checks from §3 are
written `S1`–`S18`.

---

## 1. Motivation

An external collector used `mcpcontract dump` against a protected server and
reported this gap (its "gap B5"):

> `mcpcontract` does run the discovery: with `-v` it logged the OAuth metadata,
> scopes and endpoints. But it only prints this to the log. Nothing goes into
> the mcpdesc or a separate file. [...] I used `curl` to save the raw public
> responses (the `401` challenge and the OAuth metadata documents) as evidence,
> without needing a token. [...] a `--report` option or a `discover` subcommand
> would let the collector produce these files itself.

The feedback is accurate:

- `dump` performs a full RFC 9728 / RFC 8414 discovery sequence, but the
  results exist only as `[DISCOVERY]` and `[OAUTH FLOW]` lines on stderr with
  `-v`. They are not machine-readable or stable.
- Discovery is fused with token acquisition. With `--auth auto|oauth` a
  successful discovery leads to a browser flow. There is no way to stop after
  the public, unauthenticated part.
- The runtime observations (`dumpExecution`: negotiated protocol, session
  header, CORS, ping, pagination) are computed and then **discarded**. Since
  v2, new dumps do not emit `x-cisco-metadata`, so the collector's
  `snapshot-format.md`, which says that `mcpcontract` adds a runtime-observations
  block, is out of date. See §2.3.

The wider Observatoire log adds requirements from an automation point of view:

- **The public probe and authenticated collection are separate jobs (O-A10).**
  The 401 challenge, the PRM, and the AS metadata need no credentials, so they
  can run on any runner. Only `tools/list` and similar requests need a secret.
  This is exactly the default (passive) mode of `discover`.
- **Evidence needs a home (O-A6).** The raw discovery documents are archived next
  to each snapshot and hashed (`sources/discovery/*`, `SHA256SUMS`).
- **Provenance must record what actually happened (O-A4).** This includes the
  auth strategy used, the scopes requested and granted, the collector version,
  and an integrity hash of the emitted mcpdesc.
- **Classify the authentication tier before collecting (O-C).** Tiers A–F (none,
  static key, `client_credentials`, user context with refresh, interactive
  only, provider-submitted) decide how a server can be automated. Most of the
  classification can be derived from public metadata.
- **Headless authentication and secret handling (O-B1, O-B4, O-B6)** and a
  **false breaking change in `diff` (O-B7)** are related CLI problems. They are covered
  in §8.

Goal: a third-party tool, or a person, can give the CLI an MCP endpoint and get
a **readable report and a structured artifact** that explain how to connect:
whether the server is reachable, which transport and protocol era it uses,
whether it requires authorization, where the authorization servers are, which
scopes and client registration options apply, what is non-conformant, and which
`mcpcontract dump` command line will work.

Non-goals for the first iteration:

- Do not put runtime observations back into the MCP Description. The mcpdesc is
  a contract (declarations). Observations belong in a separate artifact. This
  follows the long-standing principle in
  [spec/guides/design-principles.md](../../../spec/guides/design-principles.md).
- Do not create a general-purpose OAuth debugger. The scope is what an MCP
  client needs, as defined by the MCP authorization specification.
- Do not perform side effects against third-party systems by default. This
  rules out Dynamic Client Registration POSTs and token requests (see §5.3).

---

## 2. What exists today

### 2.1 The `dump` connection sequence

```mermaid
sequenceDiagram
    participant CLI as dump (runDump)
    participant OM as OAuthManager
    participant D as discoverOAuthMetadata
    participant M as MCP server
    participant AS as Authorization server
    CLI->>OM: getAuthorizationHeader() (only if --auth auto|oauth)
    OM->>D: discover(serverUrl, transportType)
    D->>M: GET serverUrl (skipped for SSE)
    M-->>D: 401 + WWW-Authenticate (resource_metadata, scope)?
    D->>M: GET PRM candidates (header URL, path well-known, root well-known)
    D->>AS: GET AS metadata candidates (RFC 8414 / OIDC, path-aware)
    D-->>OM: OAuthDiscoveryResult (first AS that validates)
    OM->>AS: DCR POST /register (if registration_endpoint) or static client
    OM->>AS: Browser authorization code + PKCE, token request
    OM-->>CLI: Authorization: Bearer ...
    CLI->>M: connect + version negotiation (--protocol auto|legacy|2026-07-28)
    CLI->>M: session header capture, CORS preflight, ping (legacy), list* (paginated)
    CLI-->>CLI: ContractDump -> mcpdesc (dumpExecution dropped)
```

Relevant code:

| Concern | Location | Notes |
|---|---|---|
| Unauthenticated challenge probe | `probeAuthenticateHeader()` in `src/lib/oauth/discovery.ts` | `GET` on the server URL. Regex-parses `resource_metadata` and `scope`. Skipped for SSE. |
| PRM candidates | `buildResourceMetadataCandidates()` | Header URL, then `/.well-known/oauth-protected-resource{path}`, then the root. Matches the spec order. |
| AS metadata candidates | `buildAuthorizationMetadataCandidates()` | Path insertion OAuth, path insertion OIDC, path appending OIDC, then root fallbacks. |
| AS validation | `fetchAuthorizationMetadata()` | Requires `authorization_endpoint`, `token_endpoint`, and S256 PKCE. Checks issuer equality only when `issuer` is present. |
| Scope selection | `OAuthManager.resolveScopes()` | `--oauth-scope`, then challenge `scope`, then `scopes_supported`, then omit. |
| Resource parameter | `OAuthManager.resolveResource()` | `--oauth-resource`, then PRM `resource`, then **origin** of the server URL. |
| Client identity | `ClientRegistrar.resolve()` in `src/lib/oauth/registration.ts` | Uses DCR when `registration_endpoint` exists. Otherwise uses a static or pre-registered client. |
| Protocol negotiation | `MCPClient` in `src/lib/client.ts` through `@modelcontextprotocol/client` | `getProtocolEra()` returns `legacy` or `modern`. |
| Runtime observations | `ContractDumper.dump()` in `src/lib/dumper.ts` | Builds `dumpExecution` (protocol, session header, CORS, ping, pagination). |
| Logging | `fetchJson()` in `discovery.ts` | Logs the request line, status, and the **full response body** to stderr in verbose mode. |

### 2.2 What is reusable

Most of the logic needed for `discover` already exists:

- The candidate URL builders for PRM and AS metadata are pure functions and
  match the spec ordering.
- `fetchJson()` already has a timeout and captures status and body.
- `MCPClient.detectCorsSupport()`, session header capture, and the
  `dumpExecution` assembly in `ContractDumper` provide most of the runtime
  observations.
- `maskSensitiveHeaders()` and `maskSensitiveEnv()` in `dumper.ts` provide
  redaction.

The problem is **shape, not capability**. Each step is a function that returns
only the "winning" value, logs the rest as strings, and throws on the first
hard failure. Diagnostics need every attempt, its outcome, and a verdict, even
when the sequence fails partway.

### 2.3 Where the observations went

`dumpExecution` and `x-cisco-metadata.dump.runtimeObservations` (v0.2.0) were
the historical home for observations. The v2 CLI stopped generating
`x-cisco-metadata`. The extension remains read-only for older documents (see
[schemas/cli-schema-compatibility.json](../../../schemas/cli-schema-compatibility.json)).
This design does **not** revive that extension. It adds a separate, versioned
report artifact (§4). This keeps the mcpdesc portable and gives observations a
schema that can change at the pace of the MCP authorization specification.

---

## 3. Evaluation against MCP 2026-07-28

The table compares the current discovery behavior with the 2026-07-28
authorization and authorization server discovery pages. A report must surface
these items, and some are also fixes to `dump` itself.

| # | Spec requirement | Current behavior | Assessment |
|---|---|---|---|
| S1 | Client sends an **MCP request without a token** and parses the `401` `WWW-Authenticate` challenge. | Probes with plain `GET` on the endpoint. | **Gap.** Many Streamable HTTP servers answer `GET` with `405` (no SSE stream) or `406`. They return `401` only for `POST`. The challenge is then missed and discovery falls back to well-known URIs, which hides the `scope` hint. Probe with an unauthenticated JSON-RPC `POST` (with protocol headers for the selected era), and optionally record `GET` too. |
| S2 | Clients **MUST** parse `WWW-Authenticate` and respond to `401`. | Regex for `resource_metadata="..."` and `scope="..."` only. | **Partial.** No support for multiple challenges, non-Bearer schemes, unquoted token values, `error`, or `error_description`. Replace it with an RFC 9110 auth-param parser. Record every challenge in the report. |
| S3 | Use the header `resource_metadata` when present. Otherwise try path well-known, then root well-known. | Implemented in the correct order. | **Conformant.** Any non-404 error aborts the whole discovery at the end. The report should still show each attempt. |
| S4 | PRM **MUST** include at least one `authorization_servers`. | Enforced. | **Conformant.** |
| S5 | PRM `resource` must identify the server (RFC 9728 §3.3). | Not checked. `resource` is trusted as the RFC 8707 value. | **Gap.** Flag a mismatch between `resource` and the endpoint URL (or the URL from which metadata was derived) as an error-level finding. |
| S6 | AS metadata discovery order for issuers with and without paths. | Implemented, with extra root fallbacks after the path variants. | **Conformant.** The extra fallbacks go beyond the spec. Label them as such in the report. |
| S7 | AS metadata `issuer` **MUST** be identical to the issuer used to build the URL. Otherwise, do not use it. | Rejects only when `issuer` is present and differs. Then overwrites `issuer` with the expected value. | **Gap (security).** A missing `issuer` must also be rejected. Do not overwrite it. |
| S8 | Multiple AS are independent. The client selects one and keeps separate registration state. | Tries in order and uses the first that validates. | **Acceptable for `dump`.** `discover` must evaluate and report **all** listed AS. |
| S9 | PKCE S256 required. | Enforced. Missing `code_challenge_methods_supported` is treated as unsupported. | **Conformant.** |
| S10 | Client registration priority: Client ID Metadata Documents (SHOULD), pre-registration, DCR (MAY, deprecated). | DCR if `registration_endpoint` exists, otherwise static. `client_id_metadata_document_supported` is ignored, although `CLIENT_METADATA.clientMetadataUri` exists. | **Gap.** The report should state which mechanisms the AS supports and which one the CLI would use. CIMD support in `dump` is separate follow-up work. |
| S11 | RFC 9207: honor `authorization_response_iss_parameter_supported`, and validate `iss` on the callback. | Not checked by CLI code. `buildConfiguration()` reconstructs server metadata, so the flag may not reach `openid-client`. | **To verify.** Report the flag. Add a test that `iss` validation is active. |
| S12 | Scope selection: challenge `scope` first, then all `scopes_supported`, otherwise omit. | Implemented. `--oauth-scope` **replaces** the selection even though the help says "additional". | **Mostly conformant.** The misleading help is confirmed in the field: the collector believed it could not restrict scopes (O-B2) and asked for all 16 advertised Canva scopes, including write scopes. Fix the help text (§8.2). Explain the selected scopes and their source in the report. |
| S13 | `resource` **MUST** be the canonical URI and the most specific URI possible. | Falls back to the server **origin** if PRM lacks `resource`. | **Gap (minor).** Fall back to the canonical endpoint URI (lowercase scheme and host, no fragment, no trailing slash). |
| S14 | `403` with `error="insufficient_scope"` triggers step-up. | Not handled. Surfaces as a generic error during `list*`. | **Gap.** `dump --report` must record the challenge so users can retry with `--oauth-scope`. |
| S15 | `offline_access` only when the AS lists it. PRM and challenge **SHOULD NOT** include it. | Not evaluated. | Report-only finding. |
| S16 | HTTPS for all authorization endpoints. Loopback is the exception for redirect URIs. | Not evaluated for discovered URLs. | Report-only finding (error for non-loopback `http:`). |
| S17 | STDIO servers **SHOULD NOT** use this flow and get credentials from the environment. | OAuth manager is not created for stdio. | **Conformant.** `discover` for stdio focuses on process startup and environment (§5.6). |
| S18 | Client registration: without CIMD or DCR, a pre-registered client is required. | Without DCR and without `--oauth-client-id`, the CLI silently uses `com.cisco.devnet.mcpcontract`. This is not a URL (so it is not a valid CIMD client ID) and it is not registered with the AS. | **Gap.** Observed with Canva (O-B3). Fail before opening the browser with an actionable error (§8.3). |

S1, S5, S7, S13, and S18 are behavior fixes that also benefit `dump`. They should be
implemented in the shared library (§5.1), so `dump` and `discover` cannot
disagree.

---

## 4. Proposal overview

Introduce three related pieces that share one engine:

1. **A connection diagnostics engine** (`src/lib/diagnostics/`). It runs the
   discovery steps, records every request, response, and verdict as structured
   events, and produces a `ConnectionReport`.
2. **`mcpcontract discover`**. This new command runs the engine **without
   acquiring tokens by default** and prints a readable report. It can also write
   the structured report and raw evidence files.
3. **`mcpcontract dump --report <path>`**. This writes the same report for the
   discovery and connection that the dump actually performed, including runtime
   observations. The report is written **even when the dump fails**.

```mermaid
flowchart LR
  subgraph engine [diagnostics engine]
    R[Recorder: steps, attempts, findings]
  end
  discover -->|passive by default| engine
  dump -->|--report| engine
  engine --> T[text / markdown report]
  engine --> J[JSON / YAML ConnectionReport]
  engine --> E[--evidence-dir raw responses]
  engine -. verbose log renderer .-> stderr
```

The existing `[DISCOVERY]` verbose log becomes **a renderer of the recorder's
events**. It is no longer a parallel code path. This removes the current
divergence between what is logged and what is known.

---

## 5. Detailed design

### 5.1 Diagnostics engine

Replace the "return only the winner" functions with a recorder that each step
writes to:

```ts
interface DiagnosticAttempt {
  request: { method: string; url: string; headers?: Record<string, string> }; // redacted
  response?: { status: number; headers: Record<string, string>; bodyRef?: string; bodyPreview?: string };
  error?: string;            // network error, timeout, parse error
  durationMs: number;
}

interface DiagnosticStep {
  id: string;                // stable, e.g. "auth.challenge", "auth.prm", "auth.as-metadata"
  title: string;
  status: 'passed' | 'failed' | 'skipped' | 'not-applicable';
  attempts: DiagnosticAttempt[];
  result?: unknown;          // parsed, validated output of the step
}

interface Finding {
  code: string;              // stable, e.g. "AUTH_AS_ISSUER_MISSING"
  severity: 'info' | 'warning' | 'error';
  message: string;
  stepId: string;
  specRef?: { spec: 'mcp' | 'rfc9728' | 'rfc8414' | 'rfc9207' | 'rfc6750' | 'rfc8707'; version?: string; section?: string; url?: string };
  remediation?: string;
}
```

Design rules:

- **Steps never throw for protocol reasons.** They record a failed status and a
  finding. Only CLI misuse throws. `dump` keeps its current fail-fast behavior
  by checking step results, not by catching exceptions.
- **Stable identifiers.** Step `id` and finding `code` values are part of the
  public contract. Third-party tools key on them, not on message text.
- **Spec references carry a version.** Checks are tagged with the MCP revision
  they implement, for example `2026-07-28`. When the authorization
  specification changes, new checks are added under the new revision and old
  ones stay explainable.
- **Bounded capture.** Bodies are capped (default 64 KiB per response). JSON
  bodies are stored parsed. Other bodies are stored as truncated text.

Refactoring path: keep `discoverOAuthMetadata()` as a thin adapter over the new
engine so `OAuthManager` changes minimally in the first phase.

### 5.2 Report model (`ConnectionReport`)

The report is a CLI-owned artifact. Its schema is versioned under `schemas/`
like the diff and breaking schemas.

- `schemas/connection-report/0.1.0.json`, registered in
  [schemas/latest.json](../../../schemas/latest.json) and
  [schemas/cli-schema-compatibility.json](../../../schemas/cli-schema-compatibility.json).
- Starts at `0.x` because the MCP authorization model is still evolving. New
  steps and finding codes are additive (minor). Removing or renaming them is
  breaking.

Top-level shape (abridged):

```yaml
reportVersion: 0.1.0
generator: { name: mcpcontract, version: 2.3.0, command: discover }
createdAt: 2026-11-24T10:00:00Z
target:
  transport: streamable-http
  url: https://mcp.example.com/mcp
  canonicalResource: https://mcp.example.com/mcp
mcpSpecRevisions: ['2026-07-28']   # revisions the checks were evaluated against
summary:
  reachable: true
  authorization: required          # none | required | optional | unknown
  authorizationServers: 1
  protocol: { era: modern, version: '2026-07-28' }   # only if a connection was made
  outcome: needs-authorization     # connected | needs-authorization | unreachable | blocked | non-conformant
  automation:                      # derived from public metadata, see below
    tier: D                        # A none | B static credential | C client_credentials | D user + refresh | E interactive only
    basis: [grant_types_supported: authorization_code refresh_token, no client_credentials, no registration_endpoint]
    requires: [pre-registered client, one interactive consent, refresh-token storage]
  recommendedCommand: >-
    mcpcontract dump -t streamable-http -u https://mcp.example.com/mcp --auth oauth
steps:
  - id: transport.reachability
  - id: transport.edge             # CDN/WAF signals (server, cf-ray, cf-mitigated, bot challenge pages)
  - id: auth.challenge             # 401/403 + parsed WWW-Authenticate challenges
  - id: auth.prm                   # every candidate URL + verdict
  - id: auth.as-metadata           # one entry per authorization_servers[] issuer
  - id: auth.client-registration   # CIMD / pre-registration / DCR support (analysis only)
  - id: auth.scope-selection       # selected scopes + source (challenge | prm | cli | none)
  - id: auth.session               # dump --report only: strategy used, client ID, requested vs granted scopes, token expiry, refresh outcome
  - id: protocol.negotiation       # era, version, fallback path
  - id: runtime.session
  - id: runtime.cors
  - id: runtime.ping
  - id: runtime.pagination         # dump --report only
  - id: surface.summary            # dump --report only: primitive counts, server protocol capabilities, tool-level auth hints
findings:
  - code: AUTH_CHALLENGE_GET_405
    severity: warning
    message: GET on the endpoint returned 405, so the challenge was obtained with an unauthenticated POST.
output:                            # dump --report only
  file: canva-free.mcpdesc.yaml
  mcpdesc: 0.9.0
  sha256: 3f1c…
evidence:
  - file: 01-auth.challenge.http   # present when --evidence-dir is used
    sha256: 9a0e…
```

**Automation tier.** `summary.automation` gives the Observatoire tiers (O-C) a
deterministic basis. These are heuristics from public metadata, and the report
lists the `basis` for each one:

| Tier | Signal |
|---|---|
| A | No challenge, and an unauthenticated `initialize` succeeds. |
| B | A `401` without a Bearer `resource_metadata` and no PRM (likely an API key or a custom scheme). Reported as `likely`. |
| C | An AS lists `client_credentials` in `grant_types_supported`. |
| D | `authorization_code` and `refresh_token` are listed. |
| E | `authorization_code` without `refresh_token`. |

Provider documentation can contradict the metadata. For example, Canva says
there is no service account even where its REST API offers
`client_credentials`. The tier is therefore a **hint**, and the collection
recipe (O-A2) remains the authority.

Observations from `ContractDumper` (`mcpProtocolUsed`, `sessionIdSupported`,
`sessionIdHeader`, `clientCapabilitiesSent`, `corsSupport`, `ping*`,
`paginationSupport`) map one-to-one into the `runtime.*` and
`protocol.negotiation` steps. This restores what `x-cisco-metadata` used to
carry, outside the mcpdesc.

### 5.3 `discover` command

```text
mcpcontract discover -u https://mcp.example.com/mcp
mcpcontract discover -u https://mcp.example.com/mcp -o report.json --evidence-dir ./evidence
mcpcontract discover -c mcp.json -s github --format markdown -o CONNECT.md
mcpcontract discover -u https://mcp.example.com/mcp -H 'Authorization: Bearer ${TOKEN}'
mcpcontract discover -t stdio --command npx --args -y @modelcontextprotocol/server-everything
```

The single-quoted `${TOKEN}` form already works today. `-H` values and config
files are interpolated by the CLI (`interpolateEnvVars()` in `src/lib/config.ts`),
so the token does not appear in the process list or the shell history. This
should be documented (§8.1).

Options reuse the `dump` connection options (`-c`, `-s`, `-t`, `-u`, `-H`,
`--command`, `--args`, `--env`, `--protocol`, `--cors-origin`,
`--skip-cors-check`, `--oauth-resource`). The new options are:

| Option | Default | Purpose |
|---|---|---|
| `-f, --format <fmt>` | `text` on TTY, `json` otherwise | `text`, `markdown`, `json`, or `yaml`. `text` is the readable terminal report. |
| `-o, --output <path>` | stdout | Writes the report. Format is inferred from the extension when `--format` is omitted. |
| `--evidence-dir <dir>` | none | Writes raw, redacted HTTP exchanges (`NN-<step>.http`), fetched metadata documents (`*.json`), and a `SHA256SUMS` file. This replaces the collector's `curl` step and matches the Observatoire `sources/discovery/` layout (O-A3, O-A6). |
| `--auth <mode>` | `none` | `none` stops after public discovery. `oauth` continues through the interactive flow to an authenticated `initialize` (opt-in, same as `dump`). |
| `--allow-registration` | off | Allows a DCR POST when `--auth oauth` needs it. Off by default because it creates state on a third-party AS. |
| `--timeout <ms>` | 5000 | Per-request timeout. It is hard-coded to 5 s today. |
| `--fail-on <level>` | `error` | Exit-code threshold (`error`, `warning`, or `never`). |

Phases and depth:

1. **Public (default, no credentials).** Reachability, edge and WAF signals,
   unauthenticated MCP request (S1), challenge parsing, PRM, all AS metadata,
   client registration analysis, scope selection, automation tier, and CORS
   preflight. If the server does not challenge, continue to the protocol phase
   unauthenticated. This phase needs no secrets, so it can run on any CI runner
   (O-A10).
2. **Protocol.** Version negotiation (`--protocol auto` reports both the modern
   attempt and any legacy fallback), `initialize`, and capability summary. Runs
   when no authorization is required, when `-H` supplies credentials, or with
   `--auth oauth`.
3. **No listing.** `discover` does not paginate `tools/list` and similar
   methods. That is `dump`'s job. It may report the advertised capability keys.

Exit codes follow the `breaking` and `compare` convention:

- `0`: discovery completed and no finding at or above `--fail-on`.
  "Authorization required" is **not** a failure. It is a normal answer.
- `1`: a finding at or above the threshold, such as unreachable or
  non-conformant metadata.
- `2`: CLI or usage error.

Readable output example (`--format text`):

```text
MCP endpoint   https://mcp.example.com/mcp  (streamable-http)
Outcome        Authorization required (OAuth 2.1, MCP 2026-07-28)

Authorization
  ✓ 401 challenge     Bearer resource_metadata=…/.well-known/oauth-protected-resource/mcp scope="files:read"
  ✓ Resource metadata https://mcp.example.com/.well-known/oauth-protected-resource/mcp
                      resource=https://mcp.example.com/mcp  scopes_supported=files:read files:write
  ✓ Auth server       https://auth.example.com  (RFC 8414, path insertion)
                      PKCE S256 ✓  iss parameter ✓  CIMD ✓  DCR ✓ (deprecated)
  → Scopes to request files:read  (from challenge)
  → Client identity   Client ID Metadata Document (preferred by spec)

Findings
  ⚠ AUTH_CHALLENGE_GET_405  GET returned 405; challenge obtained via POST.

Next step
  mcpcontract dump -t streamable-http -u https://mcp.example.com/mcp --auth oauth
```

### 5.4 `dump --report <path>`

- Adds `--report <path>` and `--evidence-dir <dir>` to `dump`. The option
  name and JSON default follow the existing `migrate --report`. `.yaml` and
  `.md` extensions select the other renderers.
- The report records the steps that `dump` **actually executed**, including the
  authenticated phases, plus the `runtime.*` observations.
- The `auth.session` step records the provenance the Observatoire needs (O-A4):
  - the strategy actually used: `none`, `header`, `oauth-interactive`,
    `oauth-cached`, or `oauth-refresh`
  - the client ID (never the secret) and how it was obtained: `cimd`, `dcr`,
    `pre-registered`, or `default`
  - the requested scopes and their source, and the **granted** scopes from the
    token response `scope`
  - the access token lifetime, and whether a refresh token was issued or
    rotated
- The `output` block records the mcpdesc version and the SHA-256 of the emitted
  bytes. This fills `mcpdescSha256` at collection time instead of afterwards
  (O-A4).
- `surface.summary` records counts per primitive type and advertised server capability keys,
  which the Observatoire currently copies by hand (O-A5). It also records
  **tool-level auth hints** found in tool `_meta`, such as `securitySchemes`
  and `mcp/www_authenticate` (O-A9). These hints often describe per-tool scopes
  and help choose a minimal scope set (O-B2).
- It is written in a `finally` path, so a failed dump (wrong scope, `403`
  `insufficient_scope`, negotiation failure) still produces the diagnostic.
  The failing step is marked, and the S14 challenge is included.
- The mcpdesc output is unchanged.

### 5.5 Security and privacy

- **Redaction is mandatory, not optional.** Remove or mask `Authorization`,
  `Cookie`, `Set-Cookie`, `Proxy-Authorization`, any header matching existing
  sensitive patterns, query parameters such as `code`, `state`, `access_token`,
  and `client_secret`, and token response bodies. The current verbose
  `fetchJson()` prints full bodies. It must go through the same redactor.
- **Never write tokens** to the report or evidence, even with `--auth oauth`.
- **No side effects by default.** `discover` performs only `GET`s, an
  unauthenticated MCP `POST`, and a CORS `OPTIONS`. DCR and token requests need
  explicit opt-in.
- **Follow discovered URLs with care.** URLs from `resource_metadata` and
  `authorization_servers` come from the server. Use `https:` only, except
  loopback (finding S16). Do not follow cross-origin redirects silently: record
  them as attempts. Cap the number of fetches per step.
- **Edge challenges are reported, not bypassed.** When a CDN or WAF answers
  with a bot challenge (for example `cf-mitigated: challenge` or an HTML
  interstitial instead of JSON), report the outcome `blocked` with the
  observed signals. Do not retry with browser-like headers. This answers the
  Observatoire question about CI runner IPs (O-Q2) with evidence.
- **Evidence files** are created with owner-only permissions. Names are derived
  from step IDs, never from server-supplied strings, to prevent path traversal.

### 5.6 stdio (phase 2)

The MCP authorization flow does not apply to stdio (S17). For stdio, `discover`
reports:

- spawn success, time to first message, early exit code, and a bounded tail of
  stderr (useful for "missing API key" failures)
- the names of environment variables passed (never values), using
  `maskSensitiveEnv()`
- protocol negotiation and `initialize` results, as for HTTP
- an `auth.not-applicable` step citing the spec's "retrieve credentials from the
  environment" guidance

### 5.7 Optional bridge to the mcpdesc (phase 3)

Discovery results can propose **declarations** without breaking the
contract-and-observations split. `discover --emit-info <path>` can write an
enrichment fragment for `dump --info`, with an OAuth 2 `securitySchemes` entry
(authorization and token URLs, scopes) and a matching `security` requirement.
A person reviews it before it becomes part of a contract. The exact mapping must
follow the mcpdesc schema targeted by `@mcpdesc/validator`. Any gap goes
upstream to `mcpdesc/mcpdesc-specification`, not to a local patch (see
[AGENTS.md](../../../AGENTS.md)).

---

## 6. Naming

`discover` is the requested name. It collides with MCP terminology: 2026-07-28
also has *protocol* version discovery, which `--protocol auto` already performs.
The report handles this by naming sections explicitly (`auth.*` versus
`protocol.*`).

| Name | Pro | Con |
|---|---|---|
| `discover` (proposed) | Matches the spec's "authorization server discovery" and user intent | Overlaps with protocol-level discovery |
| `probe` | Neutral and accurate | Sounds like a health check |
| `doctor` | Signals troubleshooting | Less suited to evidence collection |

Recommendation: ship `discover`. Mention both meanings in `--help` and in
`mcpcontract agents --command discover`.

---

## 7. Implementation plan

| Phase | Scope | Main files |
|---|---|---|
| 1 | Diagnostics engine and recorder. Port HTTP OAuth discovery onto it. Fix S1, S2, S5, S7, and S13. Verbose log becomes a renderer. Add redactor. | `src/lib/diagnostics/*`, `src/lib/oauth/discovery.ts`, `src/lib/oauth/manager.ts` |
| 2 | `ConnectionReport` schema 0.1.0, text, markdown, JSON, and YAML renderers, and evidence writer with `SHA256SUMS`. | `schemas/connection-report/0.1.0.json`, `schemas/latest.json`, `schemas/cli-schema-compatibility.json` |
| 3 | `discover` command for HTTP and SSE (public and protocol phases), edge detection, and automation tier. | `src/commands/discover.ts`, `src/index.ts`, `src/commands/completion.ts`, `src/commands/agents.ts` |
| 4 | `dump --report` and `--evidence-dir`, mapping of `dumpExecution` to `runtime.*`, `auth.session`, output hash, `surface.summary`, and S14 capture. | `src/commands/dump.ts`, `src/lib/dumper.ts`, `src/lib/client.ts` |
| 5 | stdio diagnostics (§5.6). Client registration analysis with CIMD awareness (S10) and an RFC 9207 check (S11). | `src/lib/client.ts`, `src/lib/oauth/registration.ts` |
| 6 | Optional `--emit-info` (§5.7). | `src/commands/discover.ts` |

The related CLI changes in §8 are independent of this plan. §8.2, §8.3, and
§8.5 are small fixes that can ship as a patch before phase 1.

Tests:

- Unit tests against an in-process HTTP fixture server that covers these
  scenarios:
  - `401` with a full challenge
  - `GET` returns `405` and `POST` returns `401`
  - no challenge, with path well-known only
  - no challenge, with root well-known only
  - PRM `resource` mismatch
  - AS with a missing or mismatched `issuer`
  - path-insertion versus path-appending OIDC
  - multiple AS with one invalid
  - no S256
  - `403` `insufficient_scope`
  - non-HTTPS AS
  - CDN bot challenge (HTML `403` with `cf-mitigated: challenge`)
  - AS metadata for each automation tier (A to E)
- Golden-file tests for the text and markdown renderers and schema validation
  of JSON output.
- Redaction tests that confirm no `Authorization` header, token, or code appears
  in reports or evidence.
- Integration tests for `discover` exit codes and for `dump --report` writing
  on failure.
- Doc updates: README command list, `agents` guide, completion, and CHANGELOG
  (`### Added`). This is a MINOR bump.

---

## 8. Related CLI changes

The Observatoire log exposes problems that are outside `discover` and
`dump --report`, but that block the same automation goal. Each is checked
against the code of 2.2.1.

**Status:** §8.2–§8.5 are implemented in [Unreleased] (see CHANGELOG). §8.1
is deferred.

### 8.1 Headless authentication (O-B1, O-B6, O-C tier D) — deferred

**Correction to O-B1.** The CLI *does* persist tokens. `TokenStorage` keeps
AES-GCM encrypted tokens under `~/.mcpcontract/oauth/`. Cached access tokens
are reused. When an access token expires, the CLI uses the `refresh_token`
grant, and the rotated refresh token is written back. This matters for Canva,
where refresh tokens are single-use. Interactive consent is needed only on a
cache miss.

The cache is not usable for automation:

- Its location is fixed to the home directory, and the encryption key file is
  stored next to the tokens.
- There is no import or export, so a vault cannot seed it or collect it.
- The cache key includes the scope set, so changing `--oauth-scope` forces a
  new consent.
- There is **no locking**. Two concurrent runs can both redeem the same
  single-use refresh token, and one of them invalidates the other's grant.

Proposal (a separate security design is needed before implementation):

| Change | Purpose |
|---|---|
| Document `-H 'Authorization: Bearer ${TOKEN}'` and `${VAR}` in config headers | Existing headless path for tiers B and D with an external broker. The secret stays out of argv. |
| `--oauth-refresh-token-file <path>` on `dump` and `discover` | Non-interactive tier D. Reads the refresh token, redeems it, writes the rotated token back **before** using the new access token (temporary file and rename, mode `0600`), and holds an exclusive lock for the whole run. It fails without a browser fallback. |
| `mcpcontract auth login … --refresh-token-out <path>` | One-time interactive consent that produces the file above, so a person can seed a vault. |
| `--oauth-grant client_credentials` | Tier C, only when the AS lists that grant. Lower priority, because no observed server needs it yet. |
| Lock the existing token cache per cache key | Prevents the same race for interactive users. |

The CLI never reads from or writes to a vault directly. CI fetches the file
from the vault, runs the CLI, and writes the file back. This keeps the choice
of secret store (O-Q1) out of the CLI.

### 8.2 Scope selection is restrictive, and the help says otherwise (O-B2, S12)

`--oauth-scope` already **replaces** the computed scope set
(`OAuthManager.resolveScopes()`). The help text and `agents` guide say
"additional", which led the collector to request all 16 Canva scopes.

Changes:

- Fix the help text to say: "Request exactly these scopes (repeatable).
  Overrides the challenge and PRM selection."
- Log the selected scopes and their source without `-v`. Record the requested
  and granted scopes in `auth.session`.
- With no challenge `scope`, requesting every `scopes_supported` value is what
  the spec requires. Least privilege is the operator's choice, made with
  `--oauth-scope` and recorded in the recipe (O-A2). `surface.summary` tool
  hints (§5.4) help find a minimal set.

### 8.3 Fail early when no client registration path exists (O-B3, S18)

When the AS has no `registration_endpoint`, does not advertise CIMD, and no
`--oauth-client-id` is given, stop **before** opening the browser. Name the
issuer and the developer portal step in the error. Today the CLI falls back to
`com.cisco.devnet.mcpcontract`, which the AS does not know, and the failure
only appears in the browser.

### 8.4 Client secret off the command line (O-B4)

`--oauth-client-secret <secret>` puts the secret in the shell history and the
process list. `-H` and config files already interpolate `${VAR}`, but this
option does not.

- Apply the same `${VAR}` interpolation to `--oauth-client-id` and
  `--oauth-client-secret`, for consistency and no new flags.
- Add `--oauth-client-secret-file <path>` for secret mounts.
- Print a warning when the literal value of `--oauth-client-secret` does not
  come from interpolation.

### 8.5 `diff` reports key-order changes as breaking (O-B7)

This is confirmed in `src/lib/differ.ts`. `outputSchema`, examples, tags, and
enum values are compared with `JSON.stringify(a) !== JSON.stringify(b)`, which
is sensitive to key order. A server that serializes schemas
non-deterministically produces false **breaking** results. This is a defect,
not a usage problem. Users should not need `normalize --key-order sorted`
before `diff`.

- Compare JSON values with a canonical deep equality (object keys unordered,
  array order significant). Treat `enum` as a set.
- Add regression fixtures: a key-order-only change gives no change, and an
  enum reorder gives no change.
- Clarify in `normalize --help` that `document` orders MCP Description
  members but keeps JSON Schema keyword order. Only `sorted` reorders inside
  schemas. This explains what the collector saw.
- This is a PATCH fix. Note it in the CHANGELOG, because `breaking` results
  can change for existing inputs.

### 8.6 Not proposed for the CLI

| Entry | Reason |
|---|---|
| O-A1, O-A2, O-A5, O-A11, O-A12 | These belong to the Observatoire repository layout, collection recipe, and site. `dump --report` supplies the data (counts, provenance) that the recipe and `server.yaml` need. `diff` already works between variants. |
| O-A3, O-A8 (docs vs. surface) | The tool-name set difference between provider documentation and the mcpdesc is a pipeline concern. It depends on per-provider extraction rules. Reconsider if several collectors need it. |
| O-A7, O-A13 (plan-dependent surface) | The CLI cannot see the account plan. `auth.session` records the granted scopes and client ID, which separates variants. The plan label belongs to the recipe. |
| O-Q3, O-Q4 | Policy questions for the Observatoire. |

---

## 9. Feedback traceability

| Entry | Disposition |
|---|---|
| O-A4 provenance, hash, auth strategy | `dump --report`: `auth.session` and `output.sha256` (§5.4) |
| O-A5 hand-copied counts | `dump --report`: `surface.summary` (§5.4) |
| O-A6 discovery evidence | `discover --evidence-dir` with `SHA256SUMS` (§5.3) |
| O-A9 vendor `_meta` | Tool-level auth hints in `surface.summary`. Other `_meta` criteria belong to the Observatoire. |
| O-A10 public probe and authenticated job | `discover` default mode needs no secrets (§5.3) |
| O-B1 interactive only | Corrected (the cache exists). Headless refresh in §8.1. |
| O-B2 every scope requested | Help fix, plus scopes recorded (§8.2) |
| O-B3 default client ID | Fail early (§8.3, S18) |
| O-B4 secret on the command line | Interpolation and file input (§8.4) |
| O-B5 discovery only logged | `discover` and `dump --report` (§5) |
| O-B6 token input | `--oauth-refresh-token-file` (§8.1). Access tokens already work through `-H` with `${VAR}`. |
| O-B7 key-order false breaking | `diff` defect fix (§8.5) |
| O-C auth tiers | `summary.automation` (§5.2) |
| O-Q1 secret store | Out of the CLI by design (§8.1) |
| O-Q2 CDN challenges on CI | `transport.edge` step and `blocked` outcome (§5.5) |

---

## 10. Open questions

1. **Default format on a TTY.** Should it be `text`, or `markdown`, which
   renders well in tickets? This design proposes `text` on a TTY and `json`
   when piped.
2. **Authorization required but no AS metadata.** Should this be `error`, with
   the outcome `non-conformant`, or `warning`? The spec makes PRM a server MUST,
   which argues for `error`.
3. **Report name.** `ConnectionReport` versus `DiscoveryReport`. The former also
   fits `dump --report`, which covers more than discovery.
4. **Client ID Metadata Document hosting.** Should `dump` adopt CIMD now, given
   that `CLIENT_METADATA.clientMetadataUri` is already defined? Or is that a
   separate decision?
5. **Collector contract.** Should the stable `step.id` and `finding.code`
   catalog be documented for third-party tools, similar to the rules catalog?
6. **Headless refresh scope.** Should `--oauth-refresh-token-file` and
   `auth login` (§8.1) live in this CLI, or should mcpcontract only accept
   tokens through `-H` and leave refresh to an external broker? The
   single-use refresh token and write-back requirement argue for doing it
   once, correctly, in the CLI.
7. **Enum ordering in `diff`.** Is a reorder-only enum change always a
   non-change, or should it be reported at `info` level (§8.5)?
