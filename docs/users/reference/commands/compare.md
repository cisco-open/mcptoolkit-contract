# `compare`

Run the one-step `diff → breaking → changelog` pipeline and review or gate the result.

```bash
mcpcontract compare --from baseline.json --to candidate.json --suggest-version --output CHANGELOG.md
```

## Output

- Changelog to stdout by default
- `--output <path>` writes the changelog
- `--format release|compact`
- `--emit-diff <path>` also writes structural diff JSON
- `--emit-breaking <path>` also writes annotated breaking-analysis JSON
- `--suggest-version` adds a semantic-version recommendation
- `--rules <path>` supplies custom compatibility rules
- `--protocol-version <version>` selects a view for multi-version input
- `--quiet` suppresses the stderr report

## Exit Codes

- `0`: compatible, or `--exit-zero` suppressed the breaking gate
- `1`: breaking changes detected
- `2`: operation error

Missing required options or unknown options are parser errors. Until a future parser contract change maps them to `2`, scripts must not infer a breaking result solely from exit `1`.

## Related

- [CI/CD guide](../../cicd/README.md)
- [Exit codes](../exit-codes.md)
- [`diff`](diff.md), [`breaking`](breaking.md), [`changelog`](changelog.md)
