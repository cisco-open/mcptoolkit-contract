// Copyright 2026 Cisco Systems, Inc. and its affiliates
//
// SPDX-License-Identifier: Apache-2.0

/**
 * Agents Command - AI coding assistant reference guide
 * 
 * Provides markdown-formatted documentation optimized for AI coding assistants
 * like GitHub Copilot, Claude, ChatGPT, etc.
 */

import { readFileSync } from 'node:fs';
import { Command } from 'commander';
import { dumpCommand } from './dump.js';
import { buildDumpReference } from '../lib/dump-reference.js';

const AGENT_PACKAGE_VERSION = (JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf-8')) as { version: string }).version;
const DUMP_REFERENCE = buildDumpReference(dumpCommand(), AGENT_PACKAGE_VERSION);

// ============================================================================
// OVERVIEW - Main agent guide with all workflows
// ============================================================================

const OVERVIEW = `# mcpcontract - AI Coding Assistants Reference

CLI toolkit for MCP (Model Context Protocol) server contract management.

## Purpose
Helps developers document MCP servers, track version changes, and analyze breaking changes.

## When to Use This Command
- AI coding assistant (Copilot, Claude, ChatGPT, etc.) needs help with mcpcontract CLI
- User asks how to use specific commands
- Need to understand workflows for MCP server documentation

## Basic Usage

### Get Command-Specific Help
\`\`\`bash
# Get help for a specific command (~500-1000 tokens each)
mcpcontract agents --command dump
mcpcontract agents --command changelog
mcpcontract agents --command breaking
\`\`\`

### Get All Workflows
\`\`\`bash
# Show all end-to-end workflows
mcpcontract agents --workflows
\`\`\`

### Get Complete Reference
\`\`\`bash
# Get all commands in one document
mcpcontract agents --all
\`\`\`

## Common Patterns

### Pattern 1: User Asks "How Do I...?"
\`\`\`bash
# User: "How do I create a changelog?"
# AI runs:
mcpcontract agents --command changelog

# Gets: ~639 tokens of focused help with examples
# User: "Show me the full version upgrade process"
mcpcontract agents --workflows

# Gets: All workflows with step-by-step examples
# AI walks user through Version Upgrade Check workflow
\`\`\`

### Pattern 2: User Needs Parameter Details
\`\`\`bash
# User: "What parameters does breaking take?"
# AI runs:
mcpcontract agents --command breaking

# Gets: Command-specific help with all parameters
# AI explains: --diff, --rules, --suggest-version, etc.
\`\`\`

## Key Parameters

- \`--command <name>\` - Get help for specific command
  - Available: dump, discover, split, convert, project, normalize, migrate, validate, diff, breaking, changelog, compare, document, rules, completion
- \`--workflows\` - Show all end-to-end workflows
- \`--all\` - Output complete reference in single document

## Available Commands

**dump** - Extract capabilities from a live MCP server
→ Use when: You have a running MCP server and need to document its capabilities
→ Diagnostics: --report, --report-capture, --protocol-wire-report; see agents --command dump

**discover** - Inspect public MCP endpoint and authorization information
→ Use when: You need a readable report or evidence before secrets or an account are available

**split** - Split large MCP descriptions into focused subsets
→ Use when: You have a large federation MCP description and need to organize it by category

**convert** - Show historical conversion guidance (no conversion)
→ Use when: Finding CLI 2.0.5 to convert legacy input to 0.8.0

**project** - Export an effective protocol view or native MCP declaration
→ Use when: You need a version-specific MCP Description document or MCP-native declaration

**normalize** - Normalize MCP Description member order and serialization
→ Use when: You want document-oriented JSON/YAML output without changing values

**migrate** - Upgrade mcpdesc to the maintained destination
→ Use when: Explicitly upgrading 0.8.0 to stable 0.9.0

**validate** - Validate MCP descriptions, diffs, and split configs or show CLI compatibility
→ Use when: You want to verify schema compliance before publication

**diff** - Compare two versions and generate structural diff
→ Use when: Tracking changes between server versions (CI pipeline / need intermediate artifacts)

**breaking** - Analyze diff for backward compatibility issues
→ Use when: Determining if changes require major version bump (staged CI gate)

**changelog** - Generate human-readable release notes from analysis
→ Use when: Creating version changelogs for users (staged pipeline, after breaking)

**compare** - Human-readable comparison report in one step (diff + breaking + changelog)
→ Use when: Local review, PR summaries, or simple single-step CI gate

**document** - Render documentation from MCP descriptions
→ Use when: Generating human-readable API documentation

**rules** - Browse and explore backward compatibility rules catalog
→ Use when: Understanding what changes are considered breaking

**completion** - Generate shell completion scripts (bash, zsh, fish)
→ Use when: Setting up autocompletion for the CLI

## What You Get

- **Markdown format** - Optimized for LLM consumption
- **Token-efficient** - Modular help saves 85-90% tokens vs full docs
- **Example-rich** - Real command sequences you can use directly
- **Context-aware** - Includes when/why/how for each command

## Next Steps

1. **For specific commands**: Use \`mcpcontract agents --command <name>\`
2. **For workflows**: Use \`mcpcontract agents --workflows\`
3. **For complete reference**: Use \`mcpcontract agents --all\`
4. **For shell completion**: Run \`mcpcontract completion bash|zsh|fish\`

## Tips for AI Agents

1. **Start narrow**: Get command-specific help first, not \`--all\`
2. **Use workflows**: Common scenarios are already documented
3. **Pipe context**: Include command output in follow-up questions
4. **Validate after**: Always suggest validation steps to users
5. **Check errors**: Use \`mcpcontract validate\` to catch issues early
`;

// ============================================================================
// WORKFLOWS - Common end-to-end workflows
// ============================================================================

const WORKFLOWS = `# Common Workflows

## Workflow 1: Version Upgrade Check (staged — CI/CD)

**Goal**: Determine if changes between versions are breaking, with per-step artifacts.

\`\`\`bash
# 1. Create dumps for both versions
mcpcontract dump --config old-mcp.json --output old-dump.json
mcpcontract dump --config new-mcp.json --output new-dump.json

# 2. Structural diff
mcpcontract diff --from old-dump.json --to new-dump.json --output diff.json

# 3. Breaking-change gate (exit 0/1/2)
mcpcontract breaking --diff diff.json --suggest-version --output diff-breaking.json

# 4. Generate release notes
mcpcontract changelog --diff diff-breaking.json --format release --output CHANGELOG.md
\`\`\`

## Workflow 2: One-step comparison (human / simple CI)

**Goal**: Changelog + report in a single command.

\`\`\`bash
# Gates on breaking (exit 1 if breaking); changelog → stdout, report → stderr
mcpcontract compare --from old-dump.json --to new-dump.json

# Write changelog to file; still gates
mcpcontract compare --from old-dump.json --to new-dump.json --output CHANGELOG.md

# Interactive / non-gating
mcpcontract compare --from old-dump.json --to new-dump.json --exit-zero
\`\`\`

## Workflow 3: Quick Validation Pipeline

\`\`\`bash
# Dump → Validate in one pipeline
mcpcontract dump --config mcp.json --output dump.json
mcpcontract validate dump.json --schema mcpdesc

# Then generate documentation
mcpcontract document dump.json --output docs/API.md
\`\`\`

### Check Single Change for Breaking Issues
\`\`\`bash
# Write the structural diff, then analyze it
mcpcontract diff --from old-dump.json --to new-dump.json --output diff.json
mcpcontract breaking --diff diff.json --suggest-version --output diff-breaking.json
\`\`\`

## Decision Tree

**I need to...**
- Document a new MCP server → Start with \`dump\`
- Split a large MCP description into categories → Use \`split\`
- Check if my files are valid → Use \`validate\`
- See what changed between versions → Use \`diff\`
- Know if changes are breaking → Use \`breaking\` (after \`diff\`)
- Create release notes → Use \`changelog\` (after \`breaking\`)
- Human-readable comparison report in one step → Use \`compare\`
- Generate API documentation → Use \`document\`
- Understand compatibility rules → Use \`rules\`
- Set up shell autocompletion → Use \`completion\`

**compare vs diff/breaking/changelog:**
- \`compare\` — one command, changelog on stdout, report on stderr, same exit-code contract as \`breaking\`
- staged pipeline — per-step JSON artifacts, precise gating on \`breaking\`'s exit code, separate report/publish steps

## File Types Reference

- **dump.json** - Server capabilities extracted from live server
- **diff.json** - Structural differences between versions
- **diff-breaking.json** - Annotated diff with breaking-change severity ratings

## Output Formats

Commands vary in supported formats:
- \`dump\`: \`--format json|yaml|markdown\`
- \`validate\`: \`--format text|json\`; YAML input is supported, but validation reports fall back to text
- \`document\`: \`--template mcpdesc-documentation|reference-documentation|card-view\` or a custom Handlebars path
- \`changelog\`, \`compare\`: \`--format release|compact\` (Markdown templates)
- \`diff\`, \`breaking\`: fixed JSON output (no \`--format\` flag)

## Next Steps

For command-specific help: \`mcpcontract agents --command <name>\`
For installed syntax: \`mcpcontract <command> --help\`
For all workflows: \`mcpcontract agents --workflows\`
`;

// ============================================================================
// COMMAND-SPECIFIC GUIDES
// ============================================================================

const DUMP_GUIDE = `# dump - Extract MCP Server Capabilities

## Purpose
Connects to a live MCP server and extracts all capabilities (tools, resources, prompts, resourceTemplates) along with server metadata.

## When to Use
- You have a running MCP server
- Need to document what the server offers
- Tracking changes over time
- Starting the documentation workflow

## Basic Usage
\`\`\`bash
mcpcontract dump --config mcp.json --output dump.json
\`\`\`

## Common Patterns

### Interactive Setup
\`\`\`bash
# Running without connection options also starts the wizard
mcpcontract dump --wizard
\`\`\`

### From MCP Config File (Recommended)
\`\`\`bash
# Using standard MCP configuration file
mcpcontract dump --config mcp.json --output dump.json
\`\`\`

### Direct Server Connection (stdio)
\`\`\`bash
mcpcontract dump \\
  --server-name "my-server" \\
  --transport stdio \\
  --command "node" \\
  --args "server.js" \\
  --output dump.json
\`\`\`

### HTTP Transport with Bearer Token (Most Common)
\`\`\`bash
export TOKEN="your-secret-token-here"
mcpcontract dump \\
  --transport streamable-http \\
  --url https://api.example.com/mcp \\
  -H "Authorization: Bearer $TOKEN" \\
  --output dump.json
\`\`\`

### HTTP Transport with OAuth Discovery
\`\`\`bash
mcpcontract dump \\
  --transport streamable-http \\
  --url https://api.example.com/mcp \\
  --auth auto \\
  --output dump.json
\`\`\`

### Output to YAML (Human-Readable)
\`\`\`bash
mcpcontract dump --config mcp.json --format yaml --output dump.yaml
\`\`\`

### Pipe to Next Command
\`\`\`bash
# Dump and immediately validate
mcpcontract dump --config mcp.json --output dump.json
mcpcontract validate dump.json --schema mcpdesc
\`\`\`

### Quiet Mode (No Progress Messages)
\`\`\`bash
mcpcontract dump --config mcp.json --quiet --output dump.json
\`\`\`

### Select a Protocol Era
\`\`\`bash
# Probe modern discovery and fall back to legacy initialize (default)
mcpcontract dump --config mcp.json --protocol auto --output dump.json

# Require a specific era
mcpcontract dump --config mcp.json --protocol legacy --output legacy.json
mcpcontract dump --config mcp.json --protocol 2026-07-28 --output modern.json
\`\`\`

### Diagnose a Dump Failure
\`\`\`bash
mcpcontract dump --transport streamable-http --url https://api.example.com/mcp \\
  --output dump.json --report report.json --report-capture \\
  --protocol-wire-report protocol.json
\`\`\`

- --report writes JSON, YAML or Markdown, even on failure. Check findings, runtime and summary.captureComplete: false means collection did not finish, so zero counts do not imply an empty server. Counts and runtime survive validation failure.
- --report-capture requires --report. Compare SDK-parsed capture.prompts, tools, resources and resourceTemplates to finding paths: /prompts/0/arguments points to the first prompt. No capture is available if collection failed.
- --protocol-wire-report writes a separate JSON log. Correlate timestamped sent and received messages by request ID, including negotiation. It is not a byte trace: HTTP headers, HTTP/SSE framing, OAuth exchanges and parser-rejected messages are excluded. Use a distinct path from --report and --output.
- Invocation values are redacted; URL credentials, queries and fragments are removed. Findings and captured data may contain secrets. Files are owner-only; review all artifacts before sharing.


## Parameters

### Connection
- \`--wizard\` - Launch guided setup; also starts when no connection options are supplied
- \`--config <file>\` - MCP server configuration file (recommended)
- \`--mcp-server <name>\` - Select one server when a config defines multiple servers
- \`--server-name <name>\` - Override the name inferred from the URL or command
- \`--transport <type>\` - \`streamable-http\` (or \`http\`), \`sse\`, or \`stdio\`
- \`--url <url>\` - Server endpoint for streamable-http or SSE
- \`--header <header>\` - HTTP header, repeatable, in \`Key: Value\` format
- \`--command <cmd>\` - Server command for stdio
- \`--args <args...>\` - Server arguments for stdio
- \`--env <vars>\` - Stdio environment variables in \`KEY=VALUE,KEY2=VALUE2\` format

Choose either \`--config\` (with \`--mcp-server\` when needed) or direct transport options. A direct network connection requires \`--transport\` and \`--url\`; stdio requires \`--transport stdio\` and \`--command\`.

### Output and Diagnostics
- \`--output <file>\` - Output file (default: stdout)
- \`--format <type>\` - json, yaml, or markdown (default: json)
- \`--to-version <version>\` - mcpdesc: 0.9.0 (default), 0.8.0
- \`--selector <id>\` - Pin output rules
- \`--compact\` - Emit single-line JSON
- \`--info <file>\` - Add contact, license, security, and other metadata from JSON/YAML
- \`--report <file>\` - Write a dump diagnostics report; .json, .yaml/.yml, and .md/.markdown are supported; written even when the dump fails
- \`--report-capture\` - Include sensitive SDK-parsed declarations before conversion; requires --report
- \`--protocol-wire-report <file>\` - Write sensitive SDK transport JSON-RPC messages as JSON; excludes HTTP headers, raw framing, and malformed messages
- \`--quiet\` - Suppress progress messages on stderr
- \`--verbose\` - Show detailed connection diagnostics
- \`--protocol <mode>\` - legacy, auto, or 2026-07-28 (default: auto)
- \`--skip-cors-check\` - Skip CORS detection for network transports
- \`--cors-origin <origin>\` - Origin used for CORS preflight (default: \`http://localhost:3000\`)
- \`--page-size <number>\` - Send a page-size hint to exercise pagination; servers may ignore it
- \`--ping\` - Probe ping support and latency only for legacy MCP protocol eras; never sent to modern protocols

### OAuth
- \`--auth none\` - Do not attempt authentication (default)
- \`--auth auto\` - Probe OAuth metadata and fall back to unauthenticated access when unavailable
- \`--auth oauth\` - Require OAuth discovery and authentication
- \`--oauth-scope <scope>\` - Request exactly these scopes (repeatable); overrides challenge and resource metadata selection
- \`--oauth-resource <uri>\` - Override the discovered resource parameter
- \`--oauth-callback-port <port>\` - Local callback listener port (default: 6274)
- \`--oauth-callback-url <url>\` - Exact redirect URI; non-loopback URLs must use HTTPS
- \`--oauth-client-id <id>\` - Use a pre-registered client; required when the server has no dynamic client registration (accepts \`\${VAR}\`)
- \`--oauth-client-secret <secret>\` - Confidential client secret; pass \`'\${VAR}'\` to keep it out of shell history and the process list
- \`--oauth-client-secret-file <path>\` - Read the confidential client secret from a file

OAuth requires browser interaction. The default redirect is \`http://127.0.0.1:6274/oauth/callback\`. If the implicit port is busy, dump retries a random loopback port up to three times. Providers requiring an exact redirect URI may need \`--oauth-callback-url\`; pair it with \`--oauth-callback-port\` when a tunnel forwards to a different local port.

### Diagnostic Behavior
- CORS detection runs for network transports by default. It checks preflight handling, CORS headers, and session-header exposure, then reports whether the server appears usable from a browser-based MCP client.
- \`--cors-origin\` changes the Origin header used by the preflight check; \`--skip-cors-check\` disables the check.
- \`--page-size\` sends a small page-size hint to exercise exhaustive pagination. The server may ignore the hint.

## What You Get

A dump file containing:
- **$schema** and **mcpdesc** - Exact schema and format version
- **info** - Server name, version, and descriptive metadata
- **protocolVersions** - Negotiated MCP protocol revision
- **capabilities** - Protocol-scoped server capability declarations
- **tools** - Available tools with input schemas
- **resources** - Static resources with URI patterns
- **resourceTemplates** - Dynamic resource templates
- **prompts** - Available prompts with argument schemas

## Next Steps After Dump

1. **Validate the dump**: \`mcpcontract validate dump.json --schema mcpdesc\`
2. **Generate docs**: \`mcpcontract document dump.json --output API.md\`
3. **Compare versions**: \`mcpcontract diff --from old-dump.json --to dump.json\`

## Troubleshooting

### Server won't connect
- Verify server command in config file
- Test server manually first: \`node server.js\`
- Check server logs for startup errors

### OAuth callback port is busy
- By default, dump listens on \`http://127.0.0.1:6274/oauth/callback\`
- If 6274 is busy and you did not set callback options, dump retries with a random loopback port up to 3 times
- If your provider requires a fixed redirect URI, set \`--oauth-callback-url\` to the exact URI you registered

### Protocol version mismatch
- Use \`--protocol auto\` to probe modern discovery and fall back to legacy initialize
- Use \`--protocol legacy\` for servers that must not receive a discovery probe
- Use \`--protocol 2026-07-28\` to require modern discovery without fallback

### Missing capabilities
- Server may not implement all MCP features
- Check server documentation for supported capabilities
- Empty arrays are normal if server doesn't offer that capability type
`;

const DISCOVER_GUIDE = `# discover - Public MCP Connection Discovery

## Purpose
Run credential-free discovery for an MCP HTTP endpoint. It inspects the challenge,
Protected Resource Metadata, authorization server metadata, scopes, and grants.
It does not open an OAuth browser, perform Dynamic Client Registration, or use an access token.

## Basic Usage
\`\`\`bash
mcpcontract discover --transport streamable-http --url https://mcp.example.com/mcp
mcpcontract discover --url https://mcp.example.com/mcp --format json --output discovery.json
mcpcontract discover --url https://mcp.example.com/mcp --evidence-dir ./evidence
mcpcontract discover --transport sse --url https://mcp.example.com/sse
\`\`\`\n
## Key Parameters
- \`--transport <type>\` - streamable-http (or http), or sse
- \`--url <url>\` - MCP server URL
- \`--header <header>\` - HTTP header, repeatable
- \`--format <format>\` - text, json, yaml, or markdown
- \`--output <file>\` - Report file; format may be inferred from .json, .yaml, or .md
- \`--evidence-dir <dir>\` - Redacted evidence plus SHA256SUMS
- \`--timeout <ms>\` - Per-request timeout (default 5000)

## Exit Codes
- 0 - Discovery completed with no error-level finding
- 1 - Unreachable server or conform/metadata error
- 2 - CLI or usage error

## Next Steps
1. Use the report's authorization servers and scopes to configure OAuth.
2. Run \`mcpcontract dump\` for authenticated capability extraction.
`;

const SPLIT_GUIDE = `# split - Split Large MCP Descriptions into Subsets

## Purpose
Splits a large MCP description into multiple focused subsets based on filtering rules (e.g., by tool name patterns).

## When to Use
- You have a large federation MCP description with many tools
- Need to organize capabilities by category or team
- Want to create focused documentation per service area
- Managing multi-service MCP servers

## Basic Usage
\`\`\`bash
mcpcontract split dump.json --config split-config.yaml --output-dir ./split-output
\`\`\`

## Common Patterns

### Split by Tool Name Patterns
\`\`\`bash
# Using a config file with regex patterns
mcpcontract split federation-dump.json \\
  --config split-config.yaml \\
  --output-dir ./by-category
\`\`\`

### Dry Run (Preview Split)
\`\`\`bash
# See what would be created without writing files
mcpcontract split dump.json \\
  --config split-config.yaml \\
  --dry-run
\`\`\`

### YAML Output
\`\`\`bash
# Output split files as YAML
mcpcontract split dump.json \\
  --config split-config.yaml \\
  --format yaml \\
  --output-dir ./split-output
\`\`\`

### Validate After Splitting
\`\`\`bash
# Auto-validate split outputs against schema
mcpcontract split dump.json \\
  --config split-config.yaml \\
  --validate \\
  --output-dir ./split-output
\`\`\`

## Key Parameters

### Required
- \`<mcpdesc>\` - Input MCP description file (JSON or YAML)
- \`--config <file>\` - Split configuration file (JSON or YAML)

### Optional
- \`--output-dir <path>\` - Output directory for split files (default: .)
- \`--format <type>\` - Output format: json, yaml (default: auto-detect from input)
- \`--pretty\` - Pretty-print JSON output (default: true)
- \`--no-pretty\` - Compact JSON output
- \`--dry-run\` - Show what would be split without writing files
- \`--validate\` - Validate split outputs against schema after generation
- \`--quiet\` - Suppress progress messages

## Split Configuration Structure

Create a split config file (YAML or JSON):

\`\`\`yaml
categories:
  - name: networking
    outputFile: networking-tools
    filters:
      tools:
        - type: name-pattern
          pattern: "^(network_|route_).*$|.*_network$"
  
  - name: storage
    outputFile: storage-tools
    filters:
      tools:
        - type: name-pattern
          pattern: "^(storage_|disk_).*$|.*_storage$"
  
  - name: compute
    outputFile: compute-tools
    filters:
      tools:
        - type: name-pattern
          pattern: "^(vm_|container_).*"

unmatchedItems:
  action: separate-file  # or: ignore, warn, error
  outputFile: other-tools
\`\`\`

## What You Get

Multiple output files, one per category:
- \`networking-tools.json\` - All tools matching networking patterns
- \`storage-tools.json\` - All tools matching storage patterns
- \`compute-tools.json\` - All tools matching compute patterns
- \`other-tools.json\` - Unmatched tools (if action: separate-file)

Each split output contains:
- Original document-wide MCP Description content
- Tools matching the category by normative \`name\` identity
- Every protocol-scoped variant of each selected tool
- Existing extensions unchanged; no generated \`x-cisco-metadata\`

## Next Steps After Split

1. **Validate splits**: Automatically with \`--validate\` flag
2. **Generate docs**: \`mcpcontract document networking-tools.json --output NETWORKING.md\`
3. **Version tracking**: Use split outputs for focused version comparisons

## Troubleshooting

### No tools matched patterns
- Check regex patterns in config file
- Use \`--dry-run\` to see matching results
- Test patterns separately with regex tools
- Verify tool names in original MCP description

### Multiple matches warning
- Tool matched multiple categories
- First match wins (order matters in config)
- Reorganize categories or make patterns more specific

### Unmatched tools
- Configure \`unmatchedItems.action\` in config:
  - \`ignore\` - Silently skip
  - \`warn\` - Show warning (default)
  - \`error\` - Fail with error
  - \`separate-file\` - Create separate output

### Validation fails
- Ensure original MCP description is valid
- Check split config schema compliance
- Review filter patterns for syntax errors
`;

const VALIDATE_GUIDE = `# validate - Validate Files Against Schemas

## Purpose
Validates dump or diff files against their JSON schemas to ensure correctness.

## When to Use
- After generating dumps
- In CI/CD pipelines
- Debugging schema issues
- Ensuring compatibility

## Basic Usage
\`\`\`bash
# Auto-detect schema type
mcpcontract validate dump.json

# Explicit schema type
mcpcontract validate dump.json --schema mcpdesc
\`\`\`

## Common Patterns

### Validate Dump
\`\`\`bash
mcpcontract validate dump.json --schema mcpdesc
\`\`\`

### Validate Diff
\`\`\`bash
mcpcontract validate diff.json --schema diff
\`\`\`

### Check the Installed CLI's Compatibility
\`\`\`bash
mcpcontract validate --show-compatibility
mcpcontract validate --show-compatibility --display full --format json
\`\`\`

## Key Parameters

### Required
- \`<file>\` - File to validate; omit it with \`--show-compatibility\`

### Optional
- \`--schema <type>\` - Auto-detected by default; see schema types below
- \`--selector <selector>\` - Pin MCP Description validation rules
- \`--strict\` - Treat warnings as errors
- \`--format <format>\` - Text (default) or JSON
- \`--output <file>\` - Write validation or compatibility output to a file
- \`--show-compatibility\` - Show installed support in text or release history in JSON
- \`--display full\` - Show all recorded history in either format

## Schema Types

- \`mcpdesc\` or \`mcp-description\` - Validates MCP descriptions
- \`diff\` - Validates structural diff files
- \`diff-breaking\` - Validates breaking change analysis files
- \`dump-split\` - Validates split configuration files

## Exit Codes

- \`0\` - Validation passed
- \`1\` - Validation failed
- \`2\` - Input or processing error (Commander may report usage errors separately)

## Next Steps After Validation

### If validation passes
- Proceed with next workflow step
- Generate documentation

### If validation fails
- Review error messages
- Check schema requirements
- Fix structural issues
- Re-validate

## Troubleshooting

### Unknown properties
- Schema may have changed
- Remove extra fields not in schema
- Check schema version compatibility

### Missing required fields
- Add required fields to your file
- Check schema documentation
- Review example files

### Type mismatches
- Ensure values match expected types (string, number, array, object)
- Check for proper JSON/YAML syntax
- Validate nested objects
`;

const DIFF_GUIDE = `# diff - Compare Server Versions

## Purpose
Generates a structural diff between two MCP descriptions, showing added, removed, and modified capabilities.

## When to Use
- Tracking changes between versions
- Before releasing updates
- Understanding impact of changes
- Preparing changelogs
- Input for breaking change analysis

## Basic Usage
\`\`\`bash
mcpcontract diff \\
  --from old-dump.json \\
  --to new-dump.json \\
  --output diff.json
\`\`\`

## Common Patterns

### Compare Two Versions
\`\`\`bash
mcpcontract diff --from v1.json --to v2.json --output diff.json
\`\`\`

### Compare a Multi-Version Protocol View
\`\`\`bash
mcpcontract diff --from v1.json --to v2.json \\
  --protocol-version 2026-07-28 --output diff.json
\`\`\`

### Compare Dumps
\`\`\`bash
mcpcontract diff --from old-dump.json --to new-dump.json --output diff.json
\`\`\`

### Write and Analyze the Diff
\`\`\`bash
mcpcontract diff --from old.json --to new.json --output diff.json
mcpcontract breaking --diff diff.json --suggest-version --output diff-breaking.json
\`\`\`

## Key Parameters

### Required
- \`--from <file>\` - Older version file
- \`--to <file>\` - Newer version file

### Optional
- \`--output <file>\` - Output file (default: stdout)
- \`--protocol-version <version>\` - Effective view to compare; required for multi-version documents

## What You Get

A diff file containing changes in these categories:

### serverInfo
- Name changes
- Version changes
- Protocol version changes
- Capabilities array changes

### tools
- \`added\` - New tools
- \`removed\` - Deleted tools
- \`modified\` - Changed tools with details

### resources
- \`added\` - New resources
- \`removed\` - Deleted resources
- \`modified\` - Changed resources

### prompts
- \`added\` - New prompts
- \`removed\` - Deleted prompts
- \`modified\` - Changed prompts

### resourceTemplates
- \`added\` - New templates
- \`removed\` - Deleted templates
- \`modified\` - Changed templates

## Next Steps After Diff

1. **Analyze for breaking changes**: \`mcpcontract breaking --diff diff.json\`
2. **Generate changelog**: \`mcpcontract changelog --diff diff.json --output CHANGELOG.md\`
3. **Review changes manually**: Open diff.json and inspect

## Troubleshooting

### No differences found
- Files may be identical
- Check you're comparing correct versions
- Verify files loaded successfully

### Unexpected differences
- Check field ordering (shouldn't matter but might affect detection)
- Verify files are the same format (both dumps)
- Review serverInfo changes carefully
`;

const BREAKING_GUIDE = `# breaking - Detect Breaking Changes

## Purpose
Analyzes a structural diff using backward compatibility rules to identify breaking changes and suggest semantic version bumps.

## When to Use
- After generating a diff
- Before releasing updates
- In CI/CD to block breaking PRs
- Determining next version number
- Understanding compatibility impact

## Basic Usage
\`\`\`bash
mcpcontract breaking \\
  --diff diff.json \\
  --suggest-version \\
  --output diff-breaking.json
\`\`\`

## Common Patterns

### Standard Analysis with Version Suggestion
\`\`\`bash
mcpcontract breaking --diff diff.json --suggest-version
\`\`\`

### From a Written Diff
\`\`\`bash
mcpcontract diff --from old.json --to new.json --output diff.json
mcpcontract breaking --diff diff.json --suggest-version --output diff-breaking.json
\`\`\`

### Custom Rules
\`\`\`bash
mcpcontract breaking \\
  --diff diff.json \\
  --rules custom-rules.yaml \\
  --output diff-breaking.json
\`\`\`

### Exit Code Check (CI/CD)
\`\`\`bash
if mcpcontract breaking --diff diff.json; then
  echo "No breaking changes!"
else
  echo "Breaking changes detected!"
  exit 1
fi
\`\`\`

## Key Parameters

### Required
- \`--diff <file>\` - Diff file from \`diff\` command (or \`-\` for stdin)

### Optional
- \`--output <file>\` - Output file (default: stdout)
- \`--rules <file>\` - Custom rules file (default: built-in rules)
- \`--suggest-version\` - Add semantic version recommendation

## Exit Codes

- \`0\` - No breaking changes (backward compatible)
- \`1\` - Breaking changes detected
- \`2\` - Error occurred

## What You Get

Analysis file containing:
- \`compatible\` - Boolean: are changes backward compatible?
- \`suggestedVersion\` - Recommended version bump (if --suggest-version)
- \`changes\` - Array of all detected changes with:
  - \`category\` - tools, prompts, resources, etc.
  - \`changeType\` - Specific type of change
  - \`breaking\` - Is this change breaking?
  - \`severity\` - info, minor, major, critical
  - \`message\` - Human-readable explanation
  - \`path\` - Location of change

## Version Recommendations

- \`PATCH\` (0.0.X) - Bug fixes, no API changes
- \`MINOR\` (0.X.0) - New features, backward compatible
- \`MAJOR\` (X.0.0) - Breaking changes

## Common Breaking Changes

- Tool removed
- Tool parameter removed
- Parameter made required
- Parameter type changed
- Enum values removed
- Resource removed
- Prompt removed

## Next Steps After Analysis

1. **Generate changelog**: \`mcpcontract changelog --diff diff-breaking.json --output CHANGELOG.md\`
2. **Review breaking changes**: Open diff-breaking.json and assess impact
3. **Update version**: Use suggestedVersion in package.json

## Troubleshooting

### False positives
- Review rules with \`mcpcontract rules show <rule-id>\`
- Create custom rules file with adjusted severity
- File an issue if rule is incorrect

### Missing detections
- Ensure diff file is complete
- Check rules catalog: \`mcpcontract rules list\`
- Verify change type is covered by rules
`;

const CHANGELOG_GUIDE = `# changelog - Generate Release Notes

## Purpose
Generates human-readable changelogs from breaking change analysis, formatted for users and documentation.

## When to Use
- After breaking change analysis
- Creating release notes
- Documenting version changes
- Communicating updates to users

## Basic Usage
\`\`\`bash
mcpcontract changelog \\
  --diff diff-breaking.json \\
  --format release \\
  --output CHANGELOG.md
\`\`\`

## Common Patterns

### Release Format (Comprehensive)
\`\`\`bash
mcpcontract changelog \\
  --diff diff-breaking.json \\
  --format release \\
  --output CHANGELOG.md
\`\`\`

### Compact Format (Brief)
\`\`\`bash
mcpcontract changelog \\
  --diff diff-breaking.json \\
  --format compact \\
  --output RELEASE_NOTES.md
\`\`\`

### From a Structural Diff Without Breaking Analysis
\`\`\`bash
mcpcontract changelog --diff diff.json --output CHANGELOG.md
\`\`\`

### Complete Staged Workflow
\`\`\`bash
mcpcontract diff --from old.json --to new.json --output diff.json
# Exit 1 means breaking changes found; the analysis file is still written.
mcpcontract breaking --diff diff.json --suggest-version --output diff-breaking.json
mcpcontract changelog --diff diff-breaking.json --format release --output CHANGELOG.md
\`\`\`

## Key Parameters

### Required
- \`--diff <file>\` - Diff from \`diff\`, or annotated diff from \`breaking\`
- \`--output <file>\` - Output file

### Optional
- \`--format <type>\` - Template: release, compact (default: release)
- \`--template <file>\` - Custom Handlebars template
- \`--omit-zeros\` - Hide categories with 0 entries from summary
- \`--sort <order>\` - Sort order: original (default), alphabetical
- \`--show-diff-reasoning\` - Show impact badges and rationale (hidden by default)

## Changelog Formats

### release (Comprehensive)
- Version recommendation
- Summary categorized by change type (Breaking, New, Updates, Deleted)
- Detailed changes grouped by capability name
- Before/After tables for visual diff
- Impact assessment (with \`--show-diff-reasoning\`)
- Migration guidance

### compact (Brief)
- Bullet-point list
- Breaking changes highlighted
- Concise descriptions
- Good for release notes

## What You Get

Markdown changelog with sections:
- **Version Recommendation** - Suggested semantic version
- **Breaking Changes** - Critical changes requiring attention
- **New Features** - Added capabilities
- **Updates** - Modified features
- **Removed** - Deleted capabilities
- **Compatibility** - Overall status

## Next Steps After Changelog

1. **Review and edit**: Add human context, examples, migration guides
2. **Publish**: Add to CHANGELOG.md or release notes
3. **Update version**: Apply suggested version to package.json

## Troubleshooting

### Empty changelog
- No changes detected in analysis
- Verify diff-breaking.json has changes array
- Check diff wasn't empty

### Template errors
- Verify custom template syntax (Handlebars)
- Check template has required helpers
- Use built-in templates as reference
`;

const COMPARE_GUIDE = `# compare - Human-Readable Comparison Report

## Purpose
Runs the full comparison pipeline (diff → breaking analysis → changelog) in a single command
and emits a human-oriented report. Changelog goes to stdout (or --output); verbose report
goes to stderr.

## When to Use
- Local review of changes before a release
- PR summaries — one command, readable output
- Simple single-step CI gate (use --output for the changelog file)
- Any time you don't need per-step intermediate JSON artifacts

For advanced CI/CD (per-step artifacts, separate gate and report steps), use the staged
pipeline: \`diff\` → \`breaking\` → \`changelog\`.

## Basic Usage
\`\`\`bash
# Changelog to stdout, report to stderr; exits 1 if breaking
mcpcontract compare --from prev.json --to next.json

# Write changelog to file (most common)
mcpcontract compare --from prev.json --to next.json --output CHANGELOG.md
\`\`\`

## Common Patterns

### Interactive / non-gating use
\`\`\`bash
mcpcontract compare --from prev.json --to next.json --exit-zero
\`\`\`

### With version recommendation
\`\`\`bash
mcpcontract compare --from prev.json --to next.json \\
  --suggest-version --output CHANGELOG.md
\`\`\`

### Compare a Multi-Version Protocol View
\`\`\`bash
mcpcontract compare --from prev.json --to next.json \\
  --protocol-version 2026-07-28
\`\`\`

### Compact format
\`\`\`bash
mcpcontract compare --from prev.json --to next.json \\
  --format compact --output RELEASE_NOTES.md
\`\`\`

### Also save intermediate artifacts (for auditing)
\`\`\`bash
mcpcontract compare --from prev.json --to next.json \\
  --output CHANGELOG.md \\
  --emit-diff diff.json \\
  --emit-breaking diff-breaking.json
\`\`\`

### Simple CI step (gate on breaking, changelog to file)
\`\`\`bash
mcpcontract compare --from prev.json --to next.json --output CHANGELOG.pr.md
\`\`\`

### Custom compatibility rules
\`\`\`bash
mcpcontract compare --from prev.json --to next.json \\
  --rules my-rules.yaml --output CHANGELOG.md
\`\`\`

## Key Parameters

### Required
- \`--from <file>\` - Source version (MCP description, JSON/YAML)
- \`--to <file>\` - Target version (MCP description, JSON/YAML)

### Optional
- \`--protocol-version <version>\` - Effective view to compare; required for multi-version documents
- \`--output <file>\` - Write changelog to a file (default: stdout)
- \`--format <type>\` - Changelog format: \`release\` (default) or \`compact\`
- \`--rules <file>\` - Custom compatibility rules YAML (default: built-in)
- \`--suggest-version\` - Include semver bump recommendation in report
- \`--exit-zero\` - Always exit 0 on success (suppress exit-1 gate on breaking)
- \`--quiet\` - Suppress the stderr report
- \`--emit-diff <file>\` - Also persist the raw structural diff JSON
- \`--emit-breaking <file>\` - Also persist the annotated diff JSON

## Exit Codes

- \`0\` - Success, no breaking changes (or \`--exit-zero\` was set)
- \`1\` - Success, breaking changes detected (suppressed by \`--exit-zero\`)
- \`2\` - Error — never suppressed by \`--exit-zero\`

## Output

- **Changelog** → stdout (or \`--output\` file): the rendered markdown changelog
- **Report** → stderr: verdict, summary counts, output pointer

## compare vs staged pipeline

| | compare | diff → breaking → changelog |
|---|---|---|
| Steps | 1 | 3 |
| Changelog | stdout / \`--output\` | file (required \`--output\`) |
| Intermediate JSON | opt-in (\`--emit-*\`) | always produced |
| Gate | exit 0/1/2 (\`--exit-zero\` opt-out) | \`breaking\`'s exit code |
| Best for | local review, simple CI | advanced CD pipelines |

## Troubleshooting

### I want the changelog but don't want CI to fail on breaking changes
Use \`--exit-zero\`. The changelog is still produced; only the exit code changes.

### How do I get the intermediate diff.json for debugging?
Add \`--emit-diff diff.json --emit-breaking diff-breaking.json\` to your \`compare\` invocation.

### compare says "not an MCP description document"
Input files must be mcpdesc format. Convert legacy dumps first:
\`\`\`bash
npx --package=@cisco_open/mcptoolkit-contract@2.0.5 mcpcontract convert old-dump.json --output converted.json
\`\`\`
`;

const DOCUMENT_GUIDE = `# document - Generate Documentation

## Purpose
Renders human-readable documentation from MCP descriptions using customizable templates.

## When to Use
- Creating API documentation
- Generating user guides
- Publishing server capabilities

## Basic Usage
\`\`\`bash
mcpcontract document dump.json --output README.md
\`\`\`

## Common Patterns

### Default Template
\`\`\`bash
mcpcontract document dump.json --output API.md
\`\`\`

### HTML Card View
\`\`\`bash
mcpcontract document spec.yaml --template card-view --output spec.html
\`\`\`

### From MCP Description File
\`\`\`bash
mcpcontract document dump.yaml --output CAPABILITIES.md
\`\`\`

### Reference (Concise) Mode
\`\`\`bash
mcpcontract document dump.yaml --rendering reference --output REF.md
\`\`\`

### Render a Multi-Version Protocol View
\`\`\`bash
mcpcontract document spec.yaml --protocol-version 2026-07-28 --output API.md
\`\`\`

### Custom Template
\`\`\`bash
mcpcontract document dump.json \\
  --template custom-template.md.hbs \\
  --output docs/API.md
\`\`\`

### Choose Markdown Engine (for HTML templates)
\`\`\`bash
mcpcontract document spec.yaml \\
  --template card-view \\
  --markdown-engine markdown-it \\
  --output spec.html
\`\`\`

## Key Parameters

### Required
- \`<file>\` - MCP description file; omit it with \`--list\`

### Optional
- \`--output <file>\` - Output file (default: stdout)
- \`--template <name|file>\` - Built-in template name or path to custom .hbs file
- \`--rendering <mode>\` - Rendering mode: \`full\` (detailed, default) or \`reference\` (concise)
- \`--protocol-version <version>\` - Effective view to render; required for multi-version documents
- \`--selector <selector>\` - Pin MCP Description validation rules
- \`--type <type>\` - Input file type: \`mcpdesc\` or \`auto\` (default); convert legacy dumps first
- \`--markdown-engine <engine>\` - Markdown engine for HTML templates: \`marked\` (default), \`markdown-it\`, \`snarkdown\`
- \`--show-extraction-details\` - Show session, CORS, and extraction information sections
- \`--list\` - List available built-in templates

## Available Templates

Use \`mcpcontract document --list\` to see all templates.

### mcpdesc-documentation (default)
- Detailed MCP description with tools, prompts, and resources

### reference-documentation
- Concise reference format with summary and details sections

### card-view
- **Self-contained HTML page** with interactive card layout
- Collapsible \`<details>/<summary>\` sections for tools, prompts, resources
- Color-coded badges for version, protocol, transports, CORS status, tags
- Schema tables with type pills and constraints
- Inline CSS, no external dependencies
- Supports \`--markdown-engine\` option for rich text rendering
- Output: HTML file (use \`--output spec.html\`)

### Custom Templates
Create Handlebars (.hbs) templates with access to:
- \`info\` - Name, version, description (mcpdesc format)
- \`tools\` - Array of tool definitions
- \`resources\` - Array of resources
- \`prompts\` - Array of prompts
- \`resourceTemplates\` - Array of templates
- \`_meta\` - Alias for \`x-cisco-metadata\` (dump/extraction details)

## Next Steps After Documenting

1. **Review and edit**: Add examples, usage notes
2. **Publish**: Add to repository README

## Troubleshooting

### Template not found
- Check template name spelling
- Verify custom template path exists
- Use absolute or relative path for custom templates

### Missing content
- Verify input file is a complete MCP description
- Check serverInfo and capabilities exist
- Ensure file format is valid JSON/YAML

### Rendering errors
- Check Handlebars syntax in custom templates
- Verify template variables match data structure
- Review built-in templates as examples
`;

const RULES_GUIDE = `# rules - Browse Compatibility Rules

## Purpose
Browse, search, and export the catalog of backward compatibility rules used for breaking change detection.

## When to Use
- Understanding what changes are breaking
- Learning compatibility best practices
- Creating custom rule sets
- Documenting team standards
- Debugging breaking change detection

## Basic Usage
\`\`\`bash
# List all rules
mcpcontract rules list

# Show specific rule details
mcpcontract rules show tool-removed
\`\`\`

## Subcommands

### list
List all available rules with filtering.

\`\`\`bash
# All rules
mcpcontract rules list

# Filter by category
mcpcontract rules list --category tools

# Filter by severity
mcpcontract rules list --severity major

# Show both
mcpcontract rules list --category tools --severity major
\`\`\`

### show
Display detailed information about a specific rule.

\`\`\`bash
mcpcontract rules show tool-removed
mcpcontract rules show parameter-added
\`\`\`

### examples
Show example scenarios that trigger a rule.

\`\`\`bash
mcpcontract rules examples parameter-type-changed
\`\`\`

### validate
Validate catalog completeness and schema compliance.

\`\`\`bash
mcpcontract rules validate --rules custom-rules.yaml --catalog ./custom-catalog
\`\`\`

### list-catalogs
Discover catalog directories with \`mcpcontract rules list-catalogs\`.

### export
Export rules catalog as documentation.

\`\`\`bash
# Markdown format
mcpcontract rules export --format markdown --output RULES.md

# JSON format
mcpcontract rules export --format json --output rules.json
\`\`\`

## Key Parameters

### list subcommand
- \`--category <name>\` - Filter: tools, prompts, resources, resourceTemplates, serverInfo
- \`--severity <level>\` - Filter: info, major, critical
- \`--catalog <dir>\` - Use custom catalog directory

### show subcommand
- \`<rule-id>\` - Rule identifier (required)
- \`--catalog <dir>\` - Use custom catalog directory

### examples subcommand
- \`<rule-id>\` - Rule identifier (required)
- \`--catalog <dir>\` - Use custom catalog directory

### validate subcommand
- \`--rules <file>\` - Rules YAML file used to check catalog completeness
- \`--catalog <dir>\` - Catalog directory to validate

### export subcommand
- \`--format <type>\` - Export format: json (default), markdown
- \`--output <file>\` - Output file (default: stdout)
- \`--catalog <dir>\` - Use custom catalog directory

## Rule Categories

- **tools** - Tool-related changes (12 rules)
- **prompts** - Prompt-related changes (8 rules)
- **resources** - Resource-related changes (6 rules)
- **resourceTemplates** - Template-related changes (3 rules)
- **serverInfo** - Server metadata changes (5 rules)

## Rule Severity Levels

- **info** - Informational, not breaking
- **major** - Breaking change
- **critical** - Severe breaking change

## Custom Catalog Support

Use custom rules catalog for team-specific standards:

\`\`\`bash
# Browse custom catalog
mcpcontract rules list --catalog rules/my-team-catalog

# Export custom rules
mcpcontract rules export \\
  --catalog rules/strict-catalog \\
  --format markdown \\
  --output TEAM_RULES.md
\`\`\`

## Next Steps

1. **Learn rules**: Browse catalog to understand compatibility
2. **Create custom**: Write team-specific rules file
3. **Use in analysis**: \`mcpcontract breaking --rules custom.yaml\`

## Troubleshooting

### Rule not found
- Check rule ID spelling
- List all rules: \`mcpcontract rules list\`
- Verify catalog path if using custom

### Catalog validation errors
- Check YAML syntax
- Verify required fields present
- Review catalog-schema.json
`;

const COMPLETION_GUIDE = `# completion - Shell Autocompletion

## Purpose
Generates shell completion scripts for bash, zsh, or fish to enable tab-completion of mcpcontract commands.

## When to Use
- Setting up development environment
- Improving CLI productivity
- Onboarding new team members

## Basic Usage
\`\`\`bash
# Bash
mcpcontract completion bash > ~/.mcpcontract-completion.bash
echo 'source ~/.mcpcontract-completion.bash' >> ~/.bashrc

# Zsh
mkdir -p ~/.zfunc
mcpcontract completion zsh > ~/.zfunc/_mcpcontract
# Put these lines in ~/.zshrc before the first compinit invocation:
fpath=(~/.zfunc $fpath)
autoload -Uz compinit && compinit

# Fish
mkdir -p ~/.config/fish/completions
mcpcontract completion fish > ~/.config/fish/completions/mcpcontract.fish
\`\`\`

## Common Patterns

### Quick Setup (Bash)
\`\`\`bash
mcpcontract completion bash | sudo tee /etc/bash_completion.d/mcpcontract
\`\`\`

### Quick Setup (Zsh)
\`\`\`bash
mcpcontract completion zsh > "\${fpath[1]}/_mcpcontract"
\`\`\`

### Output to File
\`\`\`bash
mcpcontract completion bash > ~/.mcpcontract-completion.bash
\`\`\`

## Supported Shells

- \`bash\` - Bourne Again Shell
- \`zsh\` - Z Shell
- \`fish\` - Friendly Interactive Shell

## What You Get

After setup, tab completion works for:
- Commands: \`mcpcontract d<TAB>\` → \`dump\`
- Options: \`mcpcontract dump --f<TAB>\` → \`--format\`
- Values: \`mcpcontract dump --format <TAB>\` → \`json yaml markdown\`

## Troubleshooting

### Completions not working
- Restart shell or source config file
- Verify completion script was sourced
- Check file permissions (should be readable)

### Wrong shell
- Verify \`$SHELL\` environment variable
- Generate for correct shell type
`;

const PROJECT_GUIDE = `# project - Project MCP Descriptions

## Purpose
Export an Effective Protocol View or a native MCP value for one protocol revision.

## When to Use
Export protocol-specific declarations from a supported 0.8.0 or 0.9.0 document.

## Basic Usage
\`\`\`bash
mcpcontract project server.yaml --view effective --protocol-version 2026-07-28 --output server-2026.yaml
mcpcontract project server.yaml --view native --kind tool --identifier search --protocol-version 2026-07-28 --key-order document
\`\`\`

## Common Patterns
- Effective views retain MCP Description metadata and select declarations for one protocol revision.
- Native projection returns MCP declarations without MCP Description-only fields.
- Effective: 0.8.0/0.9.0; native: 0.9.0 only.
- Rules: selector > schema > default. Schema-less 0.9.0 uses stable rules; earlier drafts and RCs are retired.
`;

const NORMALIZE_GUIDE = `# normalize - Normalize MCP Description Serialization

## Purpose
Serialize a supported MCP Description with document-oriented key order by default.

## When to Use
Use it to produce consistent, review-friendly JSON or YAML without editing document values.

## Basic Usage
\`\`\`bash
mcpcontract normalize server.yaml --output normalized.yaml
mcpcontract normalize server.json --key-order preserve --output server-preserved.json
\`\`\`

## Common Patterns
- Supported key orders: \`document\` (default), \`preserve\`, and \`sorted\`.
- \`--format\` selects JSON or YAML; otherwise the output path or input format is used.
- Normalization changes member ordering and formatting, not document values.
- Normalization does not validate specification compliance; use \`validate\` separately.
- YAML uses core's Section 15.9 normalized presentation, including quoted protocol versions and lossless multiline values.
- Plain \`0o12\`, \`0x12\`, \`012\`, \`TRUE\`, and \`~\` are strings under the shared input parser.
- 0.7.0 requires historical CLI 2.0.5 for conversion; 0.8.0 input gets a non-blocking stderr recommendation to migrate explicitly.
- Retired schema identities are rejected; use the matching historical CLI to process them.
`;

const CONVERT_GUIDE = `# convert - Historical Conversion Guidance

## Purpose
Show how to run a historical CLI. This command does not read or write files.

## When to Use
Legacy dumps or 0.7.0 inputs. Use CLI 2.0.5 to convert to 0.8.0.
CLI 1.2.4 supports historical 0.7.0 processing but does not produce 0.8.0.

## Basic Usage
\`\`\`bash
npx --package=@cisco_open/mcptoolkit-contract@2.0.5 mcpcontract convert old.yaml --output stable.yaml
mcpcontract migrate stable.yaml --output upgraded.yaml
\`\`\`

## Common Patterns
Normal invocation: guidance on stderr, exit 1, no converted output.
\`--guide\`: guidance on stdout, exit 0.
`;

const MIGRATE_GUIDE = `# migrate - Migrate MCP Description Versions

## Purpose
Upgrade 0.8.0 to the installed CLI's maintained destination: stable 0.9.0.

## When to Use
Reviewed format upgrades, not ordinary 0.8.0 processing.

## Basic Usage
\`\`\`bash
mcpcontract migrate stable.yaml --output upgraded.yaml --report migration.json
mcpcontract migrate stable.yaml --key-order document --output normalized.yaml
\`\`\`

## Common Patterns
Blockers stop output. Use \`--fixes file.json\` for reviewed fixes and \`--patch\` for JSON Patch output.

\`\`\`json
{ "fixes": [{ "fix": "remove-property", "path": ["tools", 0, "annotations", "customFlag"] }] }
\`\`\`

Fix paths and patches refer to the 0.8.0 input. Reports: steps and selectors. \`--selector\`: destination rules, not format. No guessed fixes.
Key order: \`preserve\` (default), \`document\` (same as normalize), or \`sorted\`. Ordering does not alter patch values.
Already-current inputs are validated and reported unchanged; no implicit RC-to-RC conversion.
\`--to-version\` is not supported by migrate. Pin the CLI version for reproducibility.
0.7.0 inputs require CLI 2.0.5's convert command first. No migration recommendation is printed by migrate itself.
`;

// ============================================================================
// COMMAND IMPLEMENTATION
// ============================================================================

export function agentsCommand(): Command {
  const cmd = new Command('agents');
  
  cmd
    .description('Agent-optimized help (for Copilot, Claude, ChatGPT, etc.)')
    .option('--command <name>', 'Get help for a specific command')
    .option('--workflows', 'Show all end-to-end workflows')
    .option('--all', 'Output all commands in single document')
    .option('--format <format>', 'Agent reference format: markdown (default) or json', 'markdown')
    .action((options?: { command?: string; workflows?: boolean; all?: boolean; format?: string }) => {
      // All mode: output complete reference
      if (options?.all) {
        console.log(OVERVIEW);
        console.log('\n---\n');
        console.log(WORKFLOWS);
        console.log('\n---\n');
        
        // Output all command guides
        const allGuides = [
          DUMP_GUIDE,
          DISCOVER_GUIDE,
          SPLIT_GUIDE,
          CONVERT_GUIDE,
          PROJECT_GUIDE,
          NORMALIZE_GUIDE,
          MIGRATE_GUIDE,
          VALIDATE_GUIDE,
          DIFF_GUIDE,
          BREAKING_GUIDE,
          CHANGELOG_GUIDE,
          COMPARE_GUIDE,
          DOCUMENT_GUIDE,
          RULES_GUIDE,
          COMPLETION_GUIDE
        ];
        
        allGuides.forEach((guide, idx) => {
          console.log(guide);
          if (idx < allGuides.length - 1) {
            console.log('\n---\n');
          }
        });
        return;
      }
      
      // Short mode (default): modular output
      // No options = show overview
      if (!options?.command && !options?.workflows) {
        console.log(OVERVIEW);
        return;
      }
      
      // Workflows mode
      if (options?.workflows) {
        console.log(WORKFLOWS);
        return;
      }
      
      // Command-specific guides
      if (options?.command) {
        if (options.format !== 'markdown' && options.format !== 'json') {
          console.error(`Invalid agent reference format '${options.format}'. Expected markdown or json.`);
          process.exit(1);
        }
        if (options.format === 'json') {
          if (options.command !== 'dump') {
            console.error('JSON agent reference is currently available only for --command dump.');
            process.exit(1);
          }
          console.log(JSON.stringify(DUMP_REFERENCE, null, 2));
          return;
        }
        const guides: Record<string, string> = {
          dump: DUMP_GUIDE,
          discover: DISCOVER_GUIDE,
          split: SPLIT_GUIDE,
          convert: CONVERT_GUIDE,
          project: PROJECT_GUIDE,
          normalize: NORMALIZE_GUIDE,
          migrate: MIGRATE_GUIDE,
          validate: VALIDATE_GUIDE,
          diff: DIFF_GUIDE,
          breaking: BREAKING_GUIDE,
          changelog: CHANGELOG_GUIDE,
          compare: COMPARE_GUIDE,
          document: DOCUMENT_GUIDE,
          rules: RULES_GUIDE,
          completion: COMPLETION_GUIDE
        };
        
        const guide = guides[options.command];
        if (guide) {
          console.log(guide);
        } else {
          console.error(`Unknown command: ${options.command}`);
          console.error('');
          console.error('Available commands:');
          console.error(`  ${Object.keys(guides).join(', ')}`);
          console.error('');
          console.error('Usage: mcpcontract agents --command <name>');
          console.error('       mcpcontract agents --workflows');
          console.error('       mcpcontract agents --all');
          process.exit(1);
        }
      }
    });
  
  return cmd;
}
