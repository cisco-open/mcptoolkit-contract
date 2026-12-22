import type { Command } from 'commander';
import { extractCommandReference, type CommandReferenceOption } from './command-reference.js';

export interface DumpReferenceExample {
  title: string;
  command: string;
  notes?: string;
}

export const DUMP_AUTHENTICATION_GUIDE = {
  title: 'Dump Authentication and OAuth',
  path: 'dump-authentication.md',
  onlineUrl: 'https://github.com/cisco-open/mcptoolkit-contract/blob/main/docs/users/reference/commands/dump-authentication.md',
  description: 'OAuth modes, scopes, registered clients, callback URLs, secrets, and troubleshooting.',
};

export interface DumpReference {
  name: 'dump';
  description: string;
  usage: string;
  synopsis: string;
  modes: {
    title: string;
    description: string;
  }[];
  examples: DumpReferenceExample[];
  optionDetails: Record<string, string[]>;
  options: CommandReferenceOption[];
  output: {
    format: string;
    stdout: string;
    files: string[];
  };
  automation: {
    exitCodes: { code: number; meaning: string }[];
    interaction: string;
  };
  diagnostics: {
    report: string;
    capture: string;
    wireReport: string;
  };
  detailedGuides: typeof DUMP_AUTHENTICATION_GUIDE[];
  troubleshooting: { title: string; guidance: string[] }[];
  related: string[];
}

export function buildDumpReference(command: Command): DumpReference {
  const extracted = extractCommandReference(command);

  return {
    name: 'dump',
    description: extracted.description,
    usage: extracted.usage,
    synopsis: 'mcpcontract dump [options]',
    modes: [
      {
        title: 'Configuration file',
        description: 'Recommended for saved server definitions and repeatable automation. Use --mcp-server when the file contains multiple servers.',
      },
      {
        title: 'Direct HTTP or SSE',
        description: 'Requires --transport streamable-http|sse and --url. HTTP headers can be supplied repeatedly with --header.',
      },
      {
        title: 'Direct stdio',
        description: 'Requires --transport stdio and --command. Use --args and --env for the server process.',
      },
      {
        title: 'Interactive wizard',
        description: 'Running dump without connection options starts the wizard. --wizard starts it explicitly.',
      },
    ],
    examples: [
      {
        title: 'Save a JSON MCP Description with a configuration file',
        command: 'mcpcontract dump --config mcp.json --output dump.json',
      },
      {
        title: 'Capture a public HTTP server as YAML',
        command: 'mcpcontract dump --transport streamable-http --url https://mcp.example.com/mcp --format yaml --output dump.yaml',
      },
      {
        title: 'Start a stdio server',
        command: 'mcpcontract dump --transport stdio --command npx --args -y @modelcontextprotocol/server-everything --output dump.json',
      },
      {
        title: 'Authenticate with OAuth',
        command: 'mcpcontract dump --transport streamable-http --url https://mcp.example.com/mcp --auth oauth --output dump.json',
        notes: 'OAuth requires browser interaction. Use --oauth-callback-url for an exact registered redirect.',
      },
      {
        title: 'Diagnose a failed or incomplete collection',
        command: 'mcpcontract dump --config mcp.json --report dump-report.json --report-capture --protocol-wire-report protocol.json --output dump.json',
        notes: 'These report files can contain sensitive data and must be reviewed before sharing. The report and wire-report paths must differ from the dump output path.',
      },
      {
        title: 'Validate the result',
        command: 'mcpcontract validate dump.json --schema mcpdesc',
      },
    ],
    optionDetails: {
      wizard: ['No connection options are also sufficient to start the wizard.', 'Use this mode interactively; do not rely on prompts in a headless job.'],
      config: ['Use with an MCP JSON or YAML configuration file.', 'Combine with --mcp-server if the file contains multiple server definitions.'],
      transport: ['Accepted values: streamable-http (or http), sse, and stdio.', 'Network transports require --url; stdio requires --command.'],
      format: ['Accepted values: json, yaml, and markdown.', 'The default is json.'],
      auth: ['none disables authentication.', 'auto discovers and falls back; oauth requires authentication.'],
      protocol: ['legacy skips modern discovery.', 'auto uses 2026-07-28 discovery and falls back to legacy initialization.', '2026-07-28 requires modern discovery without fallback.'],
      output: ['If omitted, stdout receives the dump unless wizard or report behavior requires otherwise.', 'Dump progress is written to stderr.'],
      report: ['JSON, YAML, or Markdown is selected by the file extension.', 'The report is written on success and failure.'],
      reportCapture: ['Requires --report.', 'Includes SDK-parsed server information and declarations before conversion and may expose sensitive metadata.'],
      protocolWireReport: ['Writes opted-in JSON-RPC messages to a separate file.', 'It excludes HTTP headers, HTTP/SSE framing, OAuth exchanges, and transport-parser-rejected messages.'],
      selector: ['Omit it to use the default rules of the installed CLI release.'],
      omitSchema: ['By default, $schema identifies the exact schema this CLI release writes.', 'Without $schema, readers apply their own default rules for the declared mcpdesc format.'],
      quiet: ['Suppresses progress messages.', 'Does not suppress errors or the requested artifact.'],
      verbose: ['Adds detailed connection diagnostics.', 'May reveal server names or endpoint details; review stderr before sharing.'],
    },
    options: extracted.options,
    output: {
      format: 'MCP Description JSON, YAML, or Markdown by --format; JSON is the machine-readable MCP Description artifact.',
      stdout: 'The dump is written to stdout when --output is omitted.',
      files: ['Dump: --output', 'Diagnostics: --report', 'Sensitive capture: --report-capture with --report', 'Sensitive JSON-RPC: --protocol-wire-report'],
    },
    automation: {
      exitCodes: [
        { code: 0, meaning: 'Dump completed successfully.' },
        { code: 1, meaning: 'Configuration, server, authentication, protocol, output, or report error.' },
      ],
      interaction: 'Wizard, OAuth, and some server setup flows can require terminal or browser interaction. Use --config or explicit command-line connection options in automation.',
    },
    diagnostics: {
      report: '--report writes collection diagnostics for success or failure. Reports use the extension to choose JSON, YAML, or Markdown.',
      capture: '--report-capture requires --report and may expose sensitive SDK-parsed declarations.',
      wireReport: '--protocol-wire-report is opted-in and may expose sensitive JSON-RPC contents; it must use a distinct path.',
    },
    detailedGuides: [DUMP_AUTHENTICATION_GUIDE],
    troubleshooting: [
      { title: 'Server will not connect', guidance: ['Verify the URL or stdio command.', 'Try --verbose and a dump report.', 'Check server logs and transport compatibility.'] },
      { title: 'OAuth callback is unavailable', guidance: ['Check whether port 6274 is occupied.', 'Set --oauth-callback-port or --oauth-callback-url.', 'Use an HTTPS redirect for a non-loopback tunnel.'] },
      { title: 'Protocol negotiation fails', guidance: ['Use --protocol legacy to skip modern discovery.', 'Use --protocol 2026-07-28 to require modern discovery.', 'Use --ping only for legacy protocol eras.'] },
    ],
    related: ['validate', 'document', 'discover', 'diff', 'migrate'],
  };
}

