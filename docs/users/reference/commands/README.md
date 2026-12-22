# Command Reference

The command pages describe purpose, examples, output behavior, and automation concerns. `mcpcontract <command> --help` remains the authoritative syntax for the installed release, and `mcpcontract agents --command <name>` provides a focused guide for coding assistants.

These pages describe the Git revision being viewed. For a released CLI, select its corresponding [release tag](https://github.com/cisco-open/mcptoolkit-contract/tags); use `mcpcontract --version` to check the installed version. The `main` branch can describe unreleased or preview behavior.

## Inspect and capture

- [`dump`](dump.md) - export the observed surface of a live MCP server as an MCP Description
- [Dump authentication and OAuth](dump-authentication.md) - detailed HTTP/SSE authentication, callback, client-registration, and troubleshooting guide
- [`discover`](discover.md) - inspect public endpoint and authorization metadata

## Validate and maintain

- [`validate`](validate.md) - validate MCP descriptions and CLI-owned schemas
- [`project`](project.md) - export an effective or native protocol view
- [`normalize`](normalize.md) - normalize MCP Description serialization
- [`migrate`](migrate.md) - upgrade supported MCP Description documents
- [`split`](split.md) - divide a large description into focused subsets
- [`merge`](merge.md) - merge MCP contracts (planned; not implemented)

## Document

- [`document`](document.md) - render MCP Description documentation in Markdown or HTML

## Review changes

- [`compare`](compare.md) - run the one-step diff, breaking, and changelog pipeline
- [`diff`](diff.md) - generate a structural diff
- [`breaking`](breaking.md) - apply compatibility rules
- [`changelog`](changelog.md) - render release notes from diff artifacts
- [`rules`](rules.md) - browse and customize compatibility rules

## Integrate

- [`agents`](agents.md) - get AI-assistant-oriented CLI guidance
- [`completion`](completion.md) - generate shell completion scripts

## Legacy guidance

- [`convert`](convert.md) - show historical conversion guidance; it does not convert files

## Cross-cutting topics

- [Versions and selectors](../../../versions-and-selectors.md)
- [Exit codes](../exit-codes.md)
- [Schemas](../schemas.md)
- [Compatibility philosophy](../compatibility.md)
- [CI/CD](../../cicd/README.md)
