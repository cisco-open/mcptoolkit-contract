// Copyright 2026 Cisco Systems, Inc. and its affiliates
//
// SPDX-License-Identifier: Apache-2.0

/**
 * Dump Command - Extract capabilities from a live MCP server
 */

import { Command } from 'commander';
import { writeFile, readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import {
  loadConfigFromFile,
  createConfigFromCLI,
  interpolateEnvVars
} from '../lib/config.js';
import { ContractDumper } from '../lib/dumper.js';
import { formatJSON, formatYAML, formatMarkdown } from '../lib/formatters.js';
import {
  ConfigurationError,
  MCPProtocolError,
  type ContractDump,
  type ServerConfig,
  type CLIOptions
} from '../lib/types.js';
import { contractDumpToMcpDescription, applyEnrichment, type EnrichmentInfo } from '../lib/mcpdesc-converter.js';
import { parseDocumentSource } from '../lib/mcpdesc-io.js';
import { validateMcpDescription } from '@mcpdesc/validator';
import { DEFAULT_OUTPUT_VERSION, resolveOutputSelection } from '../lib/mcpdesc-target.js';
import { formatMcpDescriptionDiagnostic } from '../lib/mcpdesc-diagnostics.js';
import { buildDumpReport, sanitizeReportUrl, writeDumpReport, writeProtocolWireReport } from '../lib/dump-report.js';

// ANSI color codes
const GREEN = '\x1b[32m';
const RESET = '\x1b[0m';

/**
 * Log helper - respects quiet flag
 */
function log(message: string, options: CLIOptions): void {
  if (!options.quiet) {
    console.error(`${GREEN}[LOG]${RESET} ${message}`);
  }
}

/**
 * Verbose log helper - only shows when verbose flag is set
 */
function verboseLog(message: string, options: CLIOptions): void {
  if (options.verbose && !options.quiet) {
    console.error(`${GREEN}[VERBOSE]${RESET} ${message}`);
  }
}

/**
 * Error handler
 */
function handleError(error: unknown): void {
  if (error instanceof ConfigurationError) {
    console.error('\n❌ Configuration Error:');
    console.error(`   ${error.message}`);
  } else if (error instanceof MCPProtocolError) {
    console.error('\n❌ MCP Protocol Error:');
    console.error(`   ${error.message}`);
    if (error.code) {
      console.error(`   Code: ${error.code}`);
    }
    if (error.details) {
      console.error(`   Details: ${JSON.stringify(error.details, null, 2)}`);
    }
  } else if (error instanceof Error) {
    console.error('\n❌ Unexpected Error:');
    console.error(`   ${error.message}`);
    console.error(`\n   Stack: ${error.stack}`);
  } else {
    console.error('\n❌ Unknown Error:');
    console.error(`   ${String(error)}`);
  }
}

/** * Collector function for repeatable options
 */
function collectHeaders(value: string, previous: string[]): string[] {
  return previous.concat([value]);
}

function collectScopes(value: string, previous: string[]): string[] {
  return previous.concat([value]);
}

function parseNumber(value: string): number {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    throw new ConfigurationError(`Expected a number value but received: ${value}`);
  }
  return parsed;
}

function packageVersion(): string {
  const packageJson = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf-8')) as { version: string };
  return packageJson.version;
}

function parseProtocol(value: string): CLIOptions['protocol'] {
  if (value === 'legacy' || value === 'auto' || value === '2026-07-28') {
    return value;
  }
  throw new ConfigurationError(
    `Invalid protocol mode: ${value}. Expected legacy, auto, or 2026-07-28`
  );
}

const ENV_REFERENCE = /\$\{[^}]+\}|\$[A-Z_][A-Z0-9_]*/;

/**
 * Resolve OAuth client credentials from ${VAR} references or a secret file
 */