function defaultValueText(option: CommandReferenceOption): string {
  if (option.defaultValue === undefined) return '-';
  if (typeof option.defaultValue === 'string') return `\`${option.defaultValue}\``;
  return `\`${JSON.stringify(option.defaultValue)}\``;
}

export function renderDumpTerminal(reference: DumpReference): string {
  const lines: string[] = [];
  lines.push(`Usage: mcpcontract dump [options]\n`);
  lines.push(`${reference.description}\n`);
  lines.push('QUICK START');
  lines.push('  $ mcpcontract dump');
  lines.push('  $ mcpcontract dump --config mcp.json -o dump.json');
  lines.push('  $ mcpcontract dump --transport streamable-http --url https://api.example.com/mcp');
  lines.push('  $ mcpcontract dump --transport stdio --command npx --args -y @modelcontextprotocol/server-everything\n');

  const groups: { title: string; attributes: string[] }[] = [
    { title: 'CONNECTION', attributes: ['wizard', 'config', 'mcpServer', 'serverName', 'transport', 'url', 'header', 'command', 'args', 'env'] },
    { title: 'OUTPUT', attributes: ['output', 'format', 'selector', 'omitSchema', 'compact', 'info', 'report', 'reportCapture', 'protocolWireReport', 'quiet', 'verbose'] },
    { title: 'PROTOCOL AND AUTHENTICATION', attributes: ['protocol', 'auth', 'oauthScope', 'oauthResource', 'oauthCallbackPort', 'oauthCallbackUrl', 'oauthClientId', 'oauthClientSecret', 'oauthClientSecretFile'] },
    { title: 'DIAGNOSTICS', attributes: ['skipCorsCheck', 'corsOrigin', 'pageSize', 'ping'] },
  ];

  for (const group of groups) {
    lines.push(group.title);
    for (const attributeName of group.attributes) {
      const option = reference.options.find((candidate) => candidate.attributeName === attributeName);
      if (option) lines.push(`  ${option.flags.padEnd(31)} ${option.description}`);
    }
    lines.push('');
  }
  lines.push('  -h, --help                    Display help for command');
  lines.push('');
  lines.push('For agent-oriented guidance and task-focused examples:');
  lines.push('  mcpcontract agents --command dump');
  return lines.join('\n');
}

