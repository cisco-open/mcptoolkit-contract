import { readFileSync } from 'node:fs';
import { describe, expect, it } from '@jest/globals';
import { dumpCommand } from '../../src/commands/dump.js';
import {
  buildDumpReference,
  renderDumpMarkdown,
  renderDumpTerminal,
} from '../../src/lib/dump-reference.js';

const packageJson = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };

describe('dump reference framework', () => {
  const reference = buildDumpReference(dumpCommand());

  it('derives every dump option from Commander metadata', () => {
    expect(reference.options.length).toBeGreaterThanOrEqual(30);

    for (const option of reference.options) {
      expect(option.flags).toContain('--');
      expect(option.description.length).toBeGreaterThan(0);
    }
  });

  it('includes every dump option in terminal and web output', () => {
    const terminal = renderDumpTerminal(reference);
    const web = renderDumpMarkdown(reference);

    for (const option of reference.options) {
      expect(terminal).toContain(option.description);
      expect(web).toContain(option.flags);
    }
  });

  it('keeps the generated dump page synchronized with the shared metadata', () => {
    const current = readFileSync('docs/users/reference/commands/dump.md', 'utf8');
    expect(current).toBe(renderDumpMarkdown(reference).trimEnd() + '\n');
  });

  it('does not embed the CLI package version or release status in the command page', () => {
    const web = renderDumpMarkdown(reference);
    expect(web).not.toContain(packageJson.version);
    expect(web).not.toContain('CLI package:');
    expect(web).not.toContain('Status: **');
  });

  it('keeps rare OAuth details in the dedicated online guide', () => {
    const guide = readFileSync('docs/users/reference/commands/dump-authentication.md', 'utf8');
    expect(guide).toContain('--oauth-callback-url');
    expect(guide).toContain('--oauth-client-secret-file');
    expect(guide).toContain('Dynamic Client Registration');
    expect(renderDumpMarkdown(reference)).toContain('[Dump Authentication and OAuth](dump-authentication.md)');
  });
});
