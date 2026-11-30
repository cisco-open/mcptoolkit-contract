# Comparison Package Adoption

**Decision recorded 2026-11-30:** Pilot `@mcpdesc/compare` in the Observatoire
after publication. Keep the existing `mcpcontract` comparison engine for 2.4.0
and until CLI parity is demonstrated. Publishing the library does not trigger a
CLI migration.

## Observatoire

Pin the exact published package version for the live Compare tab. Run it in a
Web Worker and present the result as a directional comparison of supported
fields in two published descriptions, not a full-document diff, a runtime
compatibility guarantee, or a replacement for reviewed lifecycle results.
Keep structural changes separate from rule outcomes; `no-rule` is not a pass.
Record the engine version, rule catalog identity, and selected protocol views
with any retained result.

At decision time, `0.1.0` was not published. Its focused Node tests passed and
the Chromium worker matched Node under strict CSP with networking blocked.
The archived Canva pair and four grouping comparisons matched CLI `2.4.0-rc.1`
for the tested changes, counts, and classifications after excluding UUIDs.
That evidence supports the pilot, not full CLI parity.

## CLI Migration Gate

The long-term goal is one shared comparison engine, with a CLI adapter for
existing behavior. Do not replace the current engine until the adapter and
regression tests cover:

- Built-in, strict, and custom `--rules` catalogs, including fallback verdicts
  when no rule matches.
- Recorded CORS and session differences, which the browser API intentionally
  does not compare.
- The `diff`, `breaking`, and `compare` command contracts: JSON artifact shapes,
  changelog rendering, diagnostics, and exit codes, including `--exit-zero`.

Run the current and proposed engines against the same fixtures, including inputs
with custom rules and runtime observations. Ignore generated IDs only when
checking semantic parity, and review any intentional output change separately
before switching the default engine.