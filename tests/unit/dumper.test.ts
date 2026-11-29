// Copyright 2026 Cisco Systems, Inc. and its affiliates
//
// SPDX-License-Identifier: Apache-2.0

import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseMcpDescriptionSource } from '@mcpdesc/core';
import { ContractDumper } from '../../src/lib/dumper.js';
import { dumpCommand } from '../../src/commands/dump.js';
import type { MCPClient } from '../../src/lib/client.js';
import type { ContractDump, PaginationResult, ServerConfig } from '../../src/lib/types.js';

const emptyPage = <T>(): PaginationResult<T> => ({
  items: [],
  paginationDetected: false,
  pagesRetrieved: 0,
  totalItems: 0,
});

describe('ContractDumper', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    [[], '0.9.0', '0.9.0'],
    [['--to-version', '0.8.0'], '0.8.0', '0.8.0'],
    [['--to-version', '0.9.0'], '0.9.0', '0.9.0'],
    [['--to-version', '0.9.0', '--selector', '0.9.0'], '0.9.0', '0.9.0'],
    [['--format', 'yaml'], '0.9.0', '0.9.0'],
    [['--compact'], '0.9.0', '0.9.0'],
  ] as const)('generates the requested output with flags %j', async (flags, version, selector) => {
    jest.spyOn(ContractDumper.prototype, 'dump').mockResolvedValue({
      version: '0.3.8',
      dumpDetails: {
        toolName: 'test', toolVersion: '1.0.0', createdAt: '2026-11-05T00:00:00Z',
        mcpServerConfig: { transport: 'stdio', command: 'server' }, dumpExecution: {},
      },
      serverInfo: { name: 'capture-test', version: '1.0.0', protocolVersion: '2026-07-28', capabilities: { tools: {} } },
      tools: [{ name: 'lookup', inputSchema: { type: 'object' } }], resources: [], resourceTemplates: [], prompts: [],
    } as ContractDump);
    const output = jest.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const exit = jest.spyOn(process, 'exit').mockImplementation(() => undefined as never);
    await dumpCommand().parseAsync(['--transport', 'stdio', '--command', 'server', '--quiet', ...flags], { from: 'user' });
    expect(exit).toHaveBeenCalledWith(0);
    const text = output.mock.calls.map(([chunk]) => String(chunk)).join('');
    expect(parseMcpDescriptionSource(text)).toMatchObject({
      ok: true,
      value: { mcpdesc: version, $schema: `https://mcpdesc.org/schema/mcp-description/${selector}.json` },
    });
    expect(text).toMatch(/[^\n]\n$/);
    if (flags.some((flag) => flag === '--format')) expect(text).toContain('- "2026-07-28"');
    if (flags.some((flag) => flag === '--compact')) expect(text.trimEnd()).toBe(JSON.stringify(JSON.parse(text)));
  });

  it.each([
    ['default on legacy', 'legacy', undefined, 0],
    ['opt-in on legacy', 'legacy', true, 1],
    ['opt-in on modern', 'modern', true, 0],
  ] as const)('%s', async (_label, protocolEra, ping, expectedCalls) => {
    const config: ServerConfig = {
      name: 'ping-test',
      transport: { type: 'stdio', command: 'server' },
    };
    const dumper = new ContractDumper(config, { ping });
    const testPing = jest.fn().mockResolvedValue({ supported: true, latencyMs: 12 });
    const client = {
      connect: async () => undefined,
      initialize: async () => ({
        name: 'ping-test', version: '1.0.0', protocolVersion: '2025-06-18', capabilities: {},
      }),
      getProtocolEra: () => protocolEra,
      getClientCapabilities: () => ({}),
      getSessionId: () => undefined,
      getSessionIdHeader: () => undefined,
      getOptions: () => ({ skipCorsCheck: true, ping }),
      testPing,
      detectCorsSupport: async () => undefined,
      listToolsComplete: async () => emptyPage(),
      listResourcesComplete: async () => emptyPage(),
      listResourceTemplatesComplete: async () => emptyPage(),
      listPromptsComplete: async () => emptyPage(),
      listRoots: async () => [],
      close: async () => undefined,
    } as unknown as MCPClient;

    (dumper as unknown as { client: MCPClient }).client = client;
    const dump = await dumper.dump();

    expect(testPing).toHaveBeenCalledTimes(expectedCalls);
    if (expectedCalls > 0) {
      expect(dump.dumpDetails.dumpExecution.pingSupported).toBe(true);
      expect(dump.dumpDetails.dumpExecution.pingLatencyMs).toBe(12);
    } else {
      expect(dump.dumpDetails.dumpExecution.pingSupported).toBeUndefined();
      expect(dump.dumpDetails.dumpExecution.pingLatencyMs).toBeUndefined();
    }
  });

  it('writes a JSON dump report with runtime and output details', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'mcpcontract-dump-report-'));
    const reportPath = join(directory, 'nested', 'dump-report.json');
    jest.spyOn(ContractDumper.prototype, 'dump').mockResolvedValue({
      version: '0.3.8',
      dumpDetails: {
        toolName: 'test', toolVersion: '1.0.0', createdAt: '2026-11-29T00:00:00Z',
        mcpServerConfig: { transport: 'stdio', command: 'server' },
        dumpExecution: {
          mcpProtocolUsed: '2025-06-18', sessionIdSupported: false, pingSupported: true, pingLatencyMs: 12,
          paginationSupport: { tools: { paginationDetected: true, pagesRetrieved: 2, totalItems: 3 } }
        }
      },
      serverInfo: { name: 'capture-test', version: '1.0.0', protocolVersion: '2025-06-18', capabilities: { tools: {} } },
      tools: [{ name: 'lookup', inputSchema: { type: 'object' } }], resources: [], resourceTemplates: [], prompts: []
    } as ContractDump);
    const exit = jest.spyOn(process, 'exit').mockImplementation(() => undefined as never);

    try {
      await dumpCommand().parseAsync([
        '--transport', 'stdio', '--command', 'server', '--ping', '--quiet', '--report', reportPath
      ], { from: 'user' });
      const report = JSON.parse(await readFile(reportPath, 'utf-8'));
      expect(report.generator.command).toBe('dump');
      expect(report.summary).toMatchObject({ outcome: 'dumped', toolCount: 1, resourceCount: 0 });
      expect(report.runtime).toMatchObject({ protocolVersion: '2025-06-18', pingSupported: true, pingLatencyMs: 12 });
      expect(report.output.mcpDescriptionVersion).toBe('0.9.0');
      expect(exit).toHaveBeenCalledWith(0);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('writes a failed dump report when connection fails', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'mcpcontract-dump-failed-report-'));
    const reportPath = join(directory, 'dump-report.json');
    jest.spyOn(ContractDumper.prototype, 'dump').mockRejectedValue(new Error('connection refused'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(process, 'exit').mockImplementation(() => undefined as never);

    try {
      await dumpCommand().parseAsync([
        '--transport', 'streamable-http', '--url', 'https://mcp.example.com/mcp',
        '--auth', 'oauth', '--report', reportPath, '--quiet'
      ], { from: 'user' });
      const report = JSON.parse(await readFile(reportPath, 'utf-8'));
      expect(report.generator.command).toBe('dump');
      expect(report.summary).toMatchObject({ outcome: 'failed', mcpDescriptionValid: false });
      expect(report.authentication.mode).toBe('oauth');
      expect(report.findings).toEqual(expect.arrayContaining([
        expect.objectContaining({ code: 'DUMP_FAILED', severity: 'error' })
      ]));
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('uses the canonical session header when raw header inspection is unavailable', async () => {
    const config: ServerConfig = {
      name: 'miro',
      transport: {
        type: 'streamable-http',
        url: 'https://mcp.miro.com/',
      },
    };
    const dumper = new ContractDumper(config);
    const client = {
      connect: async () => undefined,
      initialize: async () => ({
        name: 'miro',
        version: '1.0.0',
        protocolVersion: '2025-06-18',
        capabilities: {},
      }),
      getProtocolEra: () => 'modern' as const,
      getClientCapabilities: () => ({}),
      getSessionId: () => 'session-id',
      getSessionIdHeader: () => undefined,
      getOptions: () => ({ skipCorsCheck: true }),
      listToolsComplete: async () => emptyPage(),
      listResourcesComplete: async () => emptyPage(),
      listResourceTemplatesComplete: async () => emptyPage(),
      listPromptsComplete: async () => emptyPage(),
      listRoots: async () => [],
      close: async () => undefined,
    } as unknown as MCPClient;

    (dumper as unknown as { client: MCPClient }).client = client;

    const dump = await dumper.dump();

    expect(dump.dumpDetails.dumpExecution.sessionIdSupported).toBe(true);
    expect(dump.dumpDetails.dumpExecution.sessionIdHeader).toBe('Mcp-Session-Id');
  });
});