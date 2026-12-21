# `rules`

Browse the default compatibility-rule catalog or a custom team catalog.

```bash
mcpcontract rules list
mcpcontract rules show tool-removed
mcpcontract rules examples parameter-enum-values-changed
mcpcontract rules validate --catalog rules/my-team-catalog
mcpcontract rules export --format markdown --output RULES.md
```

Use `--catalog <directory>` with catalog subcommands to compare team severities against defaults.

## Related

- [Rules catalog tutorial](../../tutorials/rules-catalog.md)
- [Compatibility philosophy](../compatibility.md)
- [`breaking`](breaking.md)
