# Changelog

All notable changes to mcpcontract will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

<!-- toc -->

- [[Unreleased]](#unreleased)
- [[2.4.0] - 2026-12-25](#240---2026-12-25)
- [[2.4.0-rc.4] - 2026-12-23](#240-rc4---2026-12-23)
- [[2.4.0-rc.3] - 2026-12-22](#240-rc3---2026-12-22)
- [[2.4.0-rc.2] - 2026-12-21](#240-rc2---2026-12-21)
- [[2.4.0-rc.1] - 2026-11-29](#240-rc1---2026-11-29)
- [[2.3.0] - 2026-11-28](#230---2026-11-28)
- [[2.2.1] - 2026-11-20](#221---2026-11-20)
- [[2.2.0] - 2026-11-17](#220---2026-11-17)
- [[2.1.0-rc.2] - 2026-11-05](#210-rc2---2026-11-05)
- [[2.1.0-rc.1] - 2026-11-02](#210-rc1---2026-11-02)
- [[2.0.5] - 2026-10-27](#205---2026-10-27)
- [[2.0.4] - 2026-10-27](#204---2026-10-27)
- [[2.0.3] - 2026-10-22](#203---2026-10-22)
- [[2.0.2] - 2026-09-15](#202---2026-09-15)
- [[2.0.1] - 2026-09-09](#201---2026-09-09)
- [[2.0.0] - 2026-09-09](#200---2026-09-09)
- [[2.0.0-rc.2] - 2026-09-07](#200-rc2---2026-09-07)
- [[2.0.0-rc.1] - 2026-09-01](#200-rc1---2026-09-01)
- [[1.2.3] - 2026-08-20](#123---2026-08-20)
- [[1.2.2] - 2026-08-17](#122---2026-08-17)
- [[1.2.1] - 2026-08-17](#121---2026-08-17)
- [[1.2.0] - 2026-08-17](#120---2026-08-17)
- [[1.1.3] - 2026-07-30](#113---2026-07-30)
- [[1.1.2] - 2026-07-30](#112---2026-07-30)
- [[1.1.1] - 2026-07-28](#111---2026-07-28)
- [[1.1.0] - 2026-07-20](#110---2026-07-20)
- [[1.1.0-rc.2] - 2026-07-02](#110-rc2---2026-07-02)
- [[1.0.0] - 2026-07-01](#100---2026-07-01)
- [[1.0.0-rc.5] - 2026-07-01](#100-rc5---2026-07-01)
- [[1.0.0-rc.4] - 2026-06-30](#100-rc4---2026-06-30)
- [[1.0.0-rc.3] - 2026-06-29](#100-rc3---2026-06-29)
- [[1.0.0-rc.2] - 2026-06-25](#100-rc2---2026-06-25)
- [[1.0.0-rc.1] - 2026-06-04](#100-rc1---2026-06-04)

<!-- tocstop -->

## [Unreleased]

## [2.4.0] - 2026-12-25

### Changed

- Adopted stable MCP Description 0.9.1 with `@mcpdesc/core` 0.14.0 and
  `@mcpdesc/validator` 0.15.0. Dumps and migrations use the final rules and
  schema. The CLI rejects retired 0.9.1 RC.2 schema pins; update or remove the
  schema identity and validate under the final rules, or use CLI 2.4.0-rc.4
  to process unchanged RC.2 documents.

## [2.4.0-rc.4] - 2026-12-23

### Fixed

- `diff` and `compare` report extension additions, removals and changes, completion capability changes, and server instruction changes. Extension changes are conservatively classified as breaking; instruction changes require human review.

## [2.4.0-rc.3] - 2026-12-22

### Security

- Updated dependency resolutions to address npm audit findings in `cross-spawn`, `semver`, `glob`, and `minimatch`.

### Added

- `migrate` upgrades MCP Description `0.9.0` to `0.9.1`.
- `dump --omit-schema` leaves `$schema` out of the generated document.
- `dump --report` records in `runtime.listings` how each primitive list was obtained, and reports advertised lists the server does not implement.
- `diff` and `compare` warn when a populated list becomes omitted in a `0.9.1` target. The entries are still reported as removed.

### Changed

- **Breaking:** `dump` writes MCP Description `0.9.1`, using the default rules and `$schema` of the installed `@mcpdesc` libraries (currently a release candidate). Use CLI 2.2.1 for `0.9.0` dumps.
- `dump` writes `[]` when the server returns an empty list, and omits lists the server does not advertise or implement. A present list is complete for the surface observed at capture time.
- `dump` accepts servers that return empty prompt `arguments`, which `0.9.0` rejected.
- **Breaking:** `migrate` takes one step per run, so a `0.9.0` input is now upgraded to `0.9.1` instead of being returned unchanged.
- Updated Jest and its development dependencies to remove deprecated `glob` and `inflight` packages.
- Moved CLI release selection guidance to the command reference index instead of embedding the package version in the generated `dump` page.
- A `$schema` naming an unsupported release candidate now fails with a message that names the candidate and says how to update the document. This applies to RC documents, including `0.9.1-rc.2` dumps once a later CLI drops that candidate.

### Removed

- **Breaking:** `dump --to-version`. Each CLI release writes one format.

## [2.4.0-rc.2] - 2026-12-21

### Added

- Added preview processing for MCP Description `0.9.1` using the library default from `@mcpdesc/core` `0.14.0-rc.3` and `@mcpdesc/validator` `0.15.0-rc.3` (selector `0.9.1-rc.2`). Schema-less inputs defer selector choice to the libraries; stable `0.9.0` remains the default dump format and migration target, and preview dump output is not supported.
- `dump --report-capture` includes SDK-parsed pre-conversion declarations in a diagnostics report, and `--protocol-wire-report` records sensitive transport-level JSON-RPC messages for troubleshooting.
- Added a detailed online `dump` authentication and OAuth guide covering discovery, registered clients, scopes, secrets, callback URLs, and troubleshooting.

### Changed

- Dump reports include sanitized invocation options and retain completed capture counts and runtime data on validation failures. Prompt validation errors identify the affected prompt.
- Refined `dump` help for humans and coding agents: terminal help links to focused agent guidance, while the agent guide directs complex OAuth cases to the detailed online guide. This documentation refactor is limited to `dump` for this release.
- Updated current dump documentation to describe an observed server surface and distinguish MCP primitives from protocol capabilities.

## [2.4.0-rc.1] - 2026-11-29

### Added

- Added `discover`, a credential-free public MCP endpoint diagnostics command.
  It inspects unauthenticated HTTP challenges, Protected Resource Metadata,
  authorization server metadata, scopes, grants, PKCE support, and optional
  evidence files with SHA-256 hashes. Supported output formats are text, JSON,
  YAML, and Markdown.
- Added `dump --report <path>` for a machine-readable or human-readable report
  of the actual dump attempt, including runtime observations and primitive
  counts. The report is written on success and on failure and may use JSON,
  YAML, or Markdown inferred from its file extension.
- Added `discover --evidence-dir` and `--timeout` for reproducible public
  discovery evidence. The command does not open a browser, register a client,
  acquire a token, or require an MCP account.

### Changed

- `discover` is an RC command; it may evolve while public discovery coverage
  expands for 2026-07-28 and legacy transports. It is intentionally public-only
  in this release and does not run the MCP protocol initialization sequence.

## [2.3.0] - 2026-11-28

### Added

- `dump --oauth-client-secret-file <path>` reads a confidential client secret
  from a file. `--oauth-client-id` and `--oauth-client-secret` now accept
  `${VAR}` references, like `-H`. A literal `--oauth-client-secret` value
  prints a warning, because it is visible in shell history and the process list.

### Changed

- `dump` now fails before opening the browser when the authorization server
  does not offer dynamic client registration and no `--oauth-client-id` is
  given. It previously fell back to a built-in client ID that such servers do
  not recognize.
- `dump` reports the OAuth scopes it requests, and their source, without `-v`.
- Corrected the `--oauth-scope` help: the option sets the exact scopes to
  request, replacing the challenge or resource metadata selection. It does not
  add to them.

### Fixed

- `dump` no longer sends an MCP `ping` request by default. `--ping` opts into
  a legacy-era compatibility and latency check; modern protocol eras never
  receive a ping. The legacy ping timeout is now cancelled after success.
- `diff` no longer reports changes when only the JSON key order differs in
  `outputSchema`, examples, or tags. Reordered `enum` values are no longer
  reported as a change. Previously, servers that serialize schemas
  non-deterministically produced false breaking changes in `breaking`.

## [2.2.1] - 2026-11-20

### Changed

- `validate --show-compatibility` now summarizes the installed CLI by default.
  It highlights stable CLI versions for historical processing and conversion.
  Use `--display full` for curated history, including prereleases. The history
  adds 2.0.5 and 1.2.4 without changing the JSON format or filtering rules.

### Fixed

- Corrected agent guide examples and shell completion candidates to match supported commands and options.
- Updated tutorials and refreshed the bundled documentation examples for stable MCP Description 0.9.0.

## [2.2.0] - 2026-11-17

### Added

- Adopted stable MCP Description 0.9.0 with `@mcpdesc/core` 0.13.0 and
  `@mcpdesc/validator` 0.14.0, including native document-order projection
  and the validator's structured diagnostic detail and related locations.
- Added `normalize` for document-oriented JSON/YAML serialization, plus
  `project --key-order document` for native declaration output.
- Added `migrate --key-order preserve|document|sorted` to control serialization,
  including document-oriented ordering in the migration step.

### Changed

- 0.9.0 processing now uses the final schema and selector; upstream-retired
  drafts and RC snapshots are no longer selectable in this CLI. Validation text
  output retains structured diagnostic details and related component-definition
  locations.
- Stable 0.9.0 is now the default dump format. Upstream finalization may change
  diagnostic paths, rule attribution, or validity from RC.3; unknown members in
  Tool Interaction Example elicitation responses are rejected by the validator.
- MCP Description YAML output from `normalize`, `dump`, `split`, `migrate`,
  and `project` uses core's Section 15.9 normalized presentation, including
  safe scalar/key quoting, quoted protocol versions, lossless multiline values,
  and exactly one final LF. `normalize --key-order sorted` remains supported.
  JSON formatting and command-specific ordering defaults are unchanged.
- **Breaking:** modern MCP Description readers consistently use core's JSON
  scalar recognition with string fallback. Plain `0o12`, `0x12`, `012`,
  `TRUE`, and `~` are strings; use JSON scalar spellings for intended numbers,
  booleans, and nulls. Unsupported tags and non-finite numbers are rejected.
  Enrichment and migration-fix files use the same scalar rules; unrelated
  configuration, catalog, and analysis formats retain their existing parsing.
- MCP Description 0.8.0 inputs receive a non-blocking migration recommendation
  on stderr, except in `migrate`. No input is silently upgraded.
- **Breaking:** `migrate` now targets stable MCP Description 0.9.0 rules by
  default rather than stable 0.8.0. The `migrate` `--to-version` option has
  been removed; `dump` now defaults to stable 0.9.0.
  Already-current inputs are validated and reported unchanged.

### Removed

- **Breaking:** local 0.7.0 validation and migration, and active legacy-dump
  conversion. `convert` remains a guidance-only command: normal invocations
  fail without writing files; `--guide` succeeds. All 0.7.0 inputs redirect
  to CLI 2.0.5 for conversion to 0.8.0. CLI 1.2.4 remains the historical
  0.7.0 processing release, not a 0.8.0 converter. Archived schemas remain.

## [2.1.0-rc.2] - 2026-11-05

### Added

- Adopted MCP Description RC.1 with `@mcpdesc/core` 0.13.0-rc.5 and
  `@mcpdesc/validator` 0.14.0-rc.5, preserving RC.1 validation result format
  1.3.0, protocol-version rule identities, diagnostics, and per-rule results.
- Added `--to-version` and exact output selector support to `dump` and `convert`.
- Documented the implemented versions-and-selectors policy and user guide,
  including schema-derived pins, maintained defaults, and CLI snapshot retirement.

### Changed

- Stable 0.8.0 is the default output and migration destination. Request 0.9.0
  explicitly for maintained preview rules, currently RC.1. No implicit downgrades.
- Input rules now follow explicit selector, recognized same-format schema, then
  maintained format default. Shared 0.8.0 schema identities use the maintained
  revision; original stable and unique Draft 4 pins remain available.
- Modern processing accepts 0.8.0 and 0.9.0; native projection requires 0.9.0.
  CLI selector support is intentionally narrower than underlying library support.
- Validation and migration reports distinguish explicit, schema-derived, and
  default selections. Migration source and destination selectors are independent.

### Fixed

- Reused the split selector when validating generated subsets and enabled native
  RC.1 projection without a draft-only guard. Wizard output choices are forwarded.

## [2.1.0-rc.1] - 2026-11-02

### Added

- Added MCP Description `0.9.0` Draft 4 capture and validation using
  `@mcpdesc/core` `0.13.0-rc.4` and `@mcpdesc/validator` `0.14.0-rc.4`.
- Added `project` for exporting Effective Protocol Views and native MCP
  declarations, plus `migrate` for reviewed, chained `0.7.0` to `0.8.0` to `0.9.0`
  upgrades with reports, explicit fixes, and original-input JSON Patch output.
- Added rule identities and per-rule results to validation reports; failed
  reports can now be saved with `--output`.

### Changed

- **Processing policy change:** `dump`, `project`, `document`, `diff`, `compare`,
  and `split` target `0.9.0-draft.4` only. Schema-less 0.9.0 documents use this
  pinned selector; historical processing uses CLI 1.2.4 for 0.7.0 or 2.0.5 for
  0.8.0. Historical validation and migration remain supported.
- `convert` is no longer deprecated and now only converts legacy capability
  dumps to active mcpdesc. MCP Description upgrades belong to `migrate`;
  reverse dump export is removed.
- `migrate` defaults to the active target; `--to-version 0.8.0` can explicitly
  stop a 0.7.0 upgrade at its intermediate format. No command silently upgrades
  a processing input.

### Fixed

- Simplified the main help command list by omitting repetitive `[options]`
  markers; individual command help retains its full usage.
- Aligned top-level and command help usage to show required input files and
  options explicitly, while preserving file-free informational modes and
  genuinely optional arguments such as the completion shell.
- Corrected help for legacy dump handling, output serialization inference,
  unimplemented rename detection, protocol selection, native projection,
  migration fixes files, and nested rules commands.

## [2.0.5] - 2026-10-27

### Security

- Updated `@modelcontextprotocol/client` to 2.3.1, Handlebars to 4.7.10,
  markdown-it to 14.3.3, fast-uri to 3.1.9, zod to 4.6.7, and
  brace-expansion to 5.0.12 to address reported security advisories.

## [2.0.4] - 2026-10-27

### Changed

- Reissued the MCP Description validator integration from 2.0.3 as a
  fix-forward release after that version failed during npm publication.
- Switched the npm publish workflow from the obsolete `NPM_TOKEN` path to npm
  Trusted Publishing with GitHub Actions OIDC.
- Documented that release branches, commits, merges, tags, and pushes must use
  `git` with the `stsfartz@cisco.com` identity rather than GitHub CLI release
  mutations or GitHub-generated merge commits.

## [2.0.3] - 2026-10-22

### Changed

- Updated to `@mcpdesc/validator` 0.13.0 and adopted its maintained default
  selector for MCP Description 0.8.0 validation. Explicit immutable selector
  pins remain only where exact-contract operations require them.

### Fixed

- Legacy MCP contract dumps now preserve unknown and custom JSON Schema
  keywords, including `x-mcp-header`, without treating their inactive modern
  MCP semantics as invalid. MCP-specific `x-mcp-header` validation still
  applies to protocol version `2026-07-28`.
- MCP Description 0.8.0 validation now accepts documents without `$schema`,
  while continuing to reject unknown schema identities and unsupported format
  versions.

## [2.0.2] - 2026-09-15

### Fixed

- The dump wizard now launches the generated command without a shell, removing
  Node.js `[DEP0190]` warnings and preserving user-supplied arguments without
  shell interpretation.

## [2.0.1] - 2026-09-09

### Changed

- Updated MCP Description documentation to direct readers to
  [mcpdesc.org](https://mcpdesc.org/format/) and contributors to the canonical
  [`mcpdesc/mcpdesc-specification`](https://github.com/mcpdesc/mcpdesc-specification)
  repository. The bundled v0.7 specification and schemas are now clearly marked
  as historical compatibility material.
- Corrected the npm installation command to use the published
  `@cisco_open/mcptoolkit-contract` package name.

### Security

- Updated the transitive development dependency override for `js-yaml` to
  `^4.3.2`, resolving GHSA-2883-xcg3-v3hh / CVE-2026-84375 (unbounded CPU use
  when parsing empty merge sources).

## [2.0.0] - 2026-09-09

### Changed

- Updated to `@mcpdesc/core` 0.11.0 and `@mcpdesc/validator` 0.12.0; new
  dumps, validation, projection, splitting, and migration now
  target MCP Description `0.8.0` and its canonical schema URI.

## [2.0.0-rc.2] - 2026-09-07

### Changed

- `dump` now warns about server capabilities that MCP Description cannot
  represent and omits them instead of generating an invalid document.
- Updated new dumps to MCP Description `0.8.0-rc.2` with
  `@mcpdesc/core` 0.8.0 and `@mcpdesc/validator` 0.9.0. Validation now warns
  when servers advertise extension negotiation before MCP `2026-07-28`.
- Simplified \`dump --help\` into a concise grouped reference and expanded
  \`agents --command dump\` as the detailed guide for advanced connection,
  OAuth, CORS, and pagination behavior.

### Fixed

- Dump diagnostics now use consistent `[LOG]`, `[WARN]`, and `[VERBOSE]`
  prefixes, and servers without prompts no longer emit an SDK debug trace.
- Stateful Streamable HTTP dumps now fall back to the canonical
  \`Mcp-Session-Id\` header name when raw response-header inspection is
  unavailable, instead of failing after server-surface collection.

## [2.0.0-rc.1] - 2026-09-01

### Added

- Added dual-era MCP negotiation for legacy initialize/session servers and
  stateless MCP `2026-07-28` discovery, with `--protocol auto`, `legacy`, and
  `2026-07-28` modes across CLI help and shell completions.
- Added `--protocol-version` selection to `diff`, `compare`, and `document` for
  processing one effective view of a multi-version MCP Description.

### Changed

- **Breaking:** `dump` now emits MCP Description `0.8.0-rc.1` with its exact
  immutable `$schema` URI instead of mcpdesc 0.7.0, and no longer generates
  `x-cisco-metadata`.
- **Breaking:** the minimum supported Node.js version is now 22.
- Replaced the legacy MCP SDK integration with `@modelcontextprotocol/client`
  2.0.0 and adopted `@mcpdesc/validator` 0.5.0 for exact RC.1 validation.
- Upgraded `@mcpdesc/core` to 0.4.0 and delegated RC.1 declaration selection
  and MCP Description 0.7.0 migration to shared semantic operations.
- Validation now dispatches MCP Description 0.8.0 documents by exact snapshot
  without falling back to a mutable latest schema; historical 0.7.0
  validation remains available.
- `split` now preserves all protocol-scoped variants of selected tool identities
  and document-wide content without generating split metadata or altering an
  existing extension.
- The deprecated `convert` command now validates and migrates mcpdesc 0.7.0
  documents to MCP Description 0.8.0 RC.1.
- CI and npm publication now run only on supported Node.js releases, package
  creation starts from a clean build, and release tags must exactly match the
  reviewed package version.

### Changed

- Upgraded `@mcpdesc/core` to 0.2.0 and delegated Draft 4 declaration selection
  and MCP Description 0.7.0 migration to its shared semantic operations.
- `split` now preserves all protocol-scoped variants of selected tool identities
  and document-wide content without generating split metadata.
- The deprecated `convert` command now validates and migrates mcpdesc 0.7.0
  documents to MCP Description 0.8.0 Draft 4.

## [1.2.3] - 2026-08-20

### Fixed

- Updated `overrides.js-yaml` to `^4.3.1` so dependency resolution avoids vulnerable `js-yaml` 4.0.0-4.3.0 (quadratic CPU consumption in `!!omap` resolution, GHSA-5p4m-2wfm-xmqj).

## [1.2.2] - 2026-08-17

### Fixed

- `dump` authentication behavior is now explicit when `--auth` is omitted for HTTP and SSE transports. The CLI help and runtime logging now state that the omitted mode defaults to unauthenticated access and that users must choose `--auth auto` to probe for OAuth or `--auth oauth` to require it.
- The interactive dump wizard now prompts for authentication mode on HTTP and SSE transports and includes `--auth` in the generated command, avoiding silent fallback to unauthenticated access.

## [1.2.1] - 2026-08-17

### Fixed

- `dump --auth oauth` now defaults to the loopback callback URI `http://127.0.0.1:6274/oauth/callback` instead of `/callback`, and the CLI help, agent guide, completions, and user docs now describe that default consistently.
- When the implicit default OAuth callback port `6274` is already in use, `dump` now logs the conflict and retries with a random local loopback port up to 3 times. If no free port is found, the command exits with a configuration error that tells users to set an explicit callback URI with `--oauth-callback-url`.
- Explicit `--oauth-callback-url` behavior remains authoritative: its path is still applied to the local listener, and its configured callback port behavior is preserved.

## [1.2.0] - 2026-08-17

OAuth interoperability release. Fixes all known OAuth flow failures against strict
providers (Miro confirmed working end-to-end), adds the `--oauth-callback-url` flag
for tunnel/hosted scenarios, and cleans up process lifecycle and documentation.

### Fixed

- **OAuth redirect URI consistency — root cause of `invalid_request` errors from
  strict providers such as Miro.** Three interrelated bugs caused the redirect
  URI used for dynamic client registration, the authorization request, and the
  token exchange to differ, so any IdP that enforces exact-match URI validation
  (correct per RFC 6749) would reject the flow:

  1. **Redirect URI resolved after registration.** The loopback listener was
     started inside `performAuthorizationCodeFlow` (only reached after a
     token-cache miss), while dynamic client registration had already run with the
     stale `http://localhost` constant. The URI is now resolved from CLI options
     before `ensureClientIdentity`, so registration and authorization always use
     the exact same string.
  2. **Storage key did not include the redirect URI.** A cached registration for
     one callback URL was silently served when the URI changed. The key is now
     `issuer|endpoint|softwareId|redirectUri`.
  3. **`http://localhost` vs `http://127.0.0.1` mismatch.** `CLIENT_METADATA`
     held `http://localhost`; the listener bound to `127.0.0.1`. Most IdPs treat
     these as distinct origins. The constant has been removed; all redirect URIs
     are now computed at runtime from CLI options.

- **Fixed port replaces random port.** The local OAuth callback listener now
  binds to a stable default port (`6274`, `DEFAULT_OAUTH_CALLBACK_PORT`) instead
  of an OS-assigned random port. Users can pre-register
  `http://127.0.0.1:6274/callback` in their OAuth app settings once. If port
  6274 is in use the error message instructs users to specify an alternative with
  `--oauth-callback-port`.

- **Custom callback path support.** The path component of `--oauth-callback-url`
  (e.g. `/oauth/callback`) is extracted and applied to both the local listener and
  the redirect URI sent to the authorization server, so providers that require a
  specific path work without extra flags.

- **OAuth token exchange no longer fails with HS256 `id_token` (Miro fix).**
  Some servers (Miro confirmed) return an `id_token` signed with HS256 alongside
  the `access_token`. `oauth4webapi` defaults to expecting RS256 and threw
  `OAUTH_INVALID_RESPONSE` before `access_token` could be extracted. The token
  exchange is now performed as a direct `fetch` to `token_endpoint` — extracting
  `access_token`, `refresh_token`, `expires_in`, and `scope` without touching
  `id_token`. PKCE remains enforced server-side; state is validated locally.

- **`dump` process now exits after success.** The HTTP transport
  (`StreamableHTTPClientTransport`) kept the Node.js event loop alive after the
  dump completed because open sockets were not fully released by `close()`.
  `process.exit(0)` is now called on success, consistent with `diff` and
  `compare`.

- **Removed unsafe retry on `OAUTH_INVALID_RESPONSE`.** The previous patch
  retried the token exchange without the `resource` parameter when the first
  attempt failed. Most servers consume the authorization code even on a failed
  exchange, so the retry produced `invalid_grant` on the second attempt. The
  retry has been removed; the first-attempt error is now fully logged in verbose
  mode instead.

- **Full OAuth error diagnostics in `--verbose` mode.** The token-exchange catch
  block now serialises all own properties of the `ClientError` (including
  non-enumerable `code`, `cause`, and JWT header details from
  `OperationProcessingError`) into `[OAUTH DEBUG]` lines, making JWT algorithm
  mismatches and unexpected server responses diagnosable without adding temporary
  instrumentation.

### Added

- **`--oauth-callback-url <url>` flag** on `dump`. Overrides the full OAuth
  redirect URI for tunnel and hosted-proxy flows (e.g. ngrok, corporate proxies):

  ```bash
  # ngrok forwards https://abc.ngrok.io/oauth/callback → http://127.0.0.1:6274/oauth/callback
  mcpcontract dump --auth oauth \
    --oauth-callback-url https://abc.ngrok.io/oauth/callback \
    --url https://mcp.example.com/sse
  ```

  Rules: non-loopback URLs must use HTTPS; loopback URLs with an explicit port
  cause the listener to bind to that port automatically; the path is used for
  both the local listener and the redirect URI; pair with `--oauth-callback-port`
  to control the local binding port when the external URL uses a standard port.

- **Exit code reference** — `docs/users/reference/exit-codes.md` documents the
  normative exit code for every command, with per-command tables and CI/CD usage
  examples.

### Changed

- **OAuth documentation updated.** `docs/maintainers/implementation/mcp-auth-explained.md`
  gains a *How mcpcontract Implements This Flow* section covering: the field-by-field
  usage of Authorization Server Metadata, why the token exchange uses a raw fetch
  instead of openid-client, and the callback URL/port/path model.
  `docs/maintainers/implementation/33-oauth-best-practices.md` gains a *v1.2.0*
  section documenting all six implementation changes with code excerpts and rationale.

## [1.1.3] - 2026-07-30

Housekeeping patch. No CLI or schema changes.

### Fixed

- **README status badge was not synced before tagging v1.1.2.** The badge now
  correctly reflects the released version. `npm run prerelease` (which calls
  `sync-badge`) must be run before every release commit going forward.

### Changed

- **Release skill updated** (`.github/skills/release/SKILL.md`): removed
  spec/schema-management steps (the `mcpdesc` specification is no longer
  maintained in this repository), added the AI-agent automated release workflow
  section (ported from `mcptoolkit-mock`), and added an explicit call-out that
  badge sync must not be skipped.

## [1.1.2] - 2026-07-30

### Security

- **Remediated npm audit vulnerabilities to zero.**
  - Applied `npm audit fix` for direct/transitive updates, including the MCP SDK
    transitive dependency path.
  - Added `overrides.brace-expansion: "^5.0.9"` to force a patched
    `brace-expansion` version across dependency paths and eliminate remaining
    high-severity findings reported through the Jest tree.
  - Kept `overrides.js-yaml: "^4.2.0"` to enforce the patched `js-yaml` line.

### Changed

- **Publish workflow now supports RC tag testing without editing `package.json`
  again.** A stable base version in `package.json` (for example `1.1.2`) can be
  published as `next` using a pre-release tag (for example `v1.1.2-rc.1`);
  later, tagging `v1.1.2` publishes the same base release as `latest`.

## [1.1.1] - 2026-07-28

Documentation-only patch release. No CLI or schema changes.

### Fixed

- **Corrected invalid CLI flags in `docs/users`.** Several examples used flags
  that do not exist on the current CLI and would fail if copied verbatim:
  - `mcpcontract document --input <file>` → `document` takes a positional file
    argument (fixed in `tutorials/splitting-large-dumps.md` and
    `examples/split-example.md`).
  - `mcpcontract diff --old/--new` → `diff` uses `--from`/`--to`
    (`examples/split-example.md`).
  - `mcpcontract changelog --template release` → `release` is a `--format`
    value, not a template file (`tutorials/splitting-large-dumps.md`).
- **Removed a duplicated “Split → Document” workflow section** and a broken
  code fence / duplicated script line in
  `tutorials/complete-workflow.md` and `tutorials/splitting-large-dumps.md`.

### Changed

- **Dropped hard-coded version numbers from the rules catalog tutorial** so it
  no longer goes stale (`tutorials/rules-catalog.md`).

### Added

- **Documented the `rules list-catalogs` subcommand** in the README rules
  section and the rules catalog tutorial.

## [1.1.0] - 2026-07-20

First stable release of the `1.1.x` line. Promotes `1.1.0-rc.2` — headlined by the new one-step [`compare`](#110-rc2---2026-07-02) command — and folds in the OSS-automation and specification work that landed after the release candidate.

## [1.1.0-rc.2] - 2026-07-02

### Added

- **`compare` command** — runs the full comparison pipeline (diff → breaking
  analysis → changelog rendering) in a single invocation. Changelog goes to
  stdout (or `--output`); verbose report (verdict, counts, version recommendation)
  goes to stderr. Shares `breaking`'s exit-code contract (`0` compatible, `1`
  breaking, `2` error) with an `--exit-zero` opt-out that never masks `2`.
  Options: `--from`, `--to`, `--output`, `--rules`, `--format` (release/compact),
  `--suggest-version`, `--exit-zero`, `--quiet`, `--emit-diff`, `--emit-breaking`.

### Changed

- **Docs updated to use `compare` as the default comparison workflow.**
  `docs/101-tutorial.md` and `docs/users/tutorials/complete-workflow.md` now
  present `compare` as the standard one-step command for comparing two dumps.
  The lower-level `diff`, `breaking`, and `changelog` commands are retained and
  documented as advanced scenarios — primarily for CI/CD pipelines that need
  fine-grained control over individual pipeline stages or artifact caching.

### Removed

- **`scripts/changelog.sh`** — replaced by `mcpcontract compare`. Equivalent
  one-liner: `mcpcontract compare --from prev.json --to next.json --exit-zero`.

## [1.0.0] - 2026-07-01

First stable release. Promotes `1.0.0-rc.5` with two polish items that arrived
during final review.

### Changed

- **Slimmed `docs/users/reference/schemas.md` to a gateway/orientation page.**
  The field-by-field document-structure reference (≈100 lines covering `info`,
  `transports`, `capabilities`, `tools`/`resources`/`prompts`, and
  `x-cisco-metadata`) was a parallel copy of the normative spec that would drift
  on every format release. It is replaced by a `## Full field reference` section
  that links directly to the relevant `spec/sections/` pages and to
  `spec/extensions/x-cisco-metadata/README.md`. The CLI-specific material
  (schema version table, `latest.json`, `cli-schema-compatibility.json`, best
  practices) is retained.
- **Corrected the `agents` command guides for `diff` and `breaking`.** The
  `DIFF_GUIDE` and `BREAKING_GUIDE` documented `--format <type>` (json, yaml) and
  `--pretty` flags that do not exist on those commands; both flags and the example
  invocations using them are removed. The `--workflows` Output Formats section is
  rewritten to accurately describe per-command format support (`diff`/`breaking`:
  fixed JSON; `changelog`: `release`/`compact`; others: `json`/`yaml`/`markdown`).

### Added

- **`docs/maintainers/design/compare-command.md`** — design document for the
  proposed `compare` command (v1.1 milestone): rationale, full flag table,
  exit-code contract, output-channel model, CI/CD guide plan, and implementation
  checklist. Not implemented in this release.

## [1.0.0-rc.5] - 2026-07-01

### Changed

- **Unified the `changelog` input on a single `--diff` flag.** `changelog` now
  takes the structural diff from `diff`, or the annotated diff from `breaking`
  (e.g. `diff-breaking.json`); breaking changes are highlighted when the diff has
  been annotated. Documentation standardizes the annotated-diff artifact name on
  `diff-breaking.json`.
- **Reworked the README quickstart around CI.** The Backward Compatibility
  Analysis section now shows an exit-code-gated pipeline (`breaking` exits `0`
  compatible / `1` breaking / `2` error) and references a new wrapper script.
- **Pre-release versions now publish under the npm `next` dist-tag.** The
  publish workflow selects `next` for any version containing `-` (e.g.
  `1.0.0-rc.5`) and `latest` for stable releases, so `npm install` keeps
  serving the latest stable version while release candidates are available via
  `@next`. The workflow also verifies the pushed tag matches `package.json`.

### Added

- **Embedded the MCP Description (`mcpdesc`) specification** under [`spec/`](spec/),
  making this repository the canonical source of truth for the v0.7-era format
  at the time: normative text, section-by-section spec, guides, examples,
  governance, and the format's own CHANGELOG. Beginning with v0.8, canonical
  ownership moved to
  [`mcpdesc/mcpdesc-specification`](https://github.com/mcpdesc/mcpdesc-specification).
  The full versioned schema history (0.1.0–0.7.0) now lives in
  `schemas/mcp-description/`. Licensed under Apache-2.0, consistent with the rest
  of the project.
- **`scripts/changelog.sh`** — a non-gating human shortcut that runs
  `diff` → `breaking` → `changelog` in one invocation
  (`scripts/changelog.sh <from> <to> [output]`).

### Removed

- **Removed the `changelog --breaking <file>` and `changelog --analysis <file>`
  input aliases.** Use `--diff <file>` instead. Pre-GA removal — no deprecation
  cycle.

### Fixed

- **`changelog` now always exits `0` on a successful render.** Previously it
  propagated the breaking-change exit code (`1`), which aborted `set -e` CI
  scripts at the changelog step even though the file was written. Gating is the
  job of `breaking`, whose exit code remains the CI contract.
- **Brought the bash, zsh, and fish shell completions back in sync with every
  command's current options.** Added the missing `dump --auth`/`--oauth-*`,
  `breaking --suggest-version`, and `changelog --omit-zeros`/`--sort`/
  `--show-diff-reasoning` flags; corrected `changelog --format` suggestions to
  `release`/`compact`; removed short flags (`-o`/`-f`/`-t`/`-q`) that
  `diff`/`breaking`/`changelog` do not define; dropped a stale `--pretty` from
  `dump` and `convert` from the `agents --command` list; and fixed the fish
  `dump --header` flag (was `--headers`).

## [1.0.0-rc.4] - 2026-06-30

### Changed

- **Reorganized user documentation** for clarity and to reduce redundancy:
  - Added `docs/users/reference/` — merged `schemas.md` + `dump-schema.md` into a single `schemas.md`, moved the compatibility guidelines to `compatibility.md`, and shrank the deprecated-`convert` guide to a concise `convert-legacy.md` note.
  - Consolidated tutorials — folded the changelog tutorial into `complete-workflow.md` and renamed `rules-catalog-guide.md` to `rules-catalog.md`.
  - Moved the Microsoft Learn sample dumps to `docs/users/examples/microsoft-learn/` and rewrote the quick start around a real `diff`/`breaking`/`changelog` demo using two historical snapshots.
  - Dropped the synthetic IETF example (kept the federation split example) and slimmed the README, removing duplicated command/rules detail.

### Removed

- **MCP server registry/manifest support removed.** Dropped the `manifest` command, the `server` and `manifest-info` schemas, the manifest/registry document templates, and the related `validate --schema` / `document --type` / `document --template` options. mcpcontract now focuses on dump, document, and change tracking (diff/breaking/changelog). Pre-GA removal — no deprecation cycle or migration tooling.
- **Legacy on-disk capability-dump format removed.** `mcpcontract dump` now emits only the MCP Description (mcpdesc) format. The `dump` schema (`schemas/dump/`, `dump-schema.json`) and its `validate --schema dump` option are gone, and `diff`/`document`/`split` reject legacy dump files as input. Convert older files to mcpdesc first with `mcpcontract convert`.

### Deprecated

- **`mcpcontract convert` is deprecated** and will be removed in a future release. It remains available solely to migrate older capability dumps to the mcpdesc format and now prints a deprecation warning.

## [1.0.0-rc.3] - 2026-06-29

### Changed

- Renamed npm scope from `@cisco-open` to `@cisco_open` to match the cisco_open npm organisation; all install instructions updated

## [1.0.0-rc.2] - 2026-06-25

### Changed

- **Minimum Node.js version raised to 20+** — dropped Node 18 support; updated `engines.node` in `package.json` to `>=20.0.0` and removed `18.x` from the CI test matrix
- Upgraded all dependencies to latest: Jest 30.4.2, TypeScript 6.0.3, `@types/node` 26, `commander` 15, `marked` 18, `@modelcontextprotocol/sdk` 1.29
- Added `"types": ["node"]` to `tsconfig.json` (required by TypeScript 6)
- Replaced `ts-jest` with `@swc/jest` for Jest transforms — no `ts-jest` release exists for Jest 30; `@swc/jest` provides faster, equivalent ESM transpilation

### Fixed

- Replaced `uuid` package with built-in `crypto.randomUUID` (`node:crypto`) in `differ.ts`

### Security

- Fixed all npm audit vulnerabilities (6 high, 19 moderate, 1 low) via `npm audit fix`
  — upgraded transitive deps: `@hono/node-server` 1.19.14, `hono` 4.12.27, `express-rate-limit` 8.5.2, `ip-address` 10.2.0, `fast-uri` 3.1.2, `path-to-regexp` 8.4.2, `picomatch` 2.3.2, `@babel/core` 7.29.7, `qs` 6.15.2
- Added `overrides.js-yaml: "^4.2.0"` in `package.json` to force a patched `js-yaml` version throughout the dependency tree (GHSA-h67p-54hq-rp68)

### CI

- Removed Node 18.x from the test matrix; now testing on 20.x / 22.x / 24.x
- Bumped GitHub Actions: `actions/checkout` 4 → 7, `actions/setup-node` 4 → 6

## [1.0.0-rc.1] - 2026-06-04

First open-source release of `@cisco-open/mcptoolkit-contract`.

This release consolidates pre-1.0 development into a single, stable v1.0 line. Pre-1.0 changelog history is omitted; the published artefact in this release supersedes all prior internal versions.

### Highlights

- **CLI commands**: `dump`, `split`, `manifest`, `validate`, `document`, `diff`, `breaking`, `changelog`, `rules`, `completion`, `agent`, `agents`, `wizard`, `convert`
- **Schemas** (versioned under `schemas/<type>/<version>.json`, latest mapping in `schemas/latest.json`):
  - `mcp-description` 0.7.0 (capability dump format with CORS support, pagination, and `x-cisco-metadata` extension)
  - `manifest-info` 1.0.0
  - `diff` 1.0.0, `diff-breaking` 2.0.0
  - `split-config` 1.0.0
  - `server` 2025-12-11 (MCP registry manifest)
- **Compatibility rules**: 35 default rules in `rules/breaking-changes.yaml` + 33 catalog entries under `rules/catalog/`; custom catalogs supported via `--catalog`
- **Templates**: `card-view` HTML, `default-manifest`, `reference-manifest`, `registry-ready`, `default-dump`, `reference-dump`, plus five changelog formats (release, compact, detailed, summary, stats)
- **Open-source governance**: Apache-2.0 license, `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1), `CONTRIBUTING.md` (DCO sign-off), `SECURITY.md` (coordinated disclosure via GitHub advisories and `oss-security@cisco.com`), `MAINTAINERS.md`, `SUPPORT.md`
- **CI/CD**: `.github/workflows/ci.yml` builds and runs 174 tests on Node 18 / 20 / 22; dependabot configured for weekly npm and monthly GitHub Actions updates
- **Documentation**: reorganised into `docs/users/` (tutorials, examples, schemas reference) and `docs/maintainers/` (design notes, implementation specs)

### Package

- npm: `@cisco-open/mcptoolkit-contract` (public)
- Binary: `mcpcontract`
- License: Apache-2.0
- Repository: `github.com/cisco-open/mcptoolkit-contract`

[Unreleased]: https://github.com/cisco-open/mcptoolkit-contract/compare/v2.4.0...HEAD
[2.4.0]: https://github.com/cisco-open/mcptoolkit-contract/compare/v2.4.0-rc.4...v2.4.0
[2.4.0-rc.4]: https://github.com/cisco-open/mcptoolkit-contract/compare/v2.4.0-rc.3...v2.4.0-rc.4
[2.4.0-rc.3]: https://github.com/cisco-open/mcptoolkit-contract/compare/v2.4.0-rc.2...v2.4.0-rc.3
[2.4.0-rc.2]: https://github.com/cisco-open/mcptoolkit-contract/compare/v2.4.0-rc.1...v2.4.0-rc.2
[2.4.0-rc.1]: https://github.com/cisco-open/mcptoolkit-contract/compare/v2.3.0...v2.4.0-rc.1
[2.3.0]: https://github.com/cisco-open/mcptoolkit-contract/compare/v2.2.1...v2.3.0
[2.2.1]: https://github.com/cisco-open/mcptoolkit-contract/compare/v2.2.0...v2.2.1
[2.2.0]: https://github.com/cisco-open/mcptoolkit-contract/compare/v2.1.0-rc.2...v2.2.0
[2.1.0-rc.2]: https://github.com/cisco-open/mcptoolkit-contract/compare/v2.1.0-rc.1...v2.1.0-rc.2
[2.1.0-rc.1]: https://github.com/cisco-open/mcptoolkit-contract/compare/v2.0.5...v2.1.0-rc.1
