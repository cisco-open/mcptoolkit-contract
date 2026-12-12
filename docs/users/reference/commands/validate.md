# `validate`

Validate MCP Description documents and CLI-owned diff, breaking-analysis, or split-config artifacts.

```bash
mcpcontract validate dump.yaml
mcpcontract validate dump.json --selector 0.9.0 --format json
mcpcontract validate --show-compatibility
```

## Options

- `--schema mcpdesc|diff|diff-breaking|dump-split`
- `--selector <selector>` pins MCP Description validation rules
- `--strict` treats warnings as errors
- `--format text|json`; JSON input can produce JSON reports, while YAML input falls back to text
- `--output <path>` writes the validation report
- `--show-compatibility` describes installed format support and release history

## Exit Codes

`0` means valid, `1` means schema violations, and `2` means a tool or input error.

## Related

- [Schemas](../schemas.md)
- [Versions and selectors](../../../versions-and-selectors.md)
- `mcpcontract agents --command validate`
