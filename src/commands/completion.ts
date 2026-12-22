// Copyright 2026 Cisco Systems, Inc. and its affiliates
//
// SPDX-License-Identifier: Apache-2.0

/**
 * Completion command - Generate shell completion scripts
 */

import { Command } from 'commander';
import { CLI_MCPDESC_SELECTORS, MIGRATION_STEPS, OUTPUT_VERSION, selectorsForFormats } from '../lib/mcpdesc-target.js';

export function completionCommand(): Command {
  const cmd = new Command('completion');

  cmd
    .description('Generate shell completion script')
    .argument('[shell]', 'Shell type: bash, zsh, or fish (auto-detected if not specified)')
    .action((shell?: string) => {
      const detectedShell = shell || detectShell();
      
      if (!detectedShell) {
        console.error('Could not detect shell. Please specify: bash, zsh, or fish');
        console.error('Example: mcpcontract completion bash >> ~/.bashrc');
        process.exit(1);
      }

      const script = generateCompletionScript(detectedShell);
      console.log(script);
      
      if (!shell) {
        // Show installation instructions
        console.error('');
        console.error(`# To enable completion, add this to your shell config:`);
        if (detectedShell === 'bash') {
          console.error(`# echo 'eval "$(mcpcontract completion bash)"' >> ~/.bashrc`);
          console.error(`#`);
          console.error(`# Then reload your shell:`);
          console.error(`# source ~/.bashrc`);
          console.error(`# (or start a new terminal)`);
        } else if (detectedShell === 'zsh') {
                    console.error(`# mkdir -p ~/.zfunc`);
                    console.error(`# mcpcontract completion zsh > ~/.zfunc/_mcpcontract`);
                    console.error(`# Add fpath=(~/.zfunc $fpath) to ~/.zshrc before compinit.`);
                    console.error(`# If needed, add autoload -Uz compinit && compinit, then start a new shell.`);
        } else if (detectedShell === 'fish') {
          console.error(`# mcpcontract completion fish > ~/.config/fish/completions/mcpcontract.fish`);
          console.error(`#`);
          console.error(`# Fish will auto-load completions in new sessions`);
        }
      }
    });

  return cmd;
}

/**
 * Detect current shell
 */
function detectShell(): string | null {
  const shell = process.env.SHELL || '';
  
  if (shell.includes('bash')) return 'bash';
  if (shell.includes('zsh')) return 'zsh';
  if (shell.includes('fish')) return 'fish';
  
  return null;
}

/**
 * Generate completion script for the specified shell
 */
