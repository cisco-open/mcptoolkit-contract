# mcpcontract CLI documentation audit

4 December 2026 · cisco-open/mcptoolkit-contract

> **Methodology:** These findings are implemented according to the [Documentation Experience Principles](documentation-experience-principles.md), which should be used for future command documentation work.

## Executive recommendation

Make the README an entry point, publish one stable URL per command, and generate the mechanical parts of the reference from the same Commander definitions the binary executes. Keep workflow explanations and tested examples in Markdown. Use those shared sources to maintain the existing `mcpcontract agents` helper and shell completions.

The helper already has a good discovery path once the binary is installed. It appears in root help and offers one command at a time. The most urgent work is to correct examples that tell agents to use unsupported syntax and resolve the ambiguity in `compare` exit codes before promoting it as a CI gate.

## Scope and evidence

- Audited [public main at 5ebbaac](https://github.com/cisco-open/mcptoolkit-contract/tree/5ebbaac056ae35bc016a2a020605a1eaf59bb776), the [2.2.1 release](https://github.com/cisco-open/mcptoolkit-contract/releases/tag/v2.2.1), and the [2.4.0-rc.1 release](https://github.com/cisco-open/mcptoolkit-contract/releases/tag/v2.4.0-rc.1). On 4 December, npm reported `latest = 2.2.1` and `next = 2.4.0-rc.1`.
- Reviewed the Markdown, CLI entry point, command declarations, agent guides, completions, and CI. Built main and exercised it alongside both published npm binaries using local files. The audit covers documentation, discoverability, and selected script-facing behavior. Live OAuth and external MCP endpoints were outside the runtime checks.
- GitHub hosts the existing Markdown user docs. npm's homepage points to the GitHub README, the conventional project Pages URL returned HTTP 404, and the audited repository has no Pages publishing workflow. A browsable command reference can start in GitHub and later move to a dedicated site. [Package metadata](https://github.com/cisco-open/mcptoolkit-contract/blob/5ebbaac056ae35bc016a2a020605a1eaf59bb776/package.json) · [User docs](https://github.com/cisco-open/mcptoolkit-contract/blob/5ebbaac056ae35bc016a2a020605a1eaf59bb776/docs/users/README.md)

## Industry benchmark

| Reference | What the vendor does | What to adopt |
| --- | --- | --- |
| Azure CLI | Microsoft Learn has a command index and group pages that show status, syntax, examples, argument groups, and defaults. Microsoft generates the reference from CLI source and uses the same content in terminal help. | Generate command facts from Commander. Mark `discover` as preview on the RC reference. Surface conditional flags and defaults near the examples that use them. [Azure reference index](https://learn.microsoft.com/en-us/cli/azure/reference-index?view=azure-cli-latest) · [Example group](https://learn.microsoft.com/en-us/cli/azure/storage/blob?view=azure-cli-latest) · [Reference source policy](https://github.com/MicrosoftDocs/azure-docs-cli) |
| Azure Developer CLI | Microsoft offers an installation and quickstart path, a task-oriented commands overview, and a technical reference. Its style guide calls for consistent parameter patterns and progressive disclosure. Its reference describes an explicit `--no-prompt` mode. | Use `azd` as the closest structural model for a workflow-oriented CLI. Show the common path first, then link to advanced diagnostics, migration, and staged CI. Define interactivity separately from verbosity. [Docs home](https://learn.microsoft.com/en-us/azure/developer/azure-developer-cli/) · [Command overview](https://learn.microsoft.com/en-us/azure/developer/azure-developer-cli/azd-commands) · [Reference](https://learn.microsoft.com/en-us/azure/developer/azure-developer-cli/reference) · [Style guide](https://github.com/Azure/azure-dev/blob/main/cli/azd/docs/style-guidelines/azd-style-guide.md) |
| AWS CLI | A separate user guide and versioned reference. A command reference page gives a synopsis, options, examples, and output fields. AWS publishes a return-code reference and a contributor style guide for tested CLI examples. | Document emitted artifacts, streams, and exit codes. Include the smallest useful output example and link to its schema. Use the same fixture-backed examples in docs and tests. [Docs home](https://docs.aws.amazon.com/cli/) · [Command example](https://docs.aws.amazon.com/cli/latest/reference/s3api/list-objects-v2.html) · [Return codes](https://docs.aws.amazon.com/cli/latest/topic/return-codes.html) · [Example style guide](https://aws.github.io/aws-cli/docs_styleguide.html) |
| Google Cloud CLI | The web reference gives each command a direct URL with synopsis, examples, arguments, and flags. `gcloud topic` covers shared behavior. The installed CLI builds help from the executable and also ships JSON CLI trees for some tools. | Put cross-cutting topics in one place. Generate local help and web facts from one registry. Use the CLI tree as a precedent if tool hosts later need to inspect commands automatically. [Example command](https://docs.cloud.google.com/sdk/gcloud/reference/compute/instances/list) · [Command conventions](https://docs.cloud.google.com/sdk/gcloud/reference/topic/command-conventions) · [CLI trees](https://docs.cloud.google.com/sdk/gcloud/reference/topic/cli-trees) · [Scripting guide](https://docs.cloud.google.com/sdk/docs/scripting-gcloud) |

Microsoft has two directly relevant guides. Use the [Azure CLI Command Guidelines](https://github.com/Azure/azure-cli/blob/dev/doc/command_guidelines.md) for command behavior, naming, streams, and errors. Use the [Azure Developer CLI Style Guide](https://github.com/Azure/azure-dev/blob/main/cli/azd/docs/style-guidelines/azd-style-guide.md) for command UX and progressive disclosure. The [Microsoft Writing Style Guide](https://learn.microsoft.com/style-guide/procedures-instructions/formatting-text-in-instructions) covers how to write instructions. Google's [command-line syntax](https://developers.google.com/style/code-syntax) and [placeholder](https://developers.google.com/style/placeholders) guides complement AWS's example guidance.

Use the vendors' documentation patterns at the scale of this CLI. A flat, searchable index is enough for the 15 public top-level commands on main. Keep `rules` grouped and preserve the current invocation paths.

## Audit findings

| Priority | Observed behavior | Recommendation |
| --- | --- | --- |
| P0 | The agent workflow advertises `mcpcontract agents <command>`, but the binary rejects a positional argument. It also suggests piping into `breaking --diff -`, which treats `-` as a filename. Its format table gives `validate` and `document` the same format flag as `dump`. In practice, `validate` documents text and JSON and falls back to text for `yaml`. `document` rejects `--format` and selects output with a template. | Fix the workflow examples and write the structural diff to a file and pass that path to `breaking`. Render option names and formats from the corresponding command metadata. Test every featured workflow against local fixtures. |
| P0 | `compare` returns `1` for genuine breaking changes and also returns `1` for parser failures such as missing `--from` or an unknown option. File errors return `2`. A CI case statement based only on the current prose can misclassify a bad invocation. | Document the distinction between parser and operation failures immediately. Add regression tests for missing flags, unknown options, missing files, genuine breaking changes, and `--exit-zero`. Plan a release-noted change that maps `compare` parser failures to `2` and review `diff`, `breaking`, and `changelog` for the same issue. |
| P1 | The README is 541 lines on main. It holds the quickstart, compatibility policy, command examples, operational notes, and contributor commands. The user docs index sends people back to it for command reference. | Target about 100 lines. Keep purpose, prerequisites, install, a short capture-and-validate example, a link to the comparison guide, and direct links to command reference, CI/CD, agent usage, and contributor docs. |
| P1 | Main shows `discover` and `dump --report`, and its unqualified npm install selects stable `2.2.1`, which has neither. The exit-code page omits newer commands and still describes successful conversion, although `convert` is guidance-only in the audited versions. | Display the CLI version and channel in the docs header. Publish stable and preview references from the corresponding tags. Distinguish CLI release, MCP protocol version, and MCP Description format and selector. Document `convert --guide` and the historical conversion path. |
| P1 | Root help already advertises `agents`. The user docs index has no agent entry point, and the README examples appear near line 474. The package ships the helper in compiled code and excludes the docs folder. The repository's `AGENTS.md` and existing skills are directed at maintainers. | Link to “Use with AI agents” near installation in the README and npm copy. Put a short start command in root help, then point to the focused guide and actual command help. Publish a user-facing skill only if users need the helper to be surfaced before they think to run the binary. |
| P1 | `document` mixes rendering progress with the Markdown payload on stdout. `document --quiet` emits clean Markdown in the tested case. By comparison, `compare` puts its verdict and progress on stderr while emitting the changelog to stdout or a file. | Document stream behavior per command now, including the `document --quiet` workaround. Adopt stdout for requested artifacts and stderr for diagnostics and progress. Evaluate a distinct noninteractive flag for wizard or login flows. |
| P2 | Main's generated Bash, Zsh, and Fish completion scripts have `discover` option handlers but omit it from the advertised top-level command lists. The CI documentation link check passes while the CI guide points to a missing `README.md#compare` fragment. The script checks a fixed list of filesystem paths. | Derive completion candidates from the command registry. Make CI validate real links and fragments in rendered Markdown and check command parity across runtime help, reference pages, completions, and the agent index. |

Repository evidence for the findings is in the pinned [README](https://github.com/cisco-open/mcptoolkit-contract/blob/5ebbaac056ae35bc016a2a020605a1eaf59bb776/README.md), [CLI entry point](https://github.com/cisco-open/mcptoolkit-contract/blob/5ebbaac056ae35bc016a2a020605a1eaf59bb776/src/index.ts), [agent workflow](https://github.com/cisco-open/mcptoolkit-contract/blob/5ebbaac056ae35bc016a2a020605a1eaf59bb776/src/commands/agents.ts#L198-L249), [compare](https://github.com/cisco-open/mcptoolkit-contract/blob/5ebbaac056ae35bc016a2a020605a1eaf59bb776/src/commands/compare.ts), [document](https://github.com/cisco-open/mcptoolkit-contract/blob/5ebbaac056ae35bc016a2a020605a1eaf59bb776/src/commands/document.ts), [exit-code reference](https://github.com/cisco-open/mcptoolkit-contract/blob/5ebbaac056ae35bc016a2a020605a1eaf59bb776/docs/users/reference/exit-codes.md), [CI guide](https://github.com/cisco-open/mcptoolkit-contract/blob/5ebbaac056ae35bc016a2a020605a1eaf59bb776/docs/users/cicd/README.md#L24-L41), and [link checker](https://github.com/cisco-open/mcptoolkit-contract/blob/5ebbaac056ae35bc016a2a020605a1eaf59bb776/tests/check-doc-links.sh).

## Proposed documentation structure

| Destination | Content |
| --- | --- |
| README and npm listing | What the CLI does, Node.js 22+, install, first result, and a small set of task and reference links. |
| Get started | Capture and validate one contract, then render documentation. Include an offline sample so onboarding and the CI example have a reproducible path. |
| Guides | Capture over HTTP or stdio, diagnose connectivity and authorization, validate and migrate, render documentation, review a change with `compare`, and run a staged CI gate. |
| Command reference | One page per public command, with anchors for `rules` subcommands. Begin with `dump`, `validate`, `compare`, `document`, and `agents` for stable, and add `discover` in preview. |
| Reference topics | Exit codes, stdout and stderr, authentication and interaction, configuration files, CLI and format versions, selectors, supported protocol versions, and schema links. Reuse existing user docs. |
| Use with AI agents | Bootstrap command, example session, local help precedence, and guidance on headless, file-writing, and networked commands. |
| Maintainer docs | Existing architecture, release procedures, and implementation notes. Link from the repo and contributor guide. |

Group the reference index by intent while keeping command URLs independent of the grouping.

| Intent | Commands |
| --- | --- |
| Inspect and capture | `dump`, `discover` (preview) |
| Validate and transform | `validate`, `project`, `normalize`, `migrate`, `split` |
| Review changes | `compare`, `diff`, `breaking`, `changelog`, `rules` |
| Publish documentation | `document` |
| Get help and integrate | `agents`, `completion` |
| Legacy guidance | `convert` |

### Command page template

1. **Purpose and when to use it.** Start with one sentence and a minimal runnable example.
2. **Synopsis.** Show positional arguments, required and optional flags, alternate forms, and mutual exclusions. Give flags and values consistent, descriptive placeholders.
3. **Arguments and options.** Include aliases, types, defaults, valid values, repeatability, and conditional requirements. For `dump`, show config, HTTP, and stdio modes explicitly.
4. **Examples.** Give each example a task title, label shell-specific syntax, keep commands copyable, and show relevant output in a separate block. Prefer long flags in learning examples.
5. **Output and automation.** State format and schema, stdout versus stderr, files produced or overwritten, whether a prompt can occur, and return codes for successful and failed operations.
6. **Related commands and topics.** For `compare`, link to the staged pipeline, rule overrides, exit codes, and version selectors.

Put a `compare` example such as the following in the reference. Explain that `--output` controls the changelog destination and `--exit-zero` controls the breaking-change gate. The fixture checks produced a changelog both with and without `--exit-zero`. For authored multi-protocol inputs, add `--protocol-version` for the view under comparison.

```bash
mcpcontract compare \
  --from baseline.json \
  --to candidate.json \
  --suggest-version \
  --output CHANGELOG.md
```

### Publishing and maintenance

- Start in the existing `docs/users/reference/commands/` tree with a linked index. Publish the same Markdown through GitHub Pages when ready for searchable navigation. A site generator such as MkDocs is enough for this scope. Give stable articles durable command URLs and provide explicit preview and prior-release links. Publish stable from the current npm `latest` release tag and preview from the corresponding prerelease tag so a rebuild of main cannot silently change stable pages. [GitHub Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- Extract command construction into an importable Commander entry point. Read registered public commands, argument and option definitions, aliases, and defaults from it. Add small Markdown or structured metadata for facts Commander cannot express today, including conditional requirements, status, streams, output schemas, side effects, and exit codes. Generate the web reference and agent syntax sections from these sources and reuse the command inventory for completion. Keep task guides authored.
- Verify generated reference and fixtures in CI. Check command coverage and real Markdown links and fragments. Execute canonical examples against the packed npm artifact with local fixtures and assert streams and exit codes. The current CI workflow is scaffold-managed, so add a repo-owned docs workflow or upstream the change through the scaffold. [Current CI workflow](https://github.com/cisco-open/mcptoolkit-contract/blob/5ebbaac056ae35bc016a2a020605a1eaf59bb776/.github/workflows/ci.yml)

## How agents should find and use the helper

| Agent context | Discovery path |
| --- | --- |
| Has a shell and the CLI installed | Start with `mcpcontract --help` or `mcpcontract agents`. Use `mcpcontract agents --command compare` for task-specific guidance and `mcpcontract compare --help` for the installed syntax. |
| Is selecting a tool from documentation | Link directly to one “Use with AI agents” page from the README and command index. Show the install command, supported version, and a short invocation before workflow details. |
| Uses a skill-aware host | If needed, add an installable user-facing `skills/mcpcontract/SKILL.md` whose description mentions when to capture, validate, and compare MCP server contracts. Keep the skill short and let it call version-matched local help. Discovery depends on registering the skill in the host. [Agent Skills specification](https://agentskills.io/specification) · [Google Workspace CLI skills index](https://github.com/googleworkspace/cli/blob/main/docs/skills.md) |
| Integrates programmatically | If a consumer needs structured discovery, publish a versioned command index first. Consider exposing it locally as `mcpcontract agents --format json`. Include command paths, aliases, positionals, options, supported formats, docs links, release status, execution requirements, and a schema version. Generate both from the same data. [Google Cloud CLI trees](https://docs.cloud.google.com/sdk/gcloud/reference/topic/cli-trees) |

```bash
mcpcontract --version
mcpcontract agents
mcpcontract agents --command compare
mcpcontract compare --help
```

On main and the RC, the overview is about 5 KB, the focused `compare` guide about 4 KB, and `agents --all` about 49 KB. Teach agents to choose a focused guide first. Report measured sizes or omit token-saving percentages. Keep the repository's `AGENTS.md` focused on contributor instructions. Some hosts discover that file when working in the checkout. Installing the npm binary gives an agent terminal help when it invokes the CLI. [AGENTS.md format](https://agents.md/) · [Repository AGENTS.md](https://github.com/cisco-open/mcptoolkit-contract/blob/5ebbaac056ae35bc016a2a020605a1eaf59bb776/AGENTS.md)

## Implementation order and acceptance checks

| Order | Change | Acceptance check |
| --- | --- | --- |
| 1 | Correct the agent workflow, CI links, exit-code caveats, and the stable/preview wording. Move the agent link near installation. | Every featured example works with the documented release. The docs accurately distinguish an exit-1 parser failure from a breaking result until the parser behavior changes. |
| 2 | Slim the README and establish a stable reference index, core pages, cross-cutting topics, and a preview area. Generate command facts from Commander. | Every public command has a link and release status. A first-time reader can find the right guide from the README. A reader on stable sees no preview-only options on stable pages. |
| 3 | Add the checks for generated parity, links and fragments, shell completion candidates, and packed CLI examples. Publish the stable and preview references. | A command or option change fails CI if it makes the generated docs stale. CI covers breaking, compatible, and operation-error outcomes and checks parser errors separately. |
| 4 | Improve the script-facing contract and add optional agent integrations when a consumer needs them. | A headless caller can tell which operations may prompt. It can parse supported outputs without filtering progress text. A documented skill or structured index can be discovered and used in a real host. |

The most valuable first pull request is the documentation correction, a shorter README, and a linked reference for `dump`, `validate`, `compare`, `document`, and `agents`. That gives people and agents a reliable entry point while the generated reference and publishing work proceed.
