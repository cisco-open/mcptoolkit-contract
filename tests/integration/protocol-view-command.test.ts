// Copyright 2026 Cisco Systems, Inc. and its affiliates
//
// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it } from '@jest/globals';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const fixture = resolve('tests/fixtures/dumps/multi-protocol.mcpdesc.json');
const cliArguments = ['build/index.js', 'diff', '--from', fixture, '--to', fixture, '--quiet'];

describe('effective protocol view command selection', () => {
  it('rejects ambiguous multi-version input without a selected view', () => {
    const result = spawnSync('node', cliArguments, { encoding: 'utf8' });

    expect(result.status).toBe(2);
    expect(result.stderr).toContain('select one with --protocol-version');
  });

  it('diffs the selected effective protocol view', () => {
    const output = execFileSync(
      'node',
      [...cliArguments, '--protocol-version', '2026-07-28'],
      { encoding: 'utf8' }
    );
    const result = JSON.parse(output);

    expect(result.changes).toEqual([]);
    expect(result.metadata.old.protocolVersion).toBe('2026-07-28');
    expect(result.metadata.new.protocolVersion).toBe('2026-07-28');
  });

  it('compares the selected effective protocol view', () => {
    const output = execFileSync(
      'node',
      [
        'build/index.js',
        'compare',
        '--from',
        fixture,
        '--to',
        fixture,
        '--protocol-version',
        '2026-07-28',
        '--quiet',
        '--exit-zero',
      ],
      { encoding: 'utf8' }
    );

    expect(output).toContain('PATCH release with 0 changes');
  });

  it('requires a selected view when documenting a multi-version description', () => {
    const ambiguous = spawnSync(
      'node',
      ['build/index.js', 'document', fixture, '--quiet'],
      { encoding: 'utf8' }
    );
    expect(ambiguous.status).toBe(1);
    expect(ambiguous.stderr).toContain('select one with --protocol-version');

    const output = execFileSync(
      'node',
      [
        'build/index.js',
        'document',
        fixture,
        '--protocol-version',
        '2026-07-28',
        '--quiet',
      ],
      { encoding: 'utf8' }
    );
    expect(output).toContain('MCP Specifications:** 2026-07-28');
    expect(output).toContain('Modern behavior');
    expect(output).not.toContain('Legacy behavior');
  });
});

describe('Everything capture regression', () => {
  for (const [view, version] of [['modern', '2026-07-28'], ['legacy', '2025-11-25']]) {
    it(`compares the ${view} captures in both directions`, () => {
      const directory = mkdtempSync(join(tmpdir(), 'everything-compare-'));
      try {
        const oldFile = resolve(`tests/fixtures/everything/old-${view}.json`);
        const newFile = resolve(`tests/fixtures/everything/new-${view}.json`);
        for (const reverse of [false, true]) {
          const diffFile = join(directory, 'diff.json');
          const breakingFile = join(directory, 'breaking.json');
          const result = spawnSync('node', [
            'build/index.js', 'compare', '--from', reverse ? newFile : oldFile,
            '--to', reverse ? oldFile : newFile, '--protocol-version', version,
            '--emit-diff', diffFile, '--emit-breaking', breakingFile, '--quiet', '--suggest-version',
          ], { encoding: 'utf8' });
          expect(result.stderr).toBe('');
          expect(result.status).toBe(view === 'modern' && reverse ? 1 : 0);
          const diff = JSON.parse(readFileSync(diffFile, 'utf8'));
          const breaking = JSON.parse(readFileSync(breakingFile, 'utf8'));
          expect(diff.changes).toContainEqual(expect.objectContaining({ changeType: 'instructions-changed' }));
          expect(breaking.changes).toContainEqual(expect.objectContaining({ changeType: 'instructions-changed', breaking: false }));
          if (view === 'modern') {
            expect(diff.changes).toContainEqual(expect.objectContaining({
              changeType: reverse ? 'capability-removed' : 'capability-added',
              path: 'serverInfo.capabilities.extensions[io.modelcontextprotocol/events]',
            }));
            expect(diff.changes).toContainEqual(expect.objectContaining({ changeType: reverse ? 'tool-removed' : 'tool-added' }));
            expect(breaking.versioningSuggestion.recommendedBump).toBe(reverse ? 'major' : 'minor');
          } else {
            expect(diff.changes.map((change: { changeType: string }) => change.changeType)).toEqual(['instructions-changed']);
            expect(breaking.versioningSuggestion.recommendedBump).toBe('patch');
          }
          expect(result.stdout).toContain('instructions');
          for (const [file, schema] of [[diffFile, 'diff'], [breakingFile, 'diff-breaking']]) {
            const validation = spawnSync('node', ['build/index.js', 'validate', file, '--schema', schema], { encoding: 'utf8' });
            expect(validation.status).toBe(0);
          }
        }
      } finally {
        rmSync(directory, { recursive: true, force: true });
      }
    });
  }
});
