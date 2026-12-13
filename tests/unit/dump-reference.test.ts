import { readFileSync } from 'node:fs';
import { describe, expect, it } from '@jest/globals';
import { dumpCommand } from '../../src/commands/dump.js';
import {
  buildDumpReference,
  renderDumpAgentReference,
  renderDumpMarkdown,
  renderDumpTerminal,
} from '../../src/lib/dump-reference.js';

const packageJson = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

describe('dump reference framework', () => {
  const reference = buildDumpReference(dumpCommand(), packageJson.version);

  it('derives every dump option from Commander metadata', () => {
    expect(reference.options.length).toBeGreaterThanOrEqual(30);

    for (const option of reference.options) {
      expect(option.flags).toContain('--');
      expect(option.description.length).toBeGreaterThan(0);
    }
  });

  it('includes every dump option in terminal, agent, and web output', () => {
    const terminal = renderDumpTerminal(reference);
    const agent = renderDumpAgentReference(reference);
    const web = renderDumpMarkdown(reference);

    for (const option of reference.options) {
      expect(terminal).toContain(option.description);
      expect(agent).toContain(option.flags);
      expect(web).toContain(option.flags);
    }
  });

  it('exports a parseable JSON dump reference for agents', () => {
    const json = JSON.stringify(reference);
    const parsed = JSON.parse(json);

    expect(parsed.name).toBe('dump');
    expect(parsed.status).toBe(packageJson.version.includes('-') ? 'preview' : 'stable');
    expect(parsed.options).toHaveLength(reference.options.length);
  });

  it('keeps the generated dump page synchronized with the shared metadata', () => {
    const current = readFileSync('docs/users/reference/commands/dump.md', 'utf8');
    expect(current).toContain(renderDumpMarkdown(reference).trim());
  });
});
