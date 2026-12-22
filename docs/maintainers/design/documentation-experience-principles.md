# CLI Documentation Experience Principles

This document defines how mcpcontract documentation should be designed for
humans and coding agents. It complements, rather than replaces, the
[CLI documentation audit](mcpcontract-cli-documentation-audit.md), which records
the audit evidence and initial recommendations.

## Objective

Documentation must serve two audiences with different success criteria:

| Audience | Primary success criterion |
| --- | --- |
| Human | Understand which workflow to use, invoke it correctly, and recover from failure. |
| Coding agent | Resolve the command form and relevant options for the installed release, then generate a valid, safe command sequence. |

Do not design one surface and automatically assume it satisfies the other.

## Human Documentation

Human-facing documentation should be task-oriented and explanatory.

It should answer:

- What does this command do?
- When should it be used?
- Which connection or input mode applies?
- What is the smallest successful example?
- What files, streams, and exit codes does it produce?
- What are the important interactions or security implications?
- How should common failures be diagnosed and corrected?
- What command follows after success or failure?

Human documentation should use the web command page for learning and
`mcpcontract <command> --help` for quick local syntax checks.

## Agent Documentation

Agent-facing documentation should be decision-oriented and compact.

It should help an agent:

- Choose between connection or input modes.
- Determine required, alternative, and mutually exclusive options.
- Use the defaults and valid values from the installed CLI.
- Avoid interactive or unsafe operations in automation unless requested.
- Understand stdout, stderr, files, and exit codes.
- Use tested command sequences rather than unsupported pipes or positional syntax.
- Identify the correct next command.
- Move to a detailed guide when a rare subcase is encountered.

Agent documentation should use `mcpcontract agents --command <name>` for
focused guidance and `<command> --help` for the exact installed syntax.

## Shared Technical Metadata

Humans and agents may share technical metadata. This metadata should derive
mechanically from Commander or other runtime definitions where possible.

Shared metadata includes:

- Command name and synopsis.
- Option names and aliases.
- Argument types and repeatability.
- Defaults and valid values.
- Required, alternate, and mutually exclusive forms.
- Interaction and automation requirements.
- Output streams and produced files.
- Exit codes.
- Sensitive or security-relevant behavior.
- Related commands.

Mechanical metadata must not contain invented behavior or format support.
Task prose, examples, troubleshooting, and security recommendations remain
authored documentation that can be reviewed and tested.

## Separate Presentations

A shared model should support different presentations:

- **Terminal help:** concise syntax, quick start, common options, defaults,
  and valid values.
- **Human web guide:** explanatory sections, common workflows, examples,
  diagnostics, recovery, and related commands.
- **Focused agent guide:** mode decisions, tested sequences, automation
  constraints, and concise troubleshooting.

Markdown is the default rendering for agent and human narrative guidance until
a concrete consumer requires machine-readable JSON.

Do not maintain separate, independently authored option tables for the terminal,
agent guide, and web guide.

## Progressive Disclosure

Complex commands must not include every subcase in the default agent context.

The default agent guide should contain:

- The common connection or input modes.
- One minimal example per common mode.
- One representative diagnostic sequence.
- The normal success, failure, and next-step behavior.
- Short triggers for more complex subcases.

Rare or domain-heavy subcases should be delegated to a detailed human or agent
reference, for example:

- OAuth callback variants.
- Confidential-client credentials.
- Protocol-era probes.
- Sensitive capture and wire-report behavior.
- Migration patches and fixes.

The detailed guide should be named or linked in the focused agent output. It
should not require the agent to retain every variant in the default context.

## Generated and Authored Content

Documentation may combine generated and authored content:

- **Generated:** option inventory, aliases, defaults, command inventory,
  and syntax.
- **Authored:** purpose, mode choice, examples, workflows, troubleshooting,
  security guidance, and adjacent command recommendations.

Authored terminology should use the established repository concepts, especially
MCP Description, MCP protocol revision, CLI release, selector, and diff artifact.
For mcpdesc terminology, use **Server Surface**, **Described Server Surface**,
**Observation**, and **Primitive** as defined by the canonical specification.
Tools, Resources, Resource Templates, and Prompts are primitives; reserve
**Capability** for protocol features or behaviors represented by the Capabilities
Object. Describe `dump` as exporting the *observed server surface*, not as
extracting all capabilities, and do not imply an observation is complete across
all runtime contexts.

Generated documentation must be reproducible. Generated files should not be
manually edited as a source of truth. The generator and source metadata belong
in version control and are covered by CI parity tests.

## Versioned Documentation

Documentation is release-specific. Stable and preview references must be built
from the corresponding package or Git tag. A moving `main` checkout must not
silently change stable documentation.

