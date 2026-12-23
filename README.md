# MCP Toolkit: Server Contract

The `mcpcontract` CLI exports the observed surface of live MCP servers as MCP Description documents, and lets you create changelogs, detect breaking changes, and generate documentation.

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Status: pre-release](https://img.shields.io/badge/status-2.4.0--rc.4-orange.svg)](CHANGELOG.md)
[![Node.js: >=22.x](https://img.shields.io/badge/Node.js-%3E%3D22.x-brightgreen.svg)](https://nodejs.org/)
[![mcpdesc](https://img.shields.io/badge/mcpdesc-0.9.1-blue.svg)](https://mcpdesc.org)

- **Getting Started:** follow the [Quick Start](#-quick-start)
- **Command Reference:** browse [all commands](docs/users/reference/commands/README.md)
- **AI Assistants:** run `mcpcontract agents` or `mcpcontract agents --command <name>`
- **MCP Description:** read [mcpdesc.org](https://mcpdesc.org/format/)

This CLI generates **MCP Description 0.9.1** dumps. Input rules follow explicit selectors, authored schema
identities, then maintained defaults. See [Versions and Selectors](docs/versions-and-selectors.md).

## MCP Description compatibility

Dumps use MCP Description `0.9.1`, currently a release candidate. `migrate`
upgrades one format per run: `0.8.0` to `0.9.0`, or `0.9.0` to `0.9.1`.
The other document commands accept `0.8.0`, `0.9.0`, and `0.9.1` input.
Format versions, server versions, MCP protocol revisions, CLI versions, and selectors
are separate concepts.

| Channel | Package | MCP Description support |
| --- | --- | --- |
| Stable | `latest`, currently `2.2.1` | 0.9.0 dumps; 0.9.0 and 0.8.0 input |
| Preview | `next`, this checkout | 0.9.1 dumps; 0.9.1, 0.9.0, and 0.8.0 input |
| Historical bridge | `2.0.5` | 0.7.0 to 0.8.0 guidance and conversion workflow |
| Historical format | `1.2.4` | 0.7.0 processing |

Run `mcpcontract validate --show-compatibility` for the installed release.
See [Versions and Selectors](docs/versions-and-selectors.md) for the stable
selection rules and [MCP schemas](docs/users/reference/schemas.md) for artifact formats.

## 🚀 Quick Start

```bash
# Install the current stable CLI (0.9.0 support; see the compatibility table)
npm install -g @cisco_open/mcptoolkit-contract

# Verify installation
mcpcontract --version

# Export the observed server surface as an MCP Description
mcpcontract dump --transport streamable-http --url "https://learn.microsoft.com/api/mcp" --format yaml --output "dump.yaml"

# Generate documentation in markdown format
mcpcontract document dump.yaml --template reference-documentation --output doc.md

# Ask an AI coding assistant to find focused CLI guidance
mcpcontract agents --command document
```

**Next:** the [101 Tutorial](docs/101-tutorial.md) — a five-minute guided walkthrough that then leads into the [complete workflow](docs/users/tutorials/complete-workflow.md) tutorial for the full pipeline.


## Review changes

Compare two MCP Description releases in one step:

```bash
mcpcontract compare --from v1.json --to v2.json --suggest-version --output CHANGELOG.md
```

`compare` runs `diff → breaking → changelog`. The changelog goes to stdout or
`--output`, the human-readable verdict goes to stderr, and exit `1` means breaking
changes were detected. Use `--exit-zero` for an always-successful report workflow.
For per-step artifacts and strict CI gating, use the
[CI/CD guide](docs/users/cicd/README.md).

See [compatibility philosophy](docs/users/reference/compatibility.md) and
[exit codes](docs/users/reference/exit-codes.md) for automation contracts.

## MCP Description

[MCP Description](https://mcpdesc.org/format/) is the portable contract format
used by `mcpcontract`. It declares server metadata, protocol views, tools,
resources, prompts, transports, and security. The specification is maintained
independently in the
[`mcpdesc/mcpdesc-specification`](https://github.com/mcpdesc/mcpdesc-specification)
repository.

Companion tools consume the same format. Their availability and scope depend on
the ecosystem repositories; `mcpcontract` does not bundle or reproduce them.

## Command lifecycle

- **Inspect and capture:** [`dump`](docs/users/reference/commands/dump.md), [`discover`](docs/users/reference/commands/discover.md)
- **Validate and maintain:** [`validate`](docs/users/reference/commands/validate.md), [`project`](docs/users/reference/commands/project.md), [`normalize`](docs/users/reference/commands/normalize.md), [`migrate`](docs/users/reference/commands/migrate.md), [`split`](docs/users/reference/commands/split.md)
- **Document:** [`document`](docs/users/reference/commands/document.md)
- **Review changes:** [`compare`](docs/users/reference/commands/compare.md), [`diff`](docs/users/reference/commands/diff.md), [`breaking`](docs/users/reference/commands/breaking.md), [`changelog`](docs/users/reference/commands/changelog.md), [`rules`](docs/users/reference/commands/rules.md)
- **Integrate:** [`agents`](docs/users/reference/commands/agents.md), [`completion`](docs/users/reference/commands/completion.md)
- **Legacy guidance:** [`convert`](docs/users/reference/commands/convert.md)

See the [command reference](docs/users/reference/commands/README.md) for purposes,
examples, output behavior, and automation details.

## Discovery and reports

Use [`discover`](docs/users/reference/commands/discover.md) for a credential-free
public connection pass. Use [`dump --report`](docs/users/reference/commands/dump.md)
to record diagnostics from an authenticated collection attempt.

## Maintain and document

- [`document`](docs/users/reference/commands/document.md) renders Markdown or HTML.
- [`project`](docs/users/reference/commands/project.md) exports effective or native protocol views.
- [`normalize`](docs/users/reference/commands/normalize.md) changes serialization without changing values.
- [`migrate`](docs/users/reference/commands/migrate.md) upgrades a document to the next format version.
- [`convert`](docs/users/reference/commands/convert.md) provides historical conversion guidance only.

## Rules and automation

- [`rules`](docs/users/reference/commands/rules.md) browses default and custom catalogs.
- [Exit codes](docs/users/reference/exit-codes.md) defines script and CI behavior.
- [CI/CD](docs/users/cicd/README.md) covers one-step and staged pipelines.

## Split and validate

- [`split`](docs/users/reference/commands/split.md) divides a large description by configured tool patterns.
- [`merge`](docs/users/reference/commands/merge.md) is planned and not implemented.
- [`validate`](docs/users/reference/commands/validate.md) checks MCP Description and CLI-owned artifacts.

## Project and community

- [101 tutorial](docs/101-tutorial.md)
- [Complete workflow](docs/users/tutorials/complete-workflow.md)
- [Example artifacts](docs/users/examples/README.md)
- [Contributing](CONTRIBUTING.md)
- [Maintainer guide](AGENTS.md)
- [Maintainer documentation](docs/maintainers/README.md)
- [Support](SUPPORT.md)
- [Security](SECURITY.md)

## License

This software is licensed under the Apache License 2.0. See [LICENSE](LICENSE) for details.