export function renderDumpMarkdown(reference: DumpReference): string {
  const lines: string[] = [];
  lines.push('# `dump`');
  lines.push('');
  lines.push(`${reference.description}.`);
  lines.push('');
  lines.push('```bash');
  lines.push(reference.synopsis);
  lines.push('```');
  lines.push('');
  lines.push('## When to use');
  lines.push('');
  lines.push('Use `dump` to export the observed surface of a live MCP server as an MCP Description for validation, documentation, migration, or version comparison. The observation records MCP primitives (Tools, Resources, Resource Templates, and Prompts), server metadata, and represented protocol capabilities available in the selected connection and runtime context; it may be partial rather than the server\'s complete durable surface.');
  lines.push('');
  lines.push('The output is always MCP Description 0.9.1. A present list is complete for the surface observed at capture time; it says nothing about other contexts or later drift. `[]` means the server returned an empty list. An omitted list means the server does not advertise or implement it, so nothing is asserted.');
  lines.push('');
  lines.push('## Connection modes');
  for (const mode of reference.modes) {
    lines.push(`- **${mode.title}:** ${mode.description}`);
  }
  lines.push('');
  lines.push('## Common use cases');
  for (const example of reference.examples) {
    lines.push(`### ${example.title}`);
    lines.push('');
    lines.push('```bash');
    lines.push(example.command);
    lines.push('```');
    if (example.notes) lines.push('', example.notes);
  }
  lines.push('');
  lines.push('## Options');
  lines.push('');
  lines.push('| Option | Description | Default |');
  lines.push('| --- | --- | --- |');
  for (const option of reference.options) {
    const flags = option.flags.replace(/\|/g, '\\|');
    const description = option.description.replace(/\|/g, '\\|');
    lines.push(`| \`${flags}\` | ${description} | ${defaultValueText(option)} |`);
  }
  lines.push('');
  lines.push('## Detailed behavior');
  for (const [attributeName, details] of Object.entries(reference.optionDetails)) {
    const option = reference.options.find((candidate) => candidate.attributeName === attributeName);
    if (!option) continue;
    lines.push(`### \`${option.flags}\``);
    for (const detail of details) lines.push(`- ${detail}`);
  }
  lines.push('');
  lines.push('## Output and automation');
  lines.push(`- ${reference.output.format}`);
  lines.push(`- ${reference.output.stdout}`);
  for (const file of reference.output.files) lines.push(`- ${file}`);
  lines.push(`- ${reference.automation.interaction}`);
  lines.push('');
  lines.push('| Exit code | Meaning |');
  lines.push('| --- | --- |');
  for (const exitCode of reference.automation.exitCodes) {
    lines.push(`| \`${exitCode.code}\` | ${exitCode.meaning} |`);
  }
  lines.push('');
  lines.push('## Diagnostics');
  lines.push(`- ${reference.diagnostics.report}`);
  lines.push(`- ${reference.diagnostics.capture}`);
  lines.push(`- ${reference.diagnostics.wireReport}`);
  lines.push('');
  lines.push('## Troubleshooting');
  for (const item of reference.troubleshooting) {
    lines.push(`### ${item.title}`);
    for (const guidance of item.guidance) lines.push(`- ${guidance}`);
  }
  lines.push('');
  lines.push('## Detailed guides');
  for (const guide of reference.detailedGuides) {
    lines.push(`- [${guide.title}](${guide.path}) - ${guide.description}`);
  }
  lines.push('');
  lines.push('## Related commands');
  for (const commandName of reference.related) lines.push(`- \`mcpcontract ${commandName}\``);
  lines.push('');
  lines.push('For focused agent guidance: `mcpcontract agents --command dump`.');
  lines.push('');
  return lines.join('\n');
}