function generateCompletionScript(shell: string): string {
  const selectors = CLI_MCPDESC_SELECTORS.join(' ');
  const migrationSelectors = selectorsForFormats(MIGRATION_STEPS.values()).join(' ');
  const dumpSelectors = selectorsForFormats([OUTPUT_VERSION]).join(' ');
  if (shell === 'bash') {
    return `# mcpcontract completion for bash
_mcpcontract_completion() {
    local cur prev words cword
    
    # Try to use bash-completion's _init_completion if available
    if declare -F _init_completion >/dev/null 2>&1; then
        _init_completion
    else
        # Fallback for systems without bash-completion
        cur="\${COMP_WORDS[COMP_CWORD]}"
        prev="\${COMP_WORDS[COMP_CWORD-1]}"
        words=("\${COMP_WORDS[@]}")
        cword=\${COMP_CWORD}
    fi

    # Commands
    local commands="dump discover split convert project normalize migrate validate document diff breaking changelog compare completion rules agents"
    
    # If no command yet, complete commands
    if [[ \${cword} -eq 1 ]]; then
        COMPREPLY=( $(compgen -W "\${commands}" -- "\${cur}") )
        return
    fi

    local cmd=\${words[1]}
    
    # Handle enum value completion based on previous option
    case "\${prev}" in
        --transport|-t)
            COMPREPLY=( $(compgen -W "streamable-http sse stdio" -- "\${cur}") )
            return
            ;;
        --to-format)
            COMPREPLY=( $(compgen -W "mcpdesc" -- "\${cur}") )
            return
            ;;
        --to-version)
            if [[ "\${cmd}" == convert ]]; then
                COMPREPLY=( $(compgen -W "0.8.0 0.9.0" -- "\${cur}") )
            else
                COMPREPLY=()
            fi
            return
            ;;
        --format|-f)
            case "\${cmd}" in
                dump)
                    COMPREPLY=( $(compgen -W "json yaml markdown" -- "\${cur}") )
                    ;;
                validate)
                    COMPREPLY=( $(compgen -W "text json" -- "\${cur}") )
                    ;;
                changelog)
                    COMPREPLY=( $(compgen -W "release compact" -- "\${cur}") )
                    ;;
                compare)
                    COMPREPLY=( $(compgen -W "release compact" -- "\${cur}") )
                    ;;
                *)
                    COMPREPLY=( $(compgen -W "json yaml" -- "\${cur}") )
                    ;;
            esac
            return
            ;;
        --sort)
            COMPREPLY=( $(compgen -W "original alphabetical" -- "\${cur}") )
            return
            ;;
        --auth)
            COMPREPLY=( $(compgen -W "none auto oauth" -- "\${cur}") )
            return
            ;;
        --protocol)
            COMPREPLY=( $(compgen -W "legacy auto 2026-07-28" -- "\${cur}") )
            return
            ;;
        --protocol-version)
            COMPREPLY=( $(compgen -W "2024-11-05 2025-03-26 2025-06-18 2025-11-25 2026-07-28" -- "\${cur}") )
            return
            ;;
        --selector)
            if [[ "\${cmd}" == migrate ]]; then
                COMPREPLY=( $(compgen -W "${migrationSelectors}" -- "\${cur}") )
            elif [[ "\${cmd}" == dump ]]; then
                COMPREPLY=( $(compgen -W "${dumpSelectors}" -- "\${cur}") )
            else
                COMPREPLY=( $(compgen -W "${selectors}" -- "\${cur}") )
            fi
            return
            ;;
        --key-order)
            case "\${cmd}" in
                project)
                    COMPREPLY=( $(compgen -W "preserve document" -- "\${cur}") )
                    ;;
                normalize|migrate)
                    COMPREPLY=( $(compgen -W "document preserve sorted" -- "\${cur}") )
                    ;;
            esac
            return
            ;;
        --schema)
            COMPREPLY=( $(compgen -W "mcpdesc mcp-description diff diff-breaking dump-split" -- "\${cur}") )
            return
            ;;
        --type)
            COMPREPLY=( $(compgen -W "mcpdesc auto" -- "\${cur}") )
            return
            ;;
        --category)
            COMPREPLY=( $(compgen -W "tools prompts resources resourceTemplates serverInfo" -- "\${cur}") )
            return
            ;;
        --severity)
            COMPREPLY=( $(compgen -W "info major critical" -- "\${cur}") )
            return
            ;;
        --display)
            COMPREPLY=( $(compgen -W "short full" -- "\${cur}") )
            return
            ;;
        --template|-t)
            case "\${cmd}" in
                document)
                    COMPREPLY=( $(compgen -W "mcpdesc-documentation reference-documentation card-view" -- "\${cur}") )
                    ;;
                *)
                    compopt -o default
                    COMPREPLY=()
                    ;;
            esac
            return
            ;;
        --rendering|-r)
            COMPREPLY=( $(compgen -W "full reference" -- "\${cur}") )
            return
            ;;
        --markdown-engine)
            COMPREPLY=( $(compgen -W "marked markdown-it snarkdown" -- "\${cur}") )
            return
            ;;
    esac
    
    # Handle different cases based on current word
    case "\${cmd}" in
        rules)
            # Special handling for rules subcommands
            if [[ \${cword} -eq 2 ]]; then
                # Complete subcommands at position 2
                local subcommands="list list-catalogs show examples validate export"
                COMPREPLY=( $(compgen -W "\${subcommands}" -- "\${cur}") )
                return
            elif [[ \${cword} -gt 2 ]]; then
                # We have a subcommand, handle its options
                local subcmd=\${words[2]}
                if [[ "\${cur}" == --* ]]; then
                    # Show long options for subcommand
                    case "\${subcmd}" in
                        list)
                            local opts="--category --severity --breaking --rules --catalog --format --help"
                            COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                            ;;
                        list-catalogs)
                            local opts="--help"
                            COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                            ;;
                        show)
                            local opts="--rules --catalog --help"
                            COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                            ;;
                        examples)
                            local opts="--rules --catalog --variant --help"
                            COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                            ;;
                        validate)
                            local opts="--rules --catalog --help"
                            COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                            ;;
                        export)
                            local opts="--rules --catalog --format --output --summary --help"
                            COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                            ;;
                    esac
                elif [[ "\${cur}" == -* ]]; then
                    # Show short options
                    local opts="-h"
                    COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                else
                    # Show options without dash prefix
                    case "\${subcmd}" in
                        list)
                            local opts="--category --severity --breaking --rules --catalog --format --help"
                            COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                            ;;
                        show|examples)
                            # Use default completion for rule names
                            compopt -o default
                            COMPREPLY=()
                            ;;
                        *)
                            compopt -o default
                            COMPREPLY=()
                            ;;
                    esac
                fi
            fi
            ;;
        agents)
            # Special handling for agents command
            if [[ "\${prev}" == "--command" ]]; then
                local subcommands="dump discover split convert project normalize migrate validate diff breaking changelog compare document rules completion agents"
                COMPREPLY=( $(compgen -W "\${subcommands}" -- "\${cur}") )
            elif [[ "\${cur}" == -* ]]; then
                local opts="--command --workflows --all"
                COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
            else
                # Show options even without dash prefix
                local opts="--command --workflows --all"
                COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
            fi
            ;;
        *)
            # Standard command handling
            if [[ "\${cur}" == --* ]]; then
                # User typed --, show long options
                case "\${cmd}" in
                    discover)
                        local opts="-t --transport -u --url -H --header -f --format -o --output --evidence-dir --timeout -q --quiet -h --help"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    dump)
                        local opts="--wizard --config --mcp-server --server-name --transport --url --header --command --args --env --output --format --compact --quiet --verbose --protocol --auth --oauth-scope --oauth-resource --oauth-callback-port --oauth-callback-url --oauth-client-id --oauth-client-secret --oauth-client-secret-file --info --report --report-capture --protocol-wire-report --skip-cors-check --cors-origin --page-size --ping --omit-schema --selector --help"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    split)
                        local opts="--config --output-dir --format --pretty --no-pretty --dry-run --validate --selector --quiet --help"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    convert)
                        local opts="--to-format --to-version --selector --output --format --compact --quiet --guide --help"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    project)
                        local opts="--view --selector --protocol-version --kind --identifier --key-order --format --output --compact --quiet --help"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    normalize)
                        local opts="--selector --format --key-order --output --quiet --help"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    migrate)
                        local opts="--selector --fixes --output --report --patch --format --key-order --compact --quiet --help"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    validate)
                        local opts="--schema --selector --strict --format --output --show-compatibility --display --help"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    document)
                        local opts="--template --rendering --protocol-version --selector --output --type --list --show-extraction-details --markdown-engine --quiet --help"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    diff)
                        local opts="--from --to --protocol-version --selector --output --detect-renames --quiet --help"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    breaking)
                        local opts="--diff --rules --output --suggest-version --quiet --help"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    changelog)
                        local opts="--diff --output --format --template --omit-zeros --sort --show-diff-reasoning --quiet --help"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    compare)
                        local opts="--from --to --protocol-version --selector --output --rules --format --suggest-version --exit-zero --quiet --emit-diff --emit-breaking --help"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    completion)
                        # Completion command takes shell type as argument
                        local shells="bash zsh fish"
                        COMPREPLY=( $(compgen -W "\${shells}" -- "\${cur}") )
                        ;;
                esac
            elif [[ "\${cur}" == -* ]]; then
                # User typed -, show short options
                case "\${cmd}" in
                    dump)
                        local opts="-w -c -s -n -t -u -H -o -f -i -q -v -h"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    split)
                        local opts="-h"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    convert)
                        local opts="-o -f -q -h"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    validate)
                        local opts="-f -o -h"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    document)
                        local opts="-t -r -o -q -h"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    diff)
                        local opts="-h"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    breaking)
                        local opts="-h"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    changelog)
                        local opts="-h"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    compare)
                        local opts="-h"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                    completion)
                        local opts="-h"
                        COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                        ;;
                esac
            else
                # No dash prefix - provide file completion or other context-specific completions
                case "\${cmd}" in
                    split|convert|project|migrate|document|validate)
                        # These commands take file arguments - use file completion
                        compopt -o default
                        COMPREPLY=()
                        ;;
                    completion)
                        # Completion command takes shell type as argument
                        local shells="bash zsh fish"
                        COMPREPLY=( $(compgen -W "\${shells}" -- "\${cur}") )
                        ;;
                    *)
                        # Other commands show options to improve discoverability
                        case "\${cmd}" in
                            discover)
                                local opts="-t --transport -u --url -H --header -f --format -o --output --evidence-dir --timeout -q --quiet -h --help"
                                COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                                ;;
                            dump)
                                local opts="--wizard --config --mcp-server --server-name --transport --url --header --command --args --env --output --format --compact --quiet --verbose --protocol --auth --oauth-scope --oauth-resource --oauth-callback-port --oauth-callback-url --oauth-client-id --oauth-client-secret --oauth-client-secret-file --info --report --report-capture --protocol-wire-report --skip-cors-check --cors-origin --page-size --ping --omit-schema --selector --help"
                                COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                                ;;
                            diff)
                                local opts="--from --to --protocol-version --selector --output --detect-renames --quiet --help"
                                COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                                ;;
                            breaking)
                                local opts="--diff --rules --output --suggest-version --quiet --help"
                                COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                                ;;
                            changelog)
                                local opts="--diff --output --format --template --omit-zeros --sort --show-diff-reasoning --quiet --help"
                                COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                                ;;
                            compare)
                                local opts="--from --to --protocol-version --selector --output --rules --format --suggest-version --exit-zero --quiet --emit-diff --emit-breaking --help"
                                COMPREPLY=( $(compgen -W "\${opts}" -- "\${cur}") )
                                ;;
                            *)
                                # Use standard completion (files/directories)
                                compopt -o default
                                COMPREPLY=()
                                ;;
                        esac
                        ;;
                esac
            fi
            ;;
    esac
}

complete -F _mcpcontract_completion mcpcontract
`;
  } else if (shell === 'zsh') {
    return `# mcpcontract completion for zsh
#compdef mcpcontract

_mcp_contract() {
    local -a commands
    commands=(
        'dump:Export the observed MCP server surface as an MCP Description'
        'discover:Inspect public connection and authorization metadata'
        'split:Split large MCP description into focused subsets'
        'convert:Show historical CLI conversion guidance'
        'project:Create an effective view or native MCP value'
        'normalize:Normalize MCP Description key order and serialization'
        'migrate:Convert MCP Description versions with explicit fixes'
        'validate:Validate files against MCP schemas'
        'document:Generate human-readable documentation'
        'diff:Compare MCP descriptions and detect changes'
        'breaking:Analyze breaking changes'
        'changelog:Generate changelog between versions'
        'compare:Human-readable comparison report in one step'
        'completion:Generate shell completion script'
        'rules:Browse and explore rules catalog'
        'agents:Agent-optimized help (for Copilot, Claude, etc.)'
    )

    local curcontext="\$curcontext" state line
    typeset -A opt_args

    _arguments -C \\
        '1: :->command' \\
        '*:: :->args'

    case \$state in
        command)
            _describe 'command' commands
            ;;
        args)
            case \$line[1] in
                discover)
                    _arguments \
                        '(-t --transport)'{-t,--transport}'[Transport type]:type:(streamable-http sse)' \
                        '(-u --url)'{-u,--url}'[Server URL]:url:' \
                        '*'{-H,--header}'[HTTP header (repeatable)]:header:' \
                        '(-f --format)'{-f,--format}'[Report format]:format:(text json yaml markdown)' \
                        '(-o --output)'{-o,--output}'[Report output]:file:_files' \
                        '--evidence-dir[Evidence directory]:dir:_directories' \
                        '--timeout[Per-request timeout]:milliseconds:' \
                        '(-q --quiet)'{-q,--quiet}'[Suppress report written status]' \
                        '(-h --help)'{-h,--help}'[Show help]' \
                    ;;
                dump)
                    _arguments \\
                        '(-w --wizard)'{-w,--wizard}'[Launch interactive wizard]' \\
                        '(-c --config)'{-c,--config}'[Path to config file]:file:_files' \\
                        '(-s --mcp-server)'{-s,--mcp-server}'[Select server]:server:' \\
                        '(-n --server-name)'{-n,--server-name}'[Server name]:name:' \\
                        '(-t --transport)'{-t,--transport}'[Transport type]:type:(streamable-http sse stdio)' \\
                        '(-u --url)'{-u,--url}'[Server URL]:url:' \\
                        '*'{-H,--header}'[HTTP header (repeatable)]:header:' \\
                        '--command[Command to execute]:command:_command_names' \\
                        '--args[Command arguments]:args:' \\
                        '--env[Environment variables]:env:' \\
                        '(-o --output)'{-o,--output}'[Output file]:file:_files' \\
                        '(-f --format)'{-f,--format}'[Output format]:format:(json yaml markdown)' \\
                        '--compact[Compact JSON output]' \\
                        '(-q --quiet)'{-q,--quiet}'[Suppress messages]' \\
                        '(-v --verbose)'{-v,--verbose}'[Verbose output]' \\
                        '--protocol[MCP protocol mode]:mode:(legacy auto 2026-07-28)' \
                        '--skip-cors-check[Skip CORS detection]' \\
                        '--cors-origin[CORS preflight origin]:origin:' \\
                        '--page-size[Page size for pagination testing]:number:' \
                        '--ping[Probe ping support for legacy MCP eras]' \
                        '--omit-schema[Leave $schema out of the output]' \
                        '--selector[Output rule selector]:selector:(${dumpSelectors})' \\
                        '--auth[Authentication mode]:mode:(none auto oauth)' \\
                        '--oauth-scope[Exact OAuth scope to request (repeatable)]:scope:' \\
                        '--oauth-resource[Override OAuth resource value]:uri:' \\
                        '--oauth-callback-port[OAuth callback port (default 6274)]:port:' \\
                        '--oauth-callback-url[Override OAuth redirect URI (default path /oauth/callback)]:url:' \\
                        '--oauth-client-id[OAuth client id]:id:' \\
                        '--oauth-client-secret[OAuth client secret]:secret:' \\
                        '--oauth-client-secret-file[File containing the OAuth client secret]:file:_files' \\
                        '(-i --info)'{-i,--info}'[Enrichment info file]:file:_files' \\
                        '--report[Dump diagnostics report]:file:_files' \\
                        '--report-capture[Include sensitive captured declarations]' \\
                        '--protocol-wire-report[Sensitive JSON-RPC message report]:file:_files' \\
                        '(-h --help)'{-h,--help}'[Show help]' \\
                        '*:file:_files'
                    ;;
                split)
                    _arguments \\
                        '1:MCP description file:_files' \\
                        '--config[Split configuration file]:file:_files' \\
                        '--selector[MCP Description selector]:selector:(${selectors})' \\
                        '--output-dir[Output directory]:directory:_files -/' \\
                        '(-f --format)'{-f,--format}'[Output format]:format:(json yaml)' \\
                        '--pretty[Pretty print JSON]' \\
                        '--no-pretty[Compact JSON output]' \\
                        '--dry-run[Preview without writing files]' \\
                        '--validate[Validate output dumps]' \\
                        '--quiet[Suppress messages]' \\
                        '(-h --help)'{-h,--help}'[Show help]'
                    ;;
                convert)
                    _arguments \\
                        '1:Input file:_files' \\
                        '--to-format[Target format]:format:(mcpdesc)' \\
                        '--to-version[Output MCP Description format]:version:(0.8.0 0.9.0)' \\
                        '--selector[Output rule selector]:selector:(${selectors})' \\
                        '(-o --output)'{-o,--output}'[Output file]:file:_files' \\
                        '(-f --format)'{-f,--format}'[Serialization format]:format:(json yaml)' \\
                        '--compact[Compact JSON output]' \\
                        '(-q --quiet)'{-q,--quiet}'[Suppress messages]' \\
                        '--guide[Print conversion guide for AI assistants]' \\
                        '(-h --help)'{-h,--help}'[Show help]'
                    ;;
                project)
                    _arguments \\
                        '1:Input MCP Description:_files' \\
                        '--view[Projection mode]:mode:(effective native)' \\
                        '--selector[MCP Description selector]:selector:(${selectors})' \\
                        '--protocol-version[MCP protocol version]:version:(2024-11-05 2025-03-26 2025-06-18 2025-11-25 2026-07-28)' \\
                        '--kind[Native MCP declaration kind]:kind:(tool resource resourceTemplate prompt)' \\
                        '--identifier[Native MCP identifier]:identifier:' \\
                        '--key-order[Native output key order]:order:(preserve document)' \\
                        '(-f --format)'{-f,--format}'[Serialization format]:format:(json yaml)' \\
                        '(-o --output)'{-o,--output}'[Output file]:file:_files' \\
                        '--compact[Compact JSON output]' \\
                        '--quiet[Suppress status messages]' \\
                        '(-h --help)'{-h,--help}'[Show help]'
                    ;;
                normalize)
                    _arguments \\
                        '1:Input MCP Description:_files' \\
                        '--selector[MCP Description selector]:selector:(${selectors})' \\
                        '--format[Output serialization]:format:(json yaml)' \\
                        '--key-order[Key order]:order:(document preserve sorted)' \\
                        '(-o --output)'{-o,--output}'[Output file]:file:_files' \\
                        '--quiet[Suppress status messages]' \\
                        '(-h --help)'{-h,--help}'[Show help]'
                    ;;
                migrate)
                    _arguments \\
                        '1:Input MCP Description:_files' \\
                        '--selector[Destination rule selector]:selector:(${migrationSelectors})' \\
                        '--fixes[Explicit fixes file]:file:_files' \\
                        '(-o --output)'{-o,--output}'[Converted document]:file:_files' \\
                        '--report[Conversion report]:file:_files' \\
                        '--patch[JSON Patch output]:file:_files' \\
                        '(-f --format)'{-f,--format}'[Output format]:format:(json yaml)' \\
                        '--key-order[Key order]:order:(preserve document sorted)' \\
                        '--compact[Compact JSON output]' \\
                        '(-q --quiet)'{-q,--quiet}'[Suppress status messages]' \\
                        '(-h --help)'{-h,--help}'[Show help]'
                    ;;
                validate)
                    _arguments \\
                        '1:file:_files' \\
                        '--selector[Validation selector]:selector:(${selectors})' \\
                        '--schema[Schema type]:type:(mcpdesc mcp-description diff diff-breaking dump-split)' \\
                        '--strict[Treat warnings as errors]' \\
                        '(-f --format)'{-f,--format}'[Output format]:format:(text json)' \\
                        '(-o --output)'{-o,--output}'[Output file]:file:_files' \\
                        '--show-compatibility[Show installed CLI compatibility or release history]' \\
                        '--display[Compatibility mode]:mode:(short full)' \\
                        '(-h --help)'{-h,--help}'[Show help]' \\
                        '*:file:_files'
                    ;;
                document)
                    _arguments \\
                        '1:file:_files' \\
                        '--selector[MCP Description selector]:selector:(${selectors})' \\
                        '(-t --template)'{-t,--template}'[Template name]:template:(mcpdesc-documentation reference-documentation card-view)' \\
                        '(-r --rendering)'{-r,--rendering}'[Rendering mode]:mode:(full reference)' \\
                        '--protocol-version[Effective MCP protocol view]:version:(2024-11-05 2025-03-26 2025-06-18 2025-11-25 2026-07-28)' \
                        '(-o --output)'{-o,--output}'[Output file]:file:_files' \\
                        '--type[Input type]:type:(mcpdesc auto)' \\
                        '--list[List templates]' \\
                        '--show-extraction-details[Show session, CORS, and extraction info]' \\
                        '--markdown-engine[Markdown engine for HTML templates]:engine:(marked markdown-it snarkdown)' \\
                        '(-q --quiet)'{-q,--quiet}'[Suppress messages]' \\
                        '(-h --help)'{-h,--help}'[Show help]' \\
                        '*:file:_files'
                    ;;
                diff)
                    _arguments \\
                        '--from[Source MCP description]:file:_files' \\
                        '--selector[MCP Description selector]:selector:(${selectors})' \\
                        '--to[Target MCP description]:file:_files' \\
                        '--protocol-version[Effective MCP protocol view]:version:(2024-11-05 2025-03-26 2025-06-18 2025-11-25 2026-07-28)' \
                        '--output[Output file]:file:_files' \\
                        '--detect-renames[Rename detection (not yet implemented)]' \\
                        '--quiet[Suppress output]' \\
                        '(-h --help)'{-h,--help}'[Show help]' \\
                        '*:file:_files'
                    ;;
                breaking)
                    _arguments \\
                        '--diff[Diff file]:file:_files' \\
                        '--rules[Rules file]:file:_files' \\
                        '--output[Output file]:file:_files' \\
                        '--suggest-version[Display semantic versioning recommendation]' \\
                        '--quiet[Suppress output]' \\
                        '(-h --help)'{-h,--help}'[Show help]' \\
                        '*:file:_files'
                    ;;
                changelog)
                    _arguments \\
                        '--diff[Diff or annotated diff file]:file:_files' \\
                        '--output[Changelog output file]:file:_files' \\
                        '--format[Template format]:format:(release compact)' \\
                        '--template[Custom template file]:file:_files' \\
                        '--omit-zeros[Hide categories with 0 entries]' \\
                        '--sort[Sort order]:order:(original alphabetical)' \\
                        '--show-diff-reasoning[Show impact badges and rationale]' \\
                        '--quiet[Suppress output]' \\
                        '(-h --help)'{-h,--help}'[Show help]' \\
                        '*:file:_files'
                    ;;
                compare)
                    _arguments \\
                        '--from[Source MCP description]:file:_files' \\
                        '--selector[MCP Description selector]:selector:(${selectors})' \\
                        '--to[Target MCP description]:file:_files' \\
                        '--protocol-version[Effective MCP protocol view]:version:(2024-11-05 2025-03-26 2025-06-18 2025-11-25 2026-07-28)' \
                        '--output[Changelog output file]:file:_files' \\
                        '--rules[Custom rules file]:file:_files' \\
                        '--format[Changelog format]:format:(release compact)' \\
                        '--suggest-version[Include semver recommendation]' \\
                        '--exit-zero[Always exit 0 on success]' \\
                        '--quiet[Suppress stderr report]' \\
                        '--emit-diff[Persist raw structural diff]:file:_files' \\
                        '--emit-breaking[Persist annotated diff]:file:_files' \\
                        '(-h --help)'{-h,--help}'[Show help]' \\
                        '*:file:_files'
                    ;;
                completion)
                    _arguments \\
                        '1:shell:(bash zsh fish)' \\
                        '(-h --help)'{-h,--help}'[Show help]'
                    ;;
                rules)
                    local -a subcommands
                    subcommands=(
                        'list:List all rules in the catalog'
                        'list-catalogs:Discover available catalogs'
                        'show:Show detailed documentation for a rule'
                        'examples:Show pass/fail examples for a rule'
                        'validate:Validate catalog completeness'
                        'export:Export catalog as JSON or Markdown'
                    )
                    _arguments \\
                        '1: :->subcommand' \\
                        '*:: :->args'
                    case $state in
                        subcommand)
                            _describe 'subcommand' subcommands
                            ;;
                        args)
                            case $line[1] in
                                list)
                                    _arguments \\
                                        '--category[Filter by category]:category:(tools prompts resources resourceTemplates serverInfo)' \\
                                        '--severity[Filter by severity]:severity:(info major critical)' \\
                                        '--breaking[Show only breaking rules]' \\
                                        '--rules[Custom rules file]:file:_files' \\
                                        '--catalog[Custom catalog directory]:directory:_directories' \\
                                        '--format[Output format]:format:(table json)' \\
                                        '(-h --help)'{-h,--help}'[Show help]'
                                    ;;
                                list-catalogs)
                                    _arguments \\
                                        '(-h --help)'{-h,--help}'[Show help]'
                                    ;;
                                show)
                                    _arguments \\
                                        '1:rule:' \\
                                        '--rules[Custom rules file]:file:_files' \\
                                        '--catalog[Custom catalog directory]:directory:_directories' \\
                                        '(-h --help)'{-h,--help}'[Show help]'
                                    ;;
                                examples)
                                    _arguments \\
                                        '1:rule:' \\
                                        '--rules[Custom rules file]:file:_files' \\
                                        '--catalog[Custom catalog directory]:directory:_directories' \\
                                        '--variant[Show specific variant]:variant:' \\
                                        '(-h --help)'{-h,--help}'[Show help]'
                                    ;;
                                validate)
                                    _arguments \\
                                        '--rules[Custom rules file]:file:_files' \\
                                        '--catalog[Custom catalog directory]:directory:_directories' \\
                                        '(-h --help)'{-h,--help}'[Show help]'
                                    ;;
                                export)
                                    _arguments \\
                                        '--rules[Custom rules file]:file:_files' \\
                                        '--catalog[Custom catalog directory]:directory:_directories' \\
                                        '--format[Output format]:format:(json markdown)' \\
                                        '--output[Output file]:file:_files' \\
                                        '--summary[Export summary without examples]' \\
                                        '(-h --help)'{-h,--help}'[Show help]'
                                    ;;
                            esac
                            ;;
                    esac
                    ;;
                agents)
                    _arguments \
                        '--command[Get help for specific command]:command:(dump discover split convert project normalize migrate validate diff breaking changelog compare document rules completion agents)' \
                        '--workflows[Show all end-to-end workflows]' \
                        '--all[Output all commands in single document]'
                    ;;
                *)
                    _files
                    ;;
            esac
            ;;
    esac
}

_mcp_contract
`;
  } else if (shell === 'fish') {
    return `# mcpcontract completion for fish

# Commands
complete -c mcpcontract -f -n "__fish_use_subcommand" -a "dump" -d "Export the observed MCP server surface as an MCP Description"
complete -c mcpcontract -f -n "__fish_use_subcommand" -a "discover" -d "Inspect public connection and authorization metadata"
complete -c mcpcontract -n "__fish_use_subcommand" -a "split" -d "Split large MCP description into focused subsets"
complete -c mcpcontract -n "__fish_use_subcommand" -a "convert" -d "Show historical CLI conversion guidance"
complete -c mcpcontract -f -n "__fish_use_subcommand" -a "project" -d "Project an effective view or native MCP value"
complete -c mcpcontract -f -n "__fish_use_subcommand" -a "normalize" -d "Normalize MCP Description key order and serialization"
complete -c mcpcontract -f -n "__fish_use_subcommand" -a "migrate" -d "Convert MCP Description versions with explicit fixes"
complete -c mcpcontract -n "__fish_use_subcommand" -a "validate" -d "Validate files against MCP schemas"
complete -c mcpcontract -n "__fish_use_subcommand" -a "document" -d "Generate human-readable documentation"
complete -c mcpcontract -f -n "__fish_use_subcommand" -a "diff" -d "Compare MCP descriptions and detect changes"
complete -c mcpcontract -f -n "__fish_use_subcommand" -a "breaking" -d "Analyze breaking changes"
complete -c mcpcontract -f -n "__fish_use_subcommand" -a "changelog" -d "Generate changelog between versions"
complete -c mcpcontract -f -n "__fish_use_subcommand" -a "compare" -d "Human-readable comparison report in one step"
complete -c mcpcontract -f -n "__fish_use_subcommand" -a "completion" -d "Generate shell completion script"
complete -c mcpcontract -f -n "__fish_use_subcommand" -a "rules" -d "Browse and explore rules catalog"
complete -c mcpcontract -f -n "__fish_use_subcommand" -a "agents" -d "Agent-optimized help (for Copilot, Claude, etc.)"

# dump command options
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -s w -l wizard -d "Launch interactive wizard"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -s c -l config -d "Path to config file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -s s -l mcp-server -d "Select server"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -s n -l server-name -d "Server name"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -s t -l transport -d "Transport type" -a "streamable-http sse stdio"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -s u -l url -d "Server URL"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -s H -l header -d "HTTP header (repeatable)"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l command -d "Command to execute"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l args -d "Command arguments"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l env -d "Environment variables"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -s o -l output -d "Output file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -s f -l format -d "Output format" -a "json yaml markdown"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l compact -d "Compact JSON output"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -s q -l quiet -d "Suppress messages"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -s v -l verbose -d "Verbose output"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l protocol -d "MCP protocol mode" -a "legacy auto 2026-07-28"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l skip-cors-check -d "Skip CORS detection"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l cors-origin -d "CORS preflight origin"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l page-size -d "Page size for pagination testing"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l ping -d "Probe ping support for legacy MCP eras"
complete -c mcpcontract -n "__fish_seen_subcommand_from discover" -s t -l transport -d "Transport type" -a "streamable-http http sse"
complete -c mcpcontract -n "__fish_seen_subcommand_from discover" -s u -l url -d "MCP server URL"
complete -c mcpcontract -n "__fish_seen_subcommand_from discover" -s H -l header -d "HTTP header"
complete -c mcpcontract -n "__fish_seen_subcommand_from discover" -s f -l format -d "Report format" -a "text json yaml markdown"
complete -c mcpcontract -n "__fish_seen_subcommand_from discover" -s o -l output -d "Report output file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from discover" -l evidence-dir -d "Evidence directory" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from discover" -l timeout -d "Per-request timeout"
complete -c mcpcontract -n "__fish_seen_subcommand_from discover" -s q -l quiet -d "Suppress report written status"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l omit-schema -d "Leave the schema reference out of the output"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l selector -d "Output rule selector" -a "${dumpSelectors}"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l auth -d "Authentication mode" -a "none auto oauth"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l oauth-scope -d "Exact OAuth scope to request (repeatable)"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l oauth-resource -d "Override OAuth resource value"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l oauth-callback-port -d "OAuth callback port (default 6274)"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l oauth-callback-url -d "Override OAuth redirect URI (default path /oauth/callback)"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l oauth-client-id -d "OAuth client id"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l oauth-client-secret -d "OAuth client secret"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l oauth-client-secret-file -d "File containing the OAuth client secret" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -s i -l info -d "Enrichment info file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l report -d "Dump diagnostics report" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l report-capture -d "Include sensitive captured declarations"
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -l protocol-wire-report -d "Sensitive JSON-RPC message report" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from dump" -s h -l help -d "Show help"

# split command options
complete -c mcpcontract -n "__fish_seen_subcommand_from split" -l config -d "Split configuration file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from split" -l selector -d "MCP Description selector" -a "${selectors}"
complete -c mcpcontract -n "__fish_seen_subcommand_from split" -l output-dir -d "Output directory" -a "(__fish_complete_directories)"
complete -c mcpcontract -n "__fish_seen_subcommand_from split" -s f -l format -d "Output format" -a "json yaml"
complete -c mcpcontract -n "__fish_seen_subcommand_from split" -l pretty -d "Pretty print JSON"
complete -c mcpcontract -n "__fish_seen_subcommand_from split" -l no-pretty -d "Compact JSON output"
complete -c mcpcontract -n "__fish_seen_subcommand_from split" -l dry-run -d "Preview without writing files"
complete -c mcpcontract -n "__fish_seen_subcommand_from split" -l validate -d "Validate output dumps"
complete -c mcpcontract -n "__fish_seen_subcommand_from split" -l quiet -d "Suppress messages"
complete -c mcpcontract -n "__fish_seen_subcommand_from split" -s h -l help -d "Show help"

# convert command options
complete -c mcpcontract -n "__fish_seen_subcommand_from convert" -l to-format -d "Target format" -a "mcpdesc"
complete -c mcpcontract -n "__fish_seen_subcommand_from convert" -l to-version -d "Output MCP Description format" -a "0.8.0 0.9.0"
complete -c mcpcontract -n "__fish_seen_subcommand_from convert" -l selector -d "Output rule selector" -a "${selectors}"
complete -c mcpcontract -n "__fish_seen_subcommand_from convert" -s o -l output -d "Output file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from convert" -s f -l format -d "Serialization format" -a "json yaml"
complete -c mcpcontract -n "__fish_seen_subcommand_from convert" -l compact -d "Compact JSON output"
complete -c mcpcontract -n "__fish_seen_subcommand_from convert" -s q -l quiet -d "Suppress messages"
complete -c mcpcontract -n "__fish_seen_subcommand_from convert" -l guide -d "Print conversion guide for AI assistants"
complete -c mcpcontract -n "__fish_seen_subcommand_from convert" -s h -l help -d "Show help"

# project command options
complete -c mcpcontract -n "__fish_seen_subcommand_from project" -l view -d "Projection mode" -a "effective native"
complete -c mcpcontract -n "__fish_seen_subcommand_from project" -l selector -d "MCP Description selector" -a "${selectors}"
complete -c mcpcontract -n "__fish_seen_subcommand_from project" -l protocol-version -d "MCP protocol version" -a "2024-11-05 2025-03-26 2025-06-18 2025-11-25 2026-07-28"
complete -c mcpcontract -n "__fish_seen_subcommand_from project" -l kind -d "Native declaration kind" -a "tool resource resourceTemplate prompt"
complete -c mcpcontract -n "__fish_seen_subcommand_from project" -l identifier -d "Native declaration identifier"
complete -c mcpcontract -n "__fish_seen_subcommand_from project" -l key-order -d "Native output key order" -a "preserve document"
complete -c mcpcontract -n "__fish_seen_subcommand_from project" -l format -d "Output format" -a "json yaml"
complete -c mcpcontract -n "__fish_seen_subcommand_from project" -l output -d "Output file" -F

# normalize command options
complete -c mcpcontract -n "__fish_seen_subcommand_from normalize" -l selector -d "MCP Description selector" -a "${selectors}"
complete -c mcpcontract -n "__fish_seen_subcommand_from normalize" -l format -d "Output serialization" -a "json yaml"
complete -c mcpcontract -n "__fish_seen_subcommand_from normalize" -l key-order -d "Key order" -a "document preserve sorted"
complete -c mcpcontract -n "__fish_seen_subcommand_from normalize" -l output -d "Output file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from normalize" -l quiet -d "Suppress status messages"

# migrate command options
complete -c mcpcontract -n "__fish_seen_subcommand_from migrate" -l selector -d "Destination rule selector" -a "${migrationSelectors}"
complete -c mcpcontract -n "__fish_seen_subcommand_from migrate" -l fixes -d "Explicit fixes file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from migrate" -l output -d "Converted document output" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from migrate" -l report -d "Conversion report" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from migrate" -l patch -d "JSON Patch output" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from migrate" -s f -l format -d "Output format" -a "json yaml"
complete -c mcpcontract -n "__fish_seen_subcommand_from migrate" -l key-order -d "Key order" -a "preserve document sorted"
complete -c mcpcontract -n "__fish_seen_subcommand_from migrate" -l compact -d "Compact JSON output"
complete -c mcpcontract -n "__fish_seen_subcommand_from migrate" -s q -l quiet -d "Suppress status messages"

# validate command options
complete -c mcpcontract -n "__fish_seen_subcommand_from validate" -l schema -d "Schema type" -a "mcpdesc mcp-description diff diff-breaking dump-split"
complete -c mcpcontract -n "__fish_seen_subcommand_from validate" -l selector -d "MCP Description selector" -a "${selectors}"
complete -c mcpcontract -n "__fish_seen_subcommand_from validate" -l strict -d "Treat warnings as errors"
complete -c mcpcontract -n "__fish_seen_subcommand_from validate" -s f -l format -d "Output format" -a "text json"
complete -c mcpcontract -n "__fish_seen_subcommand_from validate" -s o -l output -d "Output file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from validate" -l show-compatibility -d "Show installed CLI compatibility or release history"
complete -c mcpcontract -n "__fish_seen_subcommand_from validate" -l display -d "Compatibility mode" -a "short full"
complete -c mcpcontract -n "__fish_seen_subcommand_from validate" -s h -l help -d "Show help"

# document command options
complete -c mcpcontract -n "__fish_seen_subcommand_from document" -s t -l template -d "Template name" -a "mcpdesc-documentation reference-documentation card-view"
complete -c mcpcontract -n "__fish_seen_subcommand_from document" -s r -l rendering -d "Rendering mode" -a "full reference"
complete -c mcpcontract -n "__fish_seen_subcommand_from document" -l protocol-version -d "Effective MCP protocol view" -a "2024-11-05 2025-03-26 2025-06-18 2025-11-25 2026-07-28"
complete -c mcpcontract -n "__fish_seen_subcommand_from document" -l selector -d "MCP Description selector" -a "${selectors}"
complete -c mcpcontract -n "__fish_seen_subcommand_from document" -s o -l output -d "Output file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from document" -l type -d "Input type" -a "mcpdesc auto"
complete -c mcpcontract -n "__fish_seen_subcommand_from document" -l list -d "List templates"
complete -c mcpcontract -n "__fish_seen_subcommand_from document" -l show-extraction-details -d "Show session, CORS, and extraction info"
complete -c mcpcontract -n "__fish_seen_subcommand_from document" -l markdown-engine -d "Markdown engine for HTML templates" -a "marked markdown-it snarkdown"
complete -c mcpcontract -n "__fish_seen_subcommand_from document" -s q -l quiet -d "Suppress messages"
complete -c mcpcontract -n "__fish_seen_subcommand_from document" -s h -l help -d "Show help"

# diff command options
complete -c mcpcontract -n "__fish_seen_subcommand_from diff" -l from -d "Source MCP description" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from diff" -l to -d "Target MCP description" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from diff" -l protocol-version -d "Effective MCP protocol view" -a "2024-11-05 2025-03-26 2025-06-18 2025-11-25 2026-07-28"
complete -c mcpcontract -n "__fish_seen_subcommand_from diff" -l selector -d "MCP Description selector" -a "${selectors}"
complete -c mcpcontract -n "__fish_seen_subcommand_from diff" -l output -d "Output file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from diff" -l detect-renames -d "Rename detection (not yet implemented)"
complete -c mcpcontract -n "__fish_seen_subcommand_from diff" -l quiet -d "Suppress output"
complete -c mcpcontract -n "__fish_seen_subcommand_from diff" -s h -l help -d "Show help"

# breaking command options
complete -c mcpcontract -n "__fish_seen_subcommand_from breaking" -l diff -d "Diff file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from breaking" -l rules -d "Rules file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from breaking" -l output -d "Output file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from breaking" -l suggest-version -d "Display semantic versioning recommendation"
complete -c mcpcontract -n "__fish_seen_subcommand_from breaking" -l quiet -d "Suppress output"
complete -c mcpcontract -n "__fish_seen_subcommand_from breaking" -s h -l help -d "Show help"

# changelog command options
complete -c mcpcontract -n "__fish_seen_subcommand_from changelog" -l diff -d "Diff or annotated diff file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from changelog" -l output -d "Changelog output file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from changelog" -l format -d "Template format" -a "release compact"
complete -c mcpcontract -n "__fish_seen_subcommand_from changelog" -l template -d "Custom template file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from changelog" -l omit-zeros -d "Hide categories with 0 entries"
complete -c mcpcontract -n "__fish_seen_subcommand_from changelog" -l sort -d "Sort order" -a "original alphabetical"
complete -c mcpcontract -n "__fish_seen_subcommand_from changelog" -l show-diff-reasoning -d "Show impact badges and rationale"
complete -c mcpcontract -n "__fish_seen_subcommand_from changelog" -l quiet -d "Suppress output"
complete -c mcpcontract -n "__fish_seen_subcommand_from changelog" -s h -l help -d "Show help"

# compare command options
complete -c mcpcontract -n "__fish_seen_subcommand_from compare" -l from -d "Source MCP description" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from compare" -l to -d "Target MCP description" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from compare" -l protocol-version -d "Effective MCP protocol view" -a "2024-11-05 2025-03-26 2025-06-18 2025-11-25 2026-07-28"
complete -c mcpcontract -n "__fish_seen_subcommand_from compare" -l selector -d "MCP Description selector" -a "${selectors}"
complete -c mcpcontract -n "__fish_seen_subcommand_from compare" -l output -d "Changelog output file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from compare" -l rules -d "Custom rules file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from compare" -l format -d "Changelog format" -a "release compact"
complete -c mcpcontract -n "__fish_seen_subcommand_from compare" -l suggest-version -d "Include semver recommendation"
complete -c mcpcontract -n "__fish_seen_subcommand_from compare" -l exit-zero -d "Always exit 0 on success"
complete -c mcpcontract -n "__fish_seen_subcommand_from compare" -l quiet -d "Suppress stderr report"
complete -c mcpcontract -n "__fish_seen_subcommand_from compare" -l emit-diff -d "Persist raw structural diff" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from compare" -l emit-breaking -d "Persist annotated diff" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from compare" -s h -l help -d "Show help"

# completion command
complete -c mcpcontract -n "__fish_seen_subcommand_from completion" -a "bash zsh fish" -d "Shell type"
complete -c mcpcontract -n "__fish_seen_subcommand_from completion" -s h -l help -d "Show help"

# rules command subcommands
complete -c mcpcontract -f -n "__fish_seen_subcommand_from rules" -a "list" -d "List all rules in the catalog"
complete -c mcpcontract -f -n "__fish_seen_subcommand_from rules" -a "list-catalogs" -d "Discover available catalogs"
complete -c mcpcontract -f -n "__fish_seen_subcommand_from rules" -a "show" -d "Show detailed documentation for a rule"
complete -c mcpcontract -f -n "__fish_seen_subcommand_from rules" -a "examples" -d "Show pass/fail examples for a rule"
complete -c mcpcontract -f -n "__fish_seen_subcommand_from rules" -a "validate" -d "Validate catalog completeness"
complete -c mcpcontract -f -n "__fish_seen_subcommand_from rules" -a "export" -d "Export catalog as JSON or Markdown"

# rules list options
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from list" -l category -d "Filter by category" -a "tools prompts resources resourceTemplates serverInfo"
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from list" -l severity -d "Filter by severity" -a "info major critical"
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from list" -l breaking -d "Show only breaking rules"
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from list" -l rules -d "Custom rules file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from list" -l catalog -d "Custom catalog directory" -a "(__fish_complete_directories)"
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from list" -l format -d "Output format" -a "table json"
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from list" -s h -l help -d "Show help"

# rules list-catalogs options
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from list-catalogs" -s h -l help -d "Show help"

# rules show options
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from show" -l rules -d "Custom rules file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from show" -l catalog -d "Custom catalog directory" -a "(__fish_complete_directories)"
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from show" -s h -l help -d "Show help"

# rules examples options
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from examples" -l rules -d "Custom rules file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from examples" -l catalog -d "Custom catalog directory" -a "(__fish_complete_directories)"
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from examples" -l variant -d "Show specific variant"
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from examples" -s h -l help -d "Show help"

# rules validate options
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from validate" -l rules -d "Custom rules file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from validate" -l catalog -d "Custom catalog directory" -a "(__fish_complete_directories)"
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from validate" -s h -l help -d "Show help"

# rules export options
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from export" -l rules -d "Custom rules file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from export" -l catalog -d "Custom catalog directory" -a "(__fish_complete_directories)"
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from export" -l format -d "Output format" -a "json markdown"
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from export" -l output -d "Output file" -F
complete -c mcpcontract -n "__fish_seen_subcommand_from rules; and __fish_seen_subcommand_from export" -l summary -d "Export summary without examples"

# agents command options
complete -c mcpcontract -n "__fish_seen_subcommand_from agents" -l command -d "Get help for specific command" -a "dump split validate diff breaking changelog compare document rules completion"
complete -c mcpcontract -n "__fish_seen_subcommand_from agents" -l workflows -d "Show all end-to-end workflows"
complete -c mcpcontract -n "__fish_seen_subcommand_from agents" -l all -d "Output all commands in single document"
`;
  }

  return '';
}
