// Copyright 2026 Cisco Systems, Inc. and its affiliates
//
// SPDX-License-Identifier: Apache-2.0

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import * as YAML from 'yaml';
import type { ContractDump } from './types.js';

export interface DumpReportFinding {
  code: string;
  severity: 'info' | 'warning' | 'error';
  message: string;
}

export interface DumpReport {
  reportVersion: '0.1.0';
  generator: { name: 'mcpcontract'; version: string; command: 'dump' };
  generatedAt: string;
  target: {
    transport: 'stdio' | 'streamable-http' | 'sse';
    name: string;
    url?: string;
    command?: string;
  };
  summary: {
    outcome: 'dumped' | 'failed';
    mcpDescriptionValid: boolean;
    toolCount: number;
    resourceCount: number;
    resourceTemplateCount: number;
    promptCount: number;
  };
  runtime: {
    protocolVersion?: string;
    negotiatedProtocolEra?: 'legacy' | 'modern';
    sessionIdSupported?: boolean;
    sessionIdHeader?: string;
    corsSupport?: unknown;
    pingSupported?: boolean;
    pingLatencyMs?: number;
    paginationSupport?: unknown;
  };
  authentication: {
    mode: 'none' | 'auto' | 'oauth';
    headerUsed: boolean;
    selectedScopes: string[];
  };
  output?: {
    path?: string;
    mcpDescriptionVersion?: string;
    sha256?: string;
  };
  findings: DumpReportFinding[];
}

export function inferReportFormat(path: string): 'json' | 'yaml' | 'markdown' {
  if (/\.ya?ml$/i.test(path)) return 'yaml';
  if (/\.md$/i.test(path)) return 'markdown';
  return 'json';
}

function formatText(report: DumpReport): string {
  const lines = [
    `MCP dump report`,
    `Target         ${report.target.url ?? report.target.command ?? report.target.name} (${report.target.transport})`,
    `Outcome        ${report.summary.outcome}`,
    `MCP protocol  ${report.runtime.protocolVersion ?? 'not negotiated'}`,
    `Tools          ${report.summary.toolCount}`,
    `Resources      ${report.summary.resourceCount}`,
    `Templates      ${report.summary.resourceTemplateCount}`,
    `Prompts        ${report.summary.promptCount}`,
  ];
  if (report.runtime.pingSupported !== undefined) {
    lines.push(`Ping           ${report.runtime.pingSupported ? 'supported' : 'not supported'}${report.runtime.pingLatencyMs !== undefined ? ` (${report.runtime.pingLatencyMs}ms)` : ''}`);
  }
  if (report.authentication.selectedScopes.length > 0) {
    lines.push(`OAuth scopes   ${report.authentication.selectedScopes.join(' ')}`);
  }
  if (report.findings.length) {
    lines.push('', 'Findings');
    for (const finding of report.findings) lines.push(`  ${finding.severity === 'error' ? '!' : '-'} ${finding.code}  ${finding.message}`);
  }
  return `${lines.join('\n')}\n`;
}

export function buildDumpReport(params: {
  version: string;
  config: { name?: string; transport: { type: 'stdio' | 'streamable-http' | 'http' | 'sse'; url?: string; command?: string } };
  authMode: 'none' | 'auto' | 'oauth';
  dump?: ContractDump;
  error?: unknown;
  mcpDescriptionValid: boolean;
  mcpDescriptionVersion?: string;
  outputPath?: string;
  selectedScopes?: string[];
  mcpDescriptionSha256?: string;
}): DumpReport {
  const execution = params.dump?.dumpDetails.dumpExecution as Record<string, unknown> | undefined;
  const target = params.config.transport;
  const findings: DumpReportFinding[] = [];
  if (params.error) {
    findings.push({
      code: 'DUMP_FAILED',
      severity: 'error',
      message: params.error instanceof Error ? params.error.message : String(params.error)
    });
  }
  return {
    reportVersion: '0.1.0',
    generator: { name: 'mcpcontract', version: params.version, command: 'dump' },
    generatedAt: new Date().toISOString(),
    target: {
      transport: target.type === 'http' ? 'streamable-http' : target.type,
      name: params.config.name ?? 'unknown',
      url: target.url,
      command: target.command
    },
    summary: {
      outcome: params.error ? 'failed' : 'dumped',
      mcpDescriptionValid: params.mcpDescriptionValid,
      toolCount: params.dump?.tools.length ?? 0,
      resourceCount: params.dump?.resources.length ?? 0,
      resourceTemplateCount: params.dump?.resourceTemplates.length ?? 0,
      promptCount: params.dump?.prompts.length ?? 0
    },
    runtime: {
      protocolVersion: params.dump?.serverInfo.protocolVersion,
      negotiatedProtocolEra: params.dump?.dumpDetails.dumpExecution.mcpProtocolUsed
        ? (params.dump.dumpDetails.dumpExecution.mcpProtocolUsed === '2026-07-28' ? 'modern' : undefined)
        : undefined,
      sessionIdSupported: execution?.sessionIdSupported as boolean | undefined,
      sessionIdHeader: execution?.sessionIdHeader as string | undefined,
      corsSupport: execution?.corsSupport,
      pingSupported: execution?.pingSupported as boolean | undefined,
      pingLatencyMs: execution?.pingLatencyMs as number | undefined,
      paginationSupport: execution?.paginationSupport
    },
    authentication: {
      mode: params.authMode,
      headerUsed: params.authMode !== 'none' || (params.selectedScopes?.length ?? 0) > 0,
      selectedScopes: params.selectedScopes ?? []
    },
    output: {
      path: params.outputPath,
      mcpDescriptionVersion: params.mcpDescriptionVersion,
      sha256: params.mcpDescriptionSha256
    },
    findings
  };
}

export async function writeDumpReport(path: string, report: DumpReport): Promise<void> {
  const absolute = resolve(path);
  await mkdir(dirname(absolute), { recursive: true, mode: 0o700 });
  const format = inferReportFormat(absolute);
  let text: string;
  if (format === 'yaml') text = YAML.stringify(report);
  else if (format === 'markdown') text = `# MCP Dump Report\n\n\`\`\`text\n${formatText(report)}\`\`\`\n`;
  else text = `${JSON.stringify(report, null, 2)}\n`;
  await writeFile(absolute, text, { encoding: 'utf-8', mode: 0o600 });
}