Identify and select releases at the documentation-set or publication level,
not by embedding the CLI package version in individual command pages. The
command reference index directs readers to the matching release tag.

The documentation experience should explicitly distinguish:

- CLI package version.
- MCP Description format version.
- MCP protocol revision.
- Selector revision.
- Server and dump `info.version` values.

## Validation

Documentation changes must validate:

- Every public command has a stable reference URL.
- Runtime help, web reference, agent guide, and completion candidates cover the
  same command inventory.
- Every documented option exists in the command implementation.
- Every canonical example is executable against local fixtures.
- Example output and streams match the installed command behavior.
- Exit codes distinguish successful operations, semantic results, and errors.
- Local links and Markdown fragments resolve.
- Stable and preview pages do not expose unsupported options.

## Future Versioned Web UI

A versioned documentation web UI may be considered after the dump and command
experiments prove the model. A first implementation should prioritize stable
and preview navigation, command search, cross-linking, and generated syntax.

GitHub Pages, MkDocs, a repository documentation application, or a dedicated
site remain options. The repository should make this decision after identifying
actual hosting, versioning, navigation, search, and maintenance requirements.

Do not introduce a web framework or hosting workflow solely to reproduce
Markdown that already works in GitHub and the CLI.

## Arbitration Record

Material documentation choices must be recorded with:

- Problem.
- Options considered.
- Selected approach.
- Human impact.
- Agent impact.
- Shared technical components.
- Reconsideration trigger.

### ADR 1: Agent and web guides for `dump`

- **Problem:** `dump` is complex across configuration, HTTP/SSE, stdio,
  authentication, protocol negotiation, and diagnostics.
- **Options:** duplicate every subcase in all surfaces, or use progressive
  disclosure with a detailed guide.
- **Selected:** keep common modes and one diagnostic sequence in the focused
  agent guide; delegate rare callback, credential, protocol, and capture variants
  to a detailed web/troubleshooting reference.
- **Human impact:** humans get complete workflows and recovery guidance on the
  web page.
- **Agent impact:** agents receive less default context and a clear route to
  the detailed guide.
- **Shared components:** typed dump metadata, Commander-derived option facts,
  tested examples, and separate Markdown renderers.
- **Reconsider when:** agents cannot resolve a common dump subcase from the
  focused guide or the detailed guide cannot be found reliably.

### ADR 2: JSON agent output

- **Problem:** whether `mcpcontract agents` should emit machine-readable JSON.
- **Options:** add JSON now or defer it until a concrete consumer exists.
- **Selected:** defer JSON. Markdown is the current human and agent default;
  structured data remains in the internal TypeScript reference model.
- **Human impact:** no required change to readable documentation.
- **Agent impact:** agents continue consuming focused Markdown; terminal help
  remains the syntax fallback.
- **Shared components:** in-memory typed metadata and Markdown generators.
- **Reconsider when:** a concrete IDE, generator, host, extension, or automation
  client requires a versioned machine-readable command contract.

### ADR 3: Online detailed OAuth guide before a CLI detail command

- **Problem:** rare OAuth callback, registration, scope, and secret cases need
  more explanation than belongs in the default `agents --command dump` context.
- **Options:** add a dedicated CLI topic/command now, repeat the details in the
  agent output, or publish one detailed online guide linked by both human and
  agent documentation.
- **Selected:** publish the detailed online guide first and link it from the
  generated dump reference and focused agent guide. Keep common OAuth mode
  selection in the agent guide. Do not add a new CLI command for detail retrieval
  in this phase.
- **Human impact:** one complete guide is available through the command
  reference for callback setup, client registration, secret handling, scopes,
  and troubleshooting.
- **Agent impact:** common invocations stay concise; agents can follow the
  online link for rare subcases and use `mcpcontract dump --help` for syntax in
  the installed CLI.
- **Shared components:** one guide descriptor supplies the generated web link
  and the focused agent link; option syntax remains sourced from Commander.
- **Reconsider when:** agents cannot reliably access the online guide, the guide
  does not match the installed CLI version, or a concrete workflow requires
  expanded detail directly from the CLI.

### ADR 4: Documentation release selection

- **Problem:** package versions in individual command pages cause churn and can
  be mistaken for command-specific versions.
- **Options:** label each page or identify releases at the documentation-set
  and publishing level.
- **Selected:** keep command pages version-independent and direct readers to
  matching release tags from the reference index.
- **Human impact:** readers choose the documentation for their installed CLI
  without repeated version labels on command pages.
- **Agent impact:** agents use the selected release and installed CLI help for
  version-specific syntax.
- **Shared components:** generated command metadata and tag-specific releases.
- **Reconsider when:** a documentation site or standalone page requires
  independently visible release context.
