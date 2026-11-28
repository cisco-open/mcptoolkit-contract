// Copyright 2026 Cisco Systems, Inc. and its affiliates
//
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect } from '@jest/globals';
import { Differ } from '../../src/lib/differ.js';

function dumpWithTool(tool: Record<string, unknown>): any {
  return {
    serverInfo: { name: 'test-server', version: '1.0.0' },
    capabilities: { tools: {} },
    tools: [{ name: 'job', description: 'Get job', ...tool }],
    prompts: [],
    resources: [],
    resourceTemplates: [],
  };
}

async function toolChanges(fromTool: Record<string, unknown>, toTool: Record<string, unknown>) {
  const result = await new Differ({ detectRenames: false }).compare(
    dumpWithTool(fromTool),
    dumpWithTool(toTool),
    'from.json',
    'to.json'
  );
  return result.changes.map(change => change.changeType);
}

describe('Differ JSON value comparison', () => {
  it('ignores key order inside outputSchema', async () => {
    const changes = await toolChanges(
      { outputSchema: { type: 'object', description: 'Job', properties: { id: { type: 'string', description: 'Id' } } } },
      { outputSchema: { properties: { id: { description: 'Id', type: 'string' } }, description: 'Job', type: 'object' } }
    );

    expect(changes).toEqual([]);
  });

  it('still detects outputSchema value changes', async () => {
    const changes = await toolChanges(
      { outputSchema: { type: 'object', properties: { id: { type: 'string' } } } },
      { outputSchema: { type: 'object', properties: { id: { type: 'number' } } } }
    );

    expect(changes).toEqual(['tool-output-schema-changed']);
  });

  it('treats enum reordering as no change', async () => {
    const schema = (values: string[]) => ({
      inputSchema: { type: 'object', properties: { size: { type: 'string', enum: values } } },
    });

    expect(await toolChanges(schema(['small', 'large']), schema(['large', 'small']))).toEqual([]);
    expect(await toolChanges(schema(['small', 'large']), schema(['small', 'medium', 'large'])))
      .toEqual(['parameter-enum-values-changed']);
  });

  it('keeps array order significant for examples', async () => {
    const changes = await toolChanges(
      { responseExamples: [{ a: 1 }, { b: 2 }] },
      { responseExamples: [{ b: 2 }, { a: 1 }] }
    );

    expect(changes).toEqual(['tool-response-examples-changed']);
  });
});