async function resolveOAuthClientOptions(options: CLIOptions): Promise<void> {
  if (options.oauthClientId) {
    options.oauthClientId = interpolateEnvVars(options.oauthClientId);
  }

  if (options.oauthClientSecretFile) {
    if (options.oauthClientSecret) {
      throw new ConfigurationError('Use either --oauth-client-secret or --oauth-client-secret-file, not both');
    }
    const secret = (await readFile(options.oauthClientSecretFile, 'utf-8')).trim();
    if (!secret) {
      throw new ConfigurationError(`OAuth client secret file is empty: ${options.oauthClientSecretFile}`);
    }
    options.oauthClientSecret = secret;
    return;
  }

  if (options.oauthClientSecret) {
    if (!ENV_REFERENCE.test(options.oauthClientSecret)) {
      console.error(
        '[WARN] --oauth-client-secret received a literal value, which is visible in shell history and the process list. ' +
        "Prefer --oauth-client-secret '${VAR}' or --oauth-client-secret-file <path>."
      );
    }
    options.oauthClientSecret = interpolateEnvVars(options.oauthClientSecret);
  }
}

function logImplicitAuthDefault(options: CLIOptions): void {
  if (options.quiet || options.authSpecified) {
    return;
  }

  if ((options.transport === 'streamable-http' || options.transport === 'http' || options.transport === 'sse') && options.auth === 'none') {
    log('Authentication mode not specified; defaulting to no authentication.', options);
    log('Use --auth auto to probe for OAuth, or --auth oauth to require OAuth.', options);
    log('', options);
  }
}

/** * Main dump execution
 */
