// Copyright 2026 Cisco Systems, Inc. and its affiliates
//
// SPDX-License-Identifier: Apache-2.0

import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { chmod, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import { parseMcpDescriptionSource } from '@mcpdesc/core';
import { defaultSpecifications, specificationProvenance } from '@mcpdesc/validator';
import { ContractDumper } from '../../src/lib/dumper.js';
import { dumpCommand } from '../../src/commands/dump.js';
import type { MCPClient } from '../../src/lib/client.js';
import type { ContractDump, PaginationResult, ServerConfig } from '../../src/lib/types.js';

const outputSelector = defaultSpecifications['0.9.1']!.selector;
const outputSchema = specificationProvenance[outputSelector].schemaUri;

const emptyPage = <T>(): PaginationResult<T> => ({
  listing: 'listed',
  items: [],
  paginationDetected: false,
  pagesRetrieved: 0,
  totalItems: 0,
});

describe('ContractDumper', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    [[], outputSchema],
    [['--selector', outputSelector], outputSchema],
    [['--omit-schema'], undefined],
    [['--format', 'yaml'], outputSchema],
    [['--compact'], outputSchema],
  ])('generates the requested output with flags %j', async (flags: string[], schema: string | undefined) => {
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
    const parsed = parseMcpDescriptionSource(text);
    expect(parsed).toMatchObject({ ok: true, value: { mcpdesc: '0.9.1' } });
    expect((parsed as { value: { $schema?: string } }).value.$schema).toBe(schema);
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
      expect(report.output.mcpDescriptionVersion).toBe('0.9.1');
      expect(exit).toHaveBeenCalledWith(0);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('identifies the prompt in validation errors', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'mcpcontract-invalid-capture-'));
    const reportPath = join(directory, 'report.json');
    jest.spyOn(ContractDumper.prototype, 'dump').mockResolvedValue({
      version: '',
      dumpDetails: {
        toolName: 'test', toolVersion: '1.0.0', createdAt: '2026-11-29T00:00:00Z',
        mcpServerConfig: { transport: 'stdio', command: 'server' }, dumpExecution: {},
      },
      serverInfo: { name: 'capture-test', version: '1.0.0', protocolVersion: '2026-07-28', capabilities: { prompts: {} } },
      tools: [], resources: [], resourceTemplates: [], prompts: [{ name: 'no-args', arguments: [], _meta: { 'bad key!': 1 } }],
    } as ContractDump);
    const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
    const exit = jest.spyOn(process, 'exit').mockImplementation(() => undefined as never);

    try {
      await dumpCommand().parseAsync(['--transport', 'stdio', '--command', 'server', '--quiet', '--report', reportPath, '--report-capture'], { from: 'user' });

      expect(exit).toHaveBeenCalledWith(1);
      expect(errors.mock.calls.flat().join('\n')).toContain('Prompt: "no-args"');
      const report = JSON.parse(await readFile(reportPath, 'utf-8'));
      expect(report.summary).toMatchObject({ outcome: 'failed', promptCount: 1 });
      expect(report.runtime.protocolVersion).toBe('2026-07-28');
      expect(report.capture.prompts).toEqual([{ name: 'no-args', arguments: [], _meta: { 'bad key!': 1 } }]);
      expect(report.findings[0].message).toContain('Prompt: "no-args"');
      expect(report.invocation).toMatchObject({ transport: 'stdio', command: '[redacted]', reportCapture: true });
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
        '--transport', 'streamable-http', '--url', 'https://user:password@mcp.example.com/mcp?token=secret#secret',
        '--header', 'Authorization: secret', '--auth', 'oauth', '--report', reportPath, '--quiet'
      ], { from: 'user' });
      const report = JSON.parse(await readFile(reportPath, 'utf-8'));
      expect(report.generator.command).toBe('dump');
      expect(report.summary).toMatchObject({ outcome: 'failed', mcpDescriptionValid: false });
      expect(report.authentication.mode).toBe('oauth');
      expect(report.target.url).toBe('https://mcp.example.com/mcp');
      expect(report.invocation).toMatchObject({ url: 'https://mcp.example.com/mcp', header: '[redacted]' });
      expect(JSON.stringify(report)).not.toContain('secret');
      expect(report.capture).toBeUndefined();
      expect(report.findings).toEqual(expect.arrayContaining([
        expect.objectContaining({ code: 'DUMP_FAILED', severity: 'error' })
      ]));
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it.each(['legacy', 'auto'] as const)('records protocol messages with %s negotiation when validation fails', async (protocol) => {
    const directory = await mkdtemp(join(tmpdir(), 'mcpcontract-wire-report-'));
    const reportPath = join(directory, 'report.json');
    const wirePath = join(directory, 'wire.json');
    await writeFile(wirePath, 'old report');
    await chmod(wirePath, 0o644);
    const server = createServer((request, response) => {
      if (request.method !== 'POST') {
        response.writeHead(405).end();
        return;
      }
      let body = '';
      request.setEncoding('utf8');
      request.on('data', (chunk: string) => { body += chunk; });
      request.on('end', () => {
        const message = JSON.parse(body);
        if (message.id === undefined) {
          response.writeHead(202).end();
          return;
        }
        if (message.method === 'server/discover') {
          response.writeHead(200, { 'Content-Type': 'application/json' });
          response.end(JSON.stringify({ jsonrpc: '2.0', id: message.id, error: { code: -32601, message: 'Method not found' } }));
          return;
        }
        const result = message.method === 'initialize'
          ? { protocolVersion: '2025-06-18', capabilities: { prompts: {} }, serverInfo: { name: 'test-server', version: '1.0.0' } }
          : message.method === 'prompts/list'
            ? { prompts: [{ name: 'no-args', arguments: [], _meta: { 'bad key!': 1 } }] }
            : {};
        response.writeHead(200, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify({ jsonrpc: '2.0', id: message.id, result }));
      });
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No server address');
    const exit = jest.spyOn(process, 'exit').mockImplementation(() => undefined as never);
    jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await dumpCommand().parseAsync([
        '--transport', 'streamable-http', '--url', `http://127.0.0.1:${address.port}/mcp`,
        '--protocol', protocol, '--skip-cors-check', '--quiet', '--report', reportPath,
        '--report-capture', '--protocol-wire-report', wirePath,
      ], { from: 'user' });
      const report = JSON.parse(await readFile(reportPath, 'utf-8'));
      const wire = JSON.parse(await readFile(wirePath, 'utf-8'));
      expect(exit).toHaveBeenCalledWith(1);
      expect(report.summary).toMatchObject({ outcome: 'failed', captureComplete: true, promptCount: 1 });
      expect(report.capture.prompts).toEqual([{ name: 'no-args', arguments: [], _meta: { 'bad key!': 1 } }]);
      expect(wire.messages).toEqual(expect.arrayContaining([
        expect.objectContaining({ direction: 'sent', message: expect.objectContaining({ method: 'initialize' }) }),
        expect.objectContaining({ direction: 'sent', message: expect.objectContaining({ method: 'prompts/list' }) }),
        expect.objectContaining({ direction: 'received', message: expect.objectContaining({ result: { prompts: [{ name: 'no-args', arguments: [], _meta: { 'bad key!': 1 } }] } }) }),
      ]));
      expect(wire.messages.filter((entry: { direction: string; message: { method?: string } }) => entry.direction === 'sent' && entry.message.method === 'initialize')).toHaveLength(1);
      if (protocol === 'auto') {
        expect(wire.messages).toEqual(expect.arrayContaining([
          expect.objectContaining({ direction: 'sent', message: expect.objectContaining({ method: 'server/discover' }) }),
        ]));
      }
      expect((await stat(wirePath)).mode & 0o777).toBe(0o600);
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('distinguishes empty, unimplemented and unadvertised lists from a live server', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'mcpcontract-listings-'));
    const reportPath = join(directory, 'report.json');
    const outputPath = join(directory, 'dump.json');
    const requested: string[] = [];
    const server = createServer((request, response) => {
      if (request.method !== 'POST') {
        response.writeHead(405).end();
        return;
      }
      let body = '';
      request.setEncoding('utf8');
      request.on('data', (chunk: string) => { body += chunk; });
      request.on('end', () => {
        const message = JSON.parse(body);
        if (message.id === undefined) {
          response.writeHead(202).end();
          return;
        }
        requested.push(message.method);
        const results: Record<string, unknown> = {
          initialize: { protocolVersion: '2025-06-18', capabilities: { tools: {}, resources: {} }, serverInfo: { name: 'lists', version: '1.0.0' } },
          'tools/list': { tools: [{ name: 'lookup', inputSchema: { type: 'object' } }] },
          'resources/list': { resources: [] },
        };
        const result = results[message.method];
        response.writeHead(200, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify({
          jsonrpc: '2.0', id: message.id,
          ...(result ? { result } : { error: { code: -32601, message: 'Method not found' } }),
        }));
      });
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No server address');
    const exit = jest.spyOn(process, 'exit').mockImplementation(() => undefined as never);
    try {
      await dumpCommand().parseAsync([
        '--transport', 'streamable-http', '--url', `http://127.0.0.1:${address.port}/mcp`,
        '--protocol', 'legacy', '--skip-cors-check', '--quiet', '--output', outputPath, '--report', reportPath,
      ], { from: 'user' });
      expect(exit).toHaveBeenCalledWith(0);
      const dump = JSON.parse(await readFile(outputPath, 'utf-8'));
      expect(dump.tools).toHaveLength(1);
      expect(dump.resources).toEqual([]);
      expect(dump).not.toHaveProperty('resourceTemplates');
      expect(dump).not.toHaveProperty('prompts');
      expect(requested).not.toContain('prompts/list');
      const report = JSON.parse(await readFile(reportPath, 'utf-8'));
      expect(report.runtime.listings).toEqual({
        tools: 'listed', resources: 'listed', resourceTemplates: 'not-implemented', prompts: 'not-advertised',
      });
      expect(report.findings).toEqual([expect.objectContaining({ code: 'LIST_NOT_IMPLEMENTED', severity: 'info' })]);
    } finally {
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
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