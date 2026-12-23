// Copyright 2026 Cisco Systems, Inc. and its affiliates
//
// SPDX-License-Identifier: Apache-2.0

/**
 * Unit tests for mcpdesc-converter — tag handling
 */

import { describe, it, expect, jest } from '@jest/globals';
import { defaultSpecifications, specificationProvenance, validateMcpDescription } from '@mcpdesc/validator';
import {
  contractDumpToMcpDescription,
  mcpDescriptionToContractDump,
  parseAsContractDump,
  projectMcpDescriptionView,
  applyEnrichment,
  McpDescTag,
  type McpDescDocument,
} from '../../src/lib/mcpdesc-converter.js';
import type { ContractDump } from '../../src/lib/types.js';

// Minimal valid dump for conversion tests
const outputSelector = defaultSpecifications['0.9.1']!.selector;
const outputSchema = specificationProvenance[outputSelector].schemaUri;
function minimalDump(overrides: Partial<ContractDump> = {}): ContractDump {
  return {
    version: '0.3.8',
    dumpDetails: {
      toolName: 'test',
      toolVersion: '1.0.0',
      createdAt: '2026-03-23T00:00:00Z',
      mcpServerConfig: {
        transport: 'stdio',
        command: 'node',
        args: ['server.js'],
      },
      dumpExecution: {
        mcpProtocolUsed: '2025-06-18',
      },
    },
    serverInfo: {
      name: 'test-server',
      version: '1.0.0',
      protocolVersion: '2025-06-18',
      capabilities: { tools: {} },
    },
    tools: [
      { name: 'tool_a', description: 'Tool A', inputSchema: { type: 'object' } },
    ],
    resources: [],
    resourceTemplates: [],
    prompts: [],
    ...overrides,
  } as ContractDump;
}

describe('mcpdesc-converter', () => {
  it('preserves empty instructions instead of falling back to runtime observations', () => {
    const doc = contractDumpToMcpDescription(minimalDump());
    doc.instructions = '';
    expect(mcpDescriptionToContractDump(doc).serverInfo.instructions).toBe('');
  });

  describe('McpDescTag interface (v0.7.0 flat tags)', () => {
    it('should accept flat tags without nested tags property', () => {
      const tag: McpDescTag = { name: 'api', description: 'API operations' };
      expect(tag.name).toBe('api');
      expect(tag.description).toBe('API operations');
      // v0.7.0: no 'tags' property on McpDescTag
      expect('tags' in tag).toBe(false);
    });

    it('should not allow nested tags property on McpDescTag', () => {
      // TypeScript compile-time check: McpDescTag should NOT have a tags field
      const tag: McpDescTag = { name: 'parent' };
      const keys = Object.keys(tag);
      expect(keys).not.toContain('tags');
    });
  });

  describe('contractDumpToMcpDescription', () => {
    it('emits an observed protocol view without vendor metadata', () => {
      const dump = minimalDump();
      dump.serverInfo.instructions = 'Use tool_a for test operations.';
      const doc = contractDumpToMcpDescription(dump);

      expect(doc).toMatchObject({
        $schema: outputSchema,
        mcpdesc: '0.9.1',
        protocolVersions: ['2025-06-18'],
        instructions: 'Use tool_a for test operations.',
        capabilities: [{ tools: {} }],
      });
      expect(doc.info).not.toHaveProperty('protocolVersion');
      expect(doc).not.toHaveProperty('x-cisco-metadata');

      const validation = validateMcpDescription(doc);
      expect(validation.diagnostics).toEqual([]);
      expect(validation.valid).toBe(true);
      expect(validation.selector).toBe(outputSelector);
      expect(validation.defaulted).toBe(true);
    });

    it('reports and omits server capabilities that MCP Description cannot represent', () => {
      const dump = minimalDump();
      dump.serverInfo.capabilities = {
        tools: {},
        extensions: { 'io.modelcontextprotocol/ui': {} },
        futureCapability: {},
        protocolVersions: ['2026-07-28'],
      } as typeof dump.serverInfo.capabilities;
      const onUnsupportedServerCapabilities = jest.fn();

      const doc = contractDumpToMcpDescription(dump, { onUnsupportedServerCapabilities });

      expect(doc.capabilities).toEqual([{
        tools: {},
        extensions: { 'io.modelcontextprotocol/ui': {} },
      }]);
      expect(onUnsupportedServerCapabilities).toHaveBeenCalledWith([
        'futureCapability',
        'protocolVersions',
      ]);
    });

    it('omits only $schema on request and rejects selectors of other formats', () => {
      const { $schema, ...rest } = contractDumpToMcpDescription(minimalDump());
      expect($schema).toBe(outputSchema);
      const doc = contractDumpToMcpDescription(minimalDump(), { omitSchema: true });
      expect(doc).not.toHaveProperty('$schema');
      expect(doc).toEqual(rest);
      for (const selector of ['0.9.0', '0.9.0-rc.3'] as const) {
        expect(() => contractDumpToMcpDescription(minimalDump(), { selector })).toThrow();
      }
    });

    it('writes [] only for a listing the server answered', () => {
      const dump = minimalDump({ tools: [] });
      dump.dumpDetails.dumpExecution.listings = {
        tools: 'listed', resources: 'listed', resourceTemplates: 'not-implemented', prompts: 'not-advertised',
      };
      const doc = contractDumpToMcpDescription(dump);
      expect(doc.tools).toEqual([]);
      expect(doc.resources).toEqual([]);
      expect(doc).not.toHaveProperty('resourceTemplates');
      expect(doc).not.toHaveProperty('prompts');
      expect(validateMcpDescription(doc).valid).toBe(true);
    });

    it('should not include root tags when dump has none', () => {
      const dump = minimalDump();
      const doc = contractDumpToMcpDescription(dump);
      expect(doc.tags).toBeUndefined();
    });
  });

  describe('applyEnrichment with flat tags', () => {
    it('should apply flat tags from enrichment info', () => {
      const dump = minimalDump();
      const doc = contractDumpToMcpDescription(dump);

      const enriched = applyEnrichment(doc, {
        tags: [
          { name: 'search', description: 'Search operations' },
          { name: 'analysis', description: 'Analysis tools' },
        ],
      });

      expect(enriched.tags).toHaveLength(2);
      expect(enriched.tags![0].name).toBe('search');
      expect(enriched.tags![1].name).toBe('analysis');
      // Verify flat structure — no nested tags property
      expect((enriched.tags![0] as any).tags).toBeUndefined();
    });

    it('should not overwrite tags with empty array', () => {
      const dump = minimalDump();
      const doc = contractDumpToMcpDescription(dump);
      doc.tags = [{ name: 'existing' }];

      const enriched = applyEnrichment(doc, { tags: [] });
      expect(enriched.tags).toHaveLength(1);
      expect(enriched.tags![0].name).toBe('existing');
    });
  });

  describe('round-trip conversion preserves per-entity tags', () => {
    it('should preserve tool-level string tags through round-trip', () => {
      const dump = minimalDump({
        tools: [
          {
            name: 'search_docs',
            description: 'Search documents',
            tags: ['search', 'documents'],
            inputSchema: { type: 'object' },
          } as any,
        ],
      });

      const doc = contractDumpToMcpDescription(dump);
      expect(doc.tools![0]).toHaveProperty('tags', ['search', 'documents']);

      const restored = mcpDescriptionToContractDump(doc);
      expect(restored.tools[0]).toHaveProperty('tags', ['search', 'documents']);
    });
  });

  describe('v0.8 protocol view projection', () => {
    const multiVersionDocument = {
      $schema: 'https://mcpdesc.org/schema/mcp-description/0.8.0.json',
      mcpdesc: '0.8.0',
      info: { name: 'scoped-server', version: '1.0.0' },
      protocolVersions: ['2025-11-25', '2026-07-28'],
      tools: [
        {
          name: 'run_job',
          description: 'Legacy behavior',
          protocolVersions: ['2025-11-25'],
          inputSchema: { type: 'object' },
        },
        {
          name: 'run_job',
          description: 'Modern behavior',
          protocolVersions: ['2026-07-28'],
          inputSchema: { type: 'object' },
        },
      ],
    };

    it('requires an MCP revision for multi-version processing', () => {
      expect(() => parseAsContractDump(multiVersionDocument)).toThrow(
        /--protocol-version/
      );
    });

    it('processes stable input using its maintained rules', () => {
      const dump = parseAsContractDump(multiVersionDocument, '2026-07-28');
      expect(dump.serverInfo.protocolVersion).toBe('2026-07-28');
      expect(dump.tools[0]).toMatchObject({ description: 'Modern behavior' });
    });
  });

  describe('v0.9 stable protocol view projection', () => {
    const rcDocument = {
      $schema: 'https://mcpdesc.org/schema/mcp-description/0.9.0.json',
      mcpdesc: '0.9.0',
      info: { name: 'rc-server', version: '1.0.0' },
      protocolVersions: ['2025-11-25', '2026-07-28'],
      tools: [
        {
          name: 'run_job',
          description: 'Legacy behavior',
          protocolVersions: ['2025-11-25'],
          inputSchema: { type: 'object' },
        },
        {
          name: 'run_job',
          description: 'Modern behavior',
          protocolVersions: ['2026-07-28'],
          inputSchema: { type: 'object' },
        },
      ],
    };

    it('projects only the declaration effective for the selected revision', () => {
      const view = projectMcpDescriptionView(rcDocument, '2026-07-28');
      expect(view.protocolVersions).toEqual(['2026-07-28']);
      expect(view.tools).toEqual([
        expect.objectContaining({ name: 'run_job', description: 'Modern behavior' }),
      ]);
    });

    it('uses stable 0.9.0 rules for internal diff conversion', () => {
      const dump = parseAsContractDump(rcDocument, '2025-11-25');
      expect(dump.serverInfo.protocolVersion).toBe('2025-11-25');
      expect(dump.tools[0]).toMatchObject({ description: 'Legacy behavior' });
    });
  });

  describe('MCP Description 0.7.0 migration', () => {
    const legacyDocument: McpDescDocument = {
      mcpdesc: '0.7.0',
      info: {
        name: 'legacy-server',
        version: '1.0.0',
        protocolVersion: '2025-11-25',
      },
      transports: [{ type: 'stdio', command: 'legacy-server' }],
      capabilities: { tools: { listChanged: true } },
      tools: [{ name: 'search', inputSchema: { type: 'object' } }],
    };

    it('redirects legacy sources to the historical conversion CLI', () => {
      expect(() => projectMcpDescriptionView(legacyDocument)).toThrow('CLI 2.0.5');
    });
  });
});