async function runDump(options: CLIOptions, context: { dump?: ContractDump; config?: ServerConfig; invocation: Record<string, unknown> }): Promise<void> {
  if (options.reportCapture && !options.report) {
    throw new ConfigurationError('--report-capture requires --report');
  }
  const toVersion = options.toVersion ?? DEFAULT_OUTPUT_VERSION;
  const selection = resolveOutputSelection(toVersion, options.selector);
  const selector = selection.selector;
  log(`MCP Description ${toVersion}: ${selector} (${selection.source})`, options);
  // Show helpful message about --quiet flag when outputting to stdout
  if (!options.output && !options.quiet) {
    log('Tip: Use --quiet flag to suppress these messages when piping output', options);
    log('', options);
  }

  // Load configuration
  let config;
  
  if (options.config) {
    log(`Loading configuration from: ${options.config}`, options);
    if (options.mcpServer) {
      log(`Selecting server: ${options.mcpServer}`, options);
    }
    config = await loadConfigFromFile(options.config, options.mcpServer);
    verboseLog(`Loaded config: ${JSON.stringify(config, null, 2)}`, options);
  } else {
    log('Creating configuration from CLI options', options);
    verboseLog(`Transport type: ${options.transport}`, options);
    logImplicitAuthDefault(options);
    
    // Parse environment variables if provided
    if (options.env) {
      if (typeof options.env === 'string') {
        const envPairs = options.env.split(',');
        const envObj: Record<string, string> = {};
        for (const pair of envPairs) {
          const [key, value] = pair.split('=');
          if (key && value) {
            envObj[key.trim()] = value.trim();
          }
        }
        options.env = envObj;
      }
    }

    config = await createConfigFromCLI(options);
    
    // Verbose logging for stdio transport
    if (config.transport.type === 'stdio') {
      verboseLog(`Command: ${config.transport.command}`, options);
      verboseLog(`Args: ${JSON.stringify(config.transport.args || [])}`, options);
      if (config.transport.env) {
        verboseLog(`Env vars: ${Object.keys(config.transport.env).join(', ')}`, options);
      }
    }
    // Verbose logging for HTTP/SSE transport
    else if (config.transport.type === 'streamable-http' || config.transport.type === 'sse') {
      verboseLog(`URL: ${config.transport.url}`, options);
      if (config.transport.headers) {
        verboseLog(`Headers: ${Object.keys(config.transport.headers).join(', ')}`, options);
      }
    }
  }

  context.config = config;
  log('', options);
  verboseLog('Starting connection to MCP server...', options);

  // Perform the dump
  const dumper = new ContractDumper(config, options);
  const startTime = Date.now();
  const dump = await dumper.dump();
  context.dump = dump;
  const duration = Date.now() - startTime;

  log('✓ Server information retrieved', options);
  verboseLog(`Server: ${dump.serverInfo.name} v${dump.serverInfo.version}`, options);
  verboseLog(`Protocol: ${dump.serverInfo.protocolVersion}`, options);
  verboseLog(`Connection time: ${duration}ms`, options);
  
  // Show session header info in verbose mode
  if (dump.dumpDetails.dumpExecution.sessionIdSupported) {
    const headerName = dump.dumpDetails.dumpExecution.sessionIdHeader;
    verboseLog(`Session ID header: ${headerName || 'not detected'}`, options);
  }

  // Show CORS support info
  if (dump.dumpDetails.dumpExecution.corsSupport) {
    const cors = dump.dumpDetails.dumpExecution.corsSupport;
    if (cors.browserReady !== null) {
      const status = cors.browserReady ? '✓ Browser-ready (CORS enabled)' : '✗ Not browser-ready (CORS issues detected)';
      log(status, options);
      if (!cors.browserReady && options.verbose) {
        verboseLog('  CORS issues detected. Server may not be usable from browser-based MCP clients.', options);
      }
    }
  }
  
  log(`✓ Found ${dump.tools.length} tool(s)`, options);
  log(`✓ Found ${dump.resources.length} resource(s)`, options);
  log(`✓ Found ${dump.resourceTemplates.length} resource template(s)`, options);
  log(`✓ Found ${dump.prompts.length} prompt(s)`, options);
  
  if (dump.roots) {
    log(`✓ Found ${dump.roots.length} root(s)`, options);
  }

  // Convert to mcpdesc format
  const mcpdesc = contractDumpToMcpDescription(dump, {
    toVersion,
    selector,
    onUnsupportedServerCapabilities: (capabilities) => {
      console.error(
        `[WARN] Server capabilities not representable in MCP Description were omitted: ${capabilities.join(', ')}. ` +
        'Use experimental or extensions when the capability belongs to one of those MCP mechanisms.'
      );
    },
  });

  // Apply enrichment from --info file if provided
  if (options.info) {
    log(`Applying enrichment from: ${options.info}`, options);
    const infoContent = await readFile(options.info as string, 'utf-8');
    const { value: info } = parseDocumentSource(infoContent, options.info as string);
    if (typeof info !== 'object' || info === null || Array.isArray(info)) {
      throw new ConfigurationError('Info file must contain an enrichment object');
    }
    applyEnrichment(mcpdesc, info as EnrichmentInfo);
    log('✓ Enrichment applied', options);
  }

  const validation = validateMcpDescription(
    mcpdesc,
    { selector },
  );
  if (!validation.valid) {
    const diagnostics = validation.diagnostics
      .map((diagnostic) => {
        const formatted = formatMcpDescriptionDiagnostic(diagnostic);
        const [collection, index, field] = diagnostic.path ?? [];
        if (collection === 'prompts' && typeof index === 'number') {
          const prompt = dump.prompts[index];
          if (prompt) {
            const emptyArguments = field === 'arguments' && Array.isArray(prompt.arguments) && prompt.arguments.length === 0;
            return `${formatted}\n  Prompt: ${JSON.stringify(prompt.name)}${emptyArguments ? '\n  Captured arguments: [] (MCP Description requires this field to be omitted when empty)' : ''}`;
          }
        }
        return formatted;
      })
      .join('\n');
    throw new MCPProtocolError(
      `Captured server description is not valid MCP Description ${mcpdesc.mcpdesc}:\n${diagnostics}`,
      'INVALID_MCP_DESCRIPTION'
    );
  }
  for (const diagnostic of validation.diagnostics) {
    if (diagnostic.severity === 'warning') {
      console.error(
        `[WARN] ${formatMcpDescriptionDiagnostic(diagnostic)}`
      );
    }
  }

  // Format output
  let output: string;
  const format = options.format || 'json';
  
  switch (format.toLowerCase()) {
    case 'json':
      // Pretty-print by default unless --compact is specified
      const prettyPrint = !options.compact;
      output = formatJSON(mcpdesc, prettyPrint);
      break;
    case 'yaml':
    case 'yml':
      output = formatYAML(mcpdesc);
      break;
    case 'markdown':
    case 'md':
      output = formatMarkdown(dump);
      break;
    default:
      throw new ConfigurationError(`Unsupported format: ${format}`);
  }

  // Write output
  if (options.output) {
    await writeFile(options.output, output, 'utf-8');
    log('', options);
    log(`✓ Dump written to: ${options.output}`, options);
  } else {
    // Write to stdout (actual output, not stderr)
    const isYaml = format.toLowerCase() === 'yaml' || format.toLowerCase() === 'yml';
    process.stdout.write(isYaml ? output : `${output}\n`);
  }

  if (options.report) {
    const report = buildDumpReport({
      version: packageVersion(),
      config,
      authMode: options.auth ?? 'none',
      dump,
      mcpDescriptionValid: true,
      mcpDescriptionVersion: mcpdesc.mcpdesc,
      outputPath: options.output,
      selectedScopes: options.oauthScope,
      mcpDescriptionSha256: createHash('sha256').update(output).digest('hex'),
      invocation: context.invocation,
      includeCapture: options.reportCapture
    });
    await writeDumpReport(options.report, report);
    log(`✓ Dump report written to: ${options.report}`, options);
  }

  log('', options);
  log('✓ Dump completed successfully', options);
}

