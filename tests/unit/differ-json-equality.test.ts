// Copyright 2026 Cisco Systems, Inc. and its affiliates
//
// SPDX-License-Identifier: Apache-2.0

import { describe, it, expect } from '@jest/globals';
import { Differ } from '../../src/lib/differ.js';
import { RulesEngine } from '../../src/lib/rules-engine.js';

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

describe('server capability and instruction changes', () => {
  async function compare(from: Record<string, unknown>, to: Record<string, unknown>) {
    const makeDump = (serverInfo: Record<string, unknown>) => ({
      serverInfo: { name: 'test', version: '1.0.0', protocolVersion: '2026-07-28', ...serverInfo },
      tools: [], prompts: [], resources: [], resourceTemplates: [],
    });
    const diff = await new Differ().compareDumps(makeDump(from), makeDump(to), 'from', 'to');
    const analysis = new RulesEngine('rules/breaking-changes.yaml').analyze(diff, 'diff', 'rules/breaking-changes.yaml');
    return { diff, analysis };
  }

  it('detects individual extension additions, removals, and changed payloads with directional rules', async () => {
    const before = { capabilities: { extensions: { stable: { nested: { first: 1, second: 2 } }, removed: {}, changed: { version: 1 } } } };
    const after = { capabilities: { extensions: { stable: { nested: { second: 2, first: 1 } }, added: {}, changed: { version: 2 } } } };
    const { analysis } = await compare(before, after);
    expect(analysis.changes.map(({ path, changeType, breaking, from, to }) => ({ path, changeType, breaking, from, to }))).toEqual([
      { path: 'serverInfo.capabilities.extensions[removed]', changeType: 'capability-removed', breaking: true, from: {}, to: null },
      { path: 'serverInfo.capabilities.extensions[changed]', changeType: 'extension-changed', breaking: true, from: { version: 1 }, to: { version: 2 } },
      { path: 'serverInfo.capabilities.extensions[added]', changeType: 'capability-added', breaking: false, from: null, to: {} },
    ]);
    const reverse = await compare(after, before);
    expect(reverse.analysis.changes.find(change => change.path.endsWith('[added]'))?.breaking).toBe(true);
    expect(reverse.analysis.changes.find(change => change.path.endsWith('[removed]'))?.breaking).toBe(false);
    expect((await compare({}, { capabilities: { extensions: { added: {} } } })).analysis.changes[0].breaking).toBe(false);
  });

  it('detects completion capability additions, removals, and nested modifications', async () => {
    const completion = { capabilities: { completions: { feature: { value: 1 } } } };
    expect((await compare({}, completion)).analysis.changes[0]).toMatchObject({ changeType: 'capability-added', breaking: false });
    expect((await compare(completion, {})).analysis.changes[0]).toMatchObject({ changeType: 'capability-removed', breaking: true });
    expect((await compare(completion, { capabilities: { completions: { feature: { value: 2 } } } })).diff.changes[0])
      .toMatchObject({ changeType: 'capability-property-changed', from: { value: 1 }, to: { value: 2 } });
    expect((await compare(completion, JSON.parse(JSON.stringify(completion)))).diff.changes).toEqual([]);
  });

  it('reports instruction additions, removals, and modifications as requiring review', async () => {
    for (const [from, to] of [[undefined, 'new'], ['old', undefined], ['old', 'new'], ['', 'new']]) {
      const { analysis } = await compare({ instructions: from }, { instructions: to });
      expect(analysis.changes[0]).toMatchObject({
        changeType: 'instructions-changed', from: from ?? null, to: to ?? null,
        breaking: false, severity: 'info', impact: { level: 'medium' },
      });
      expect(analysis.versioningSuggestion.recommendedBump).toBe('patch');
    }
    expect((await compare({ instructions: 'same' }, { instructions: 'same' })).diff.changes).toEqual([]);
  });
});
