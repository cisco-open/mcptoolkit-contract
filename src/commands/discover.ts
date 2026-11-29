// Copyright 2026 Cisco Systems, Inc. and its affiliates
//
// SPDX-License-Identifier: Apache-2.0

import { Command } from 'commander';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import * as YAML from 'yaml';
import { runPublicDiscovery, sha256, type DiscoveryReport } from '../lib/discovery-report.js';

interface DiscoverOptions {
  transport?: 'streamable-http' | 'http' | 'sse';
  url?: string;
  header?: string[];
  output?: string;
  format?: 'text' | 'json' | 'yaml' | 'markdown';
  evidenceDir?: string;
  timeout?: number;
  quiet?: boolean;
}

function packageVersion(): string {
  const packageJson = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf-8')) as { version: string };
  return packageJson.version;
}

function formatText(report: DiscoveryReport): string {
  const lines = [
    `MCP endpoint   ${report.target.url} (${report.target.transport})`,
    `Outcome        ${report.summary.outcome}`,
    `Reachable      ${report.summary.reachable ? 'yes' : 'no'}`,
    `Authorization  ${report.summary.authorizationRequired ? 'required' : 'not indicated'}`,
    '',
    'Discovery'
  ];
  if (report.challenge.obtained) {
    lines.push(`  401/403 challenge  ${report.challenge.status ?? 'unknown'} ${report.challenge.wwwAuthenticate ?? ''}`);
  } else {
    lines.push('  401/403 challenge  not obtained');
  }
  if (report.protectedResourceMetadata) {
    const prm = report.protectedResourceMetadata;
    lines.push(`  Resource metadata  ${prm.url}`);
    lines.push(`  Resource           ${prm.resource}`);
    lines.push(`  Scopes supported   ${prm.scopesSupported.join(' ') || 'none'}`);
  }
  for (const server of report.authorizationServers) {
    lines.push(`  Authorization server ${server.issuer}`);
    lines.push(`    Metadata             ${server.metadataUrl ?? 'not found'}`);
    lines.push(`    Authorization endpoint ${server.authorizationEndpoint ?? 'not found'}`);
    lines.push(`    Token endpoint         ${server.tokenEndpoint ?? 'not found'}`);
    lines.push(`    Registration endpoint  ${server.registrationEndpoint ?? 'none'}`);
    lines.push(`    PKCE S256              ${server.codeChallengeMethodsSupported.includes('S256') ? 'yes' : 'no'}`);
    lines.push(`    Grants                 ${server.grantTypesSupported.join(' ') || 'not advertised'}`);
  }
  if (report.findings.length > 0) {
    lines.push('', 'Findings');
    for (const finding of report.findings) {
      lines.push(`  ${finding.severity === 'error' ? '!' : finding.severity === 'warning' ? '!' : '-'} ${finding.code}  ${finding.message}`);
    }
  }
  return `${lines.join('\n')}\n`;
}

function formatMarkdown(report: DiscoveryReport): string {
  const text = formatText(report).replace(/\n/g, '\n');
  return `# MCP Discovery Report\n\n\`\`\`text\n${text}\`\`\`\n`;
}

function inferFormat(output: string | undefined, format: DiscoverOptions['format']): 'text' | 'json' | 'yaml' | 'markdown' {
  if (format) return format;
  if (!output) return 'text';
  if (/\.json$/i.test(output)) return 'json';
  if (/\.ya?ml$/i.test(output)) return 'yaml';
  if (/\.md$/i.test(output)) return 'markdown';
  return 'json';
}

async function runDiscover(options: DiscoverOptions): Promise<void> {
  if (!options.url) throw new Error('--url is required');
  const transport = options.transport === 'sse' ? 'sse' : 'streamable-http';
  const headers: Record<string, string> = {};
  for (const header of options.header ?? []) {
    const separator = header.indexOf(':');
    if (separator <= 0) throw new Error(`Invalid header format: "${header}". Expected "Key: Value"`);
    headers[header.slice(0, separator).trim()] = header.slice(separator + 1).trim();
  }
  const { report, evidenceText } = await runPublicDiscovery({
    transport,
    url: options.url,
    headers: Object.keys(headers).length ? headers : undefined,
    timeoutMs: options.timeout ?? 5000,
    version: packageVersion()
  });

  if (options.evidenceDir) {
    await mkdir(options.evidenceDir, { recursive: true, mode: 0o700 });
    const manifest: Array<{ file: string; sha256: string }> = [];
    let index = 1;
    for (const [name, text] of evidenceText) {
      const file = `${String(index).padStart(2, '0')}-${name}`;
      await writeFile(join(options.evidenceDir, file), text, { encoding: 'utf-8', mode: 0o600 });
      manifest.push({ file, sha256: sha256(text) });
      index++;
    }
    await writeFile(join(options.evidenceDir, 'SHA256SUMS'), manifest.map(entry => `${entry.sha256}  ${entry.file}`).join('\n') + '\n', { mode: 0o600 });
    report.evidence = manifest;
  }

  const format = inferFormat(options.output, options.format);
  let output: string;
  switch (format) {
    case 'json': output = JSON.stringify(report, null, 2) + '\n'; break;
    case 'yaml': output = YAML.stringify(report); break;
    case 'markdown': output = formatMarkdown(report); break;
    default: output = formatText(report);
  }
  if (options.output) {
    await writeFile(options.output, output, 'utf-8');
    if (!options.quiet) console.error(`Discovery report written to ${options.output}`);
  } else {
    process.stdout.write(output);
  }

  if (report.findings.some(f => f.severity === 'error')) process.exitCode = 1;
}

export function discoverCommand(): Command {
  return new Command('discover')
    .description('Discover public MCP endpoint, authorization, and connection information')
    .option('-t, --transport <type>', 'Transport type: streamable-http (or http), or sse')
    .option('-u, --url <url>', 'MCP server URL')
    .option('-H, --header <header>', 'HTTP header (repeatable, curl-style: "Key: Value")', (value: string, previous: string[]) => previous.concat(value), [])
    .option('-f, --format <format>', 'Report format: text, json, yaml, or markdown')
    .option('-o, --output <path>', 'Report output file (default: stdout)')
    .option('--evidence-dir <dir>', 'Write redacted evidence and SHA256SUMS')
    .option('--timeout <milliseconds>', 'Per-request timeout', (value: string) => Number.parseInt(value, 10))
    .option('-q, --quiet', 'Suppress report written status', false)
    .action(async (options: DiscoverOptions) => {
      try { await runDiscover(options); } catch (error) { console.error(`Discovery Error: ${(error as Error).message}`); process.exitCode = 2; }
    });
}