/**
 * Create dump command
 */
export function dumpCommand(): Command {
  const cmd = new Command('dump');
  
  cmd
    .description('Extract capabilities from a live MCP server')
    .option('-w, --wizard', 'Launch interactive wizard mode')
    .option('-c, --config <path>', 'Path to MCP server config file (JSON/YAML)')
    .option('-s, --mcp-server <name>', 'Select specific server (only required when multiple servers defined)')
    .option('-n, --server-name <name>', 'Server name (required for command line)')
    .option('-t, --transport <type>', 'Transport type: "streamable-http" (or "http"), "sse", or "stdio" (required for command line)')
    .option('-u, --url <url>', 'Server URL (required for HTTP/SSE transport)')
    .option('-H, --header <header>', 'HTTP header (repeatable, curl-style: "Key: Value")', collectHeaders, [])
    .option('--command <command>', 'Command to execute (required for stdio transport)')
    .option('--args <args...>', 'Command arguments (optional)')
    .option('--env <env>', 'Environment variables (optional, format: "KEY=VALUE,KEY2=VALUE2")')
    .option('-o, --output <path>', 'Output file path (default: stdout)')
    .option('-f, --format <format>', 'Output format: json, yaml, or markdown', 'json')
    .option('--compact', 'Compact JSON output (single line)', false)
    .option('-q, --quiet', 'Suppress progress messages', false)
    .option('-v, --verbose', 'Show detailed debugging information', false)
    .option('--protocol <mode>', 'Protocol mode: legacy, auto, or 2026-07-28', parseProtocol, 'auto')
    .option('--auth <mode>', 'Authentication mode for HTTP/SSE: none, auto, or oauth (omitted => none)', 'none')
    .option('--oauth-scope <scope>', 'Request exactly these OAuth scopes (repeatable); overrides the challenge and resource metadata selection', collectScopes, [])
    .option('--oauth-resource <uri>', 'Override OAuth resource value discovered from server')
    .option('--oauth-callback-port <port>', 'Local port to bind the OAuth callback listener (default: 6274)', parseNumber)
    .option('--oauth-callback-url <url>', 'Override the full OAuth redirect URI, e.g. https://tunnel.example.com/oauth/callback (non-loopback must use HTTPS)')
    .option('--oauth-client-id <id>', 'Pre-registered OAuth client ID (overrides default; accepts ${VAR})')
    .option('--oauth-client-secret <secret>', 'Pre-registered OAuth client secret (for confidential clients; accepts ${VAR})')
    .option('--oauth-client-secret-file <path>', 'Read the pre-registered OAuth client secret from a file')
    .option('--skip-cors-check', 'Skip CORS support detection for HTTP/SSE transports', false)
    .option('--cors-origin <origin>', 'Origin header for CORS preflight testing (default: http://localhost:3000)', 'http://localhost:3000')
    .option('--page-size <number>', 'Request specific page size for pagination (hint to server, not guaranteed)', parseNumber)
    .option('--ping', 'Probe ping support for legacy MCP protocol eras (not sent for modern protocols)', false)
    .option('--to-version <version>', 'Output MCP Description format: 0.9.0 (default) or 0.8.0', DEFAULT_OUTPUT_VERSION)
    .option('--selector <selector>', 'Pin rules for the requested output format')
    .option('-i, --info <path>', 'Enrichment info file (JSON/YAML) — adds contact, license, security, and other metadata')
    .option('--report <path>', 'Write dump diagnostics report (JSON, YAML, or Markdown from file extension)')
    .option('--report-capture', 'Include sensitive pre-conversion MCP declarations in the report')
    .option('--protocol-wire-report <path>', 'Write sensitive SDK transport JSON-RPC messages as JSON')
    .configureHelp({
      formatHelp: (cmd, helper) => {
        return `Usage: ${helper.commandUsage(cmd)}

${helper.commandDescription(cmd)}

QUICK START
  $ mcpcontract dump
  $ mcpcontract dump --config mcp.json -o dump.json
  $ mcpcontract dump --transport streamable-http --url https://api.example.com/mcp
  $ mcpcontract dump --transport stdio --command npx --args -y @modelcontextprotocol/server-everything

CONNECTION
  -w, --wizard                  Launch the interactive setup (also used when no connection is given)
  -c, --config <path>           Path to MCP server config file (JSON/YAML)
  -s, --mcp-server <name>       Select a server when the config defines multiple servers
  -n, --server-name <name>      Override the inferred server name
  -t, --transport <type>        streamable-http (or http), sse, or stdio
  -u, --url <url>               Server URL for streamable-http or SSE
  -H, --header <header>         HTTP header, repeatable ("Key: Value")
  --command <command>           Command to execute for stdio
  --args <args...>              Command arguments for stdio
  --env <env>                   Environment variables for stdio ("KEY=VALUE,KEY2=VALUE2")

OUTPUT
  -o, --output <path>           Output file path (default: stdout)
  -f, --format <format>         Output format: json, yaml, or markdown (default: "json")
  --to-version <version>        MCP Description format: 0.9.0 or 0.8.0 (default: "0.9.0")
  --selector <selector>         Pin output rules (default: maintained rules for the output format)
  --compact                     Emit compact JSON
  -i, --info <path>             Enrich output from a JSON/YAML metadata file
  --report <path>               Write dump diagnostics report (JSON/YAML/Markdown)
  --report-capture              Include sensitive captured declarations in the report
  --protocol-wire-report <path> Write sensitive JSON-RPC messages (not HTTP headers or raw framing)
  -q, --quiet                   Suppress progress messages
  -v, --verbose                 Show detailed diagnostics

PROTOCOL AND AUTHENTICATION
  --protocol <mode>             legacy, auto, or 2026-07-28 (default: "auto")
  --auth <mode>                 none, auto, or oauth (default: "none")
  --oauth-scope <scope>         Request exactly these OAuth scopes (repeatable)
  --oauth-resource <uri>        Override discovered OAuth resource parameter
  --oauth-callback-port <port>  Local OAuth callback port (default: 6274)
  --oauth-callback-url <url>    Override the full OAuth redirect URI
  --oauth-client-id <id>        Use a pre-registered OAuth client ID
  --oauth-client-secret <secret> Use a confidential OAuth client secret ('\${VAR}' keeps it out of argv)
  --oauth-client-secret-file <path> Read the OAuth client secret from a file

DIAGNOSTICS
  --skip-cors-check             Skip browser CORS support detection
  --cors-origin <origin>        Origin used for CORS testing (default: "http://localhost:3000")
  --page-size <number>          Page-size hint for pagination testing
  --ping                        Probe ping support for legacy MCP eras (never sent to modern protocols)
  -h, --help                    Display help for command

For advanced workflows and behavior details:
  mcpcontract agents --command dump
`;
      }
    })
    .action(async (options: CLIOptions, command: Command) => {
      const safeEnums: Record<string, readonly string[]> = {
        transport: ['stdio', 'streamable-http', 'http', 'sse'],
        format: ['json', 'yaml', 'yml', 'markdown', 'md'],
        protocol: ['legacy', 'auto', '2026-07-28'],
        auth: ['none', 'auto', 'oauth'],
        toVersion: ['0.8.0', '0.9.0'],
        selector: ['0.8.0', '0.8.0-rev.20261021', '0.9.0'],
      };
      const safeScalars = new Set(['compact', 'quiet', 'verbose', 'skipCorsCheck', 'pageSize', 'ping', 'reportCapture']);
      const invocation: Record<string, unknown> = {};
      for (const option of command.options) {
        const key = option.attributeName();
        if (command.getOptionValueSource(key) !== 'cli') continue;
        const value = command.getOptionValue(key);
        invocation[key] = key === 'url' && typeof value === 'string'
          ? sanitizeReportUrl(value)
          : safeEnums[key]?.includes(value) || (safeScalars.has(key) && (typeof value === 'boolean' || typeof value === 'number'))
            ? value
            : '[redacted]';
      }
      const context: { dump?: ContractDump; config?: ServerConfig; invocation: Record<string, unknown> } = { invocation };
      const protocolMessages: { direction: 'sent' | 'received'; timestamp: string; message: unknown }[] = [];
      try {
        if (options.protocolWireReport) {
          const wirePath = resolve(options.protocolWireReport);
          if ([options.report, options.output].some((path) => path && resolve(path) === wirePath)) {
            throw new ConfigurationError('--protocol-wire-report must differ from --report and --output');
          }
          options.protocolObserver = (direction, message) => {
            protocolMessages.push({ direction, timestamp: new Date().toISOString(), message: structuredClone(message) });
          };
        }
        options.authSpecified = command.getOptionValueSource('auth') === 'cli';

        // Check if wizard mode should be launched
        const hasAnyOption = options.config || options.transport || options.serverName || 
                            options.url || options.command;
        
        if (options.wizard || !hasAnyOption) {
          // Dynamically import wizard to avoid circular dependencies
          const { runWizardInteractive } = await import('./wizard.js');
          resolveOutputSelection(options.toVersion, options.selector);
          await runWizardInteractive({ toVersion: options.toVersion, selector: options.selector });
          return;
        }
        
        await resolveOAuthClientOptions(options);
        await runDump(options, context);
        if (options.protocolWireReport) await writeProtocolWireReport(options.protocolWireReport, protocolMessages);
        process.exit(0);
      } catch (error) {
        if (options.protocolWireReport && options.protocolObserver) {
          try {
            await writeProtocolWireReport(options.protocolWireReport, protocolMessages);
          } catch (reportError) {
            console.error(`\n⚠ Could not write protocol report: ${(reportError as Error).message}`);
          }
        }
        if (options.report) {
          try {
            const report = buildDumpReport({
              version: packageVersion(),
              config: context.config ?? {
                name: options.serverName,
                transport: {
                  type: options.transport === 'stdio' ? 'stdio' : options.transport === 'sse' ? 'sse' : 'streamable-http',
                  url: options.url,
                  command: options.command
                }
              },
              authMode: options.auth ?? 'none',
              error,
              dump: context.dump,
              mcpDescriptionValid: false,
              mcpDescriptionVersion: context.dump ? options.toVersion ?? DEFAULT_OUTPUT_VERSION : undefined,
              invocation,
              includeCapture: options.reportCapture,
              selectedScopes: options.oauthScope
            });
            await writeDumpReport(options.report, report);
          } catch (reportError) {
            console.error(`\n⚠ Could not write dump report: ${(reportError as Error).message}`);
          }
        }
        handleError(error);
        process.exit(1);
      }
    });
  
  return cmd;
}
