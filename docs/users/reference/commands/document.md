# `document`

Render human-readable Markdown or HTML documentation from an MCP Description file.

```bash
mcpcontract document dump.yaml --template reference-documentation --output doc.md
mcpcontract document dump.yaml --template mcpdesc-documentation --output README.md
mcpcontract document spec.yaml --template card-view --protocol-version 2026-07-28 --output docs.html
mcpcontract document dump.yaml --quiet
```

## Templates

- `mcpdesc-documentation`: detailed Markdown
- `reference-documentation`: concise Markdown reference
- `card-view`: self-contained interactive HTML
- Custom path: any local Handlebars template

Use `mcpcontract document --list` to list built-in templates.

## Output and Streams

- `--output <path>` writes the rendered artifact
- Without `--output`, the artifact is written to stdout
- Progress and success diagnostics are written to stderr
- `--quiet` suppresses progress diagnostics
- `--markdown-engine marked|markdown-it|snarkdown` selects the HTML Markdown engine
- `--protocol-version <version>` selects one effective view for multi-version input
- `--selector <selector>` pins MCP Description rules

## Related

- [Template guide](../../../../templates/README.md)
- [HTML example](../../examples/html/README.md)
- `mcpcontract agents --command document`
