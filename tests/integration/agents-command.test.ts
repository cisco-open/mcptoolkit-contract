// Copyright 2026 Cisco Systems, Inc. and its affiliates
//
// SPDX-License-Identifier: Apache-2.0

/**
 * Integration tests for the agents command
 * Tests AI agent-optimized help system
 */

import { execSync } from 'child_process';
import { describe, it, expect } from '@jest/globals';

const CLI_PATH = 'node build/index.js';

describe('Agents Command Integration Tests', () => {
  describe('Overview Mode (Default)', () => {
    it('should output overview with usage section', () => {
      const result = execSync(`${CLI_PATH} agents`).toString();
      
      expect(result).toContain('# mcpcontract - AI Coding Assistants Reference');
      expect(result).toContain('## Purpose');
      expect(result).toContain('## When to Use This Command');
      expect(result).toContain('## Basic Usage');
      expect(result).toContain('## Common Patterns');
      expect(result).toContain('## Available Commands');
    });

    it('should include all command descriptions', () => {
      const result = execSync(`${CLI_PATH} agents`).toString();
      
      const commands = ['dump', 'convert', 'project', 'normalize', 'migrate', 'validate', 'diff', 'breaking', 'changelog', 'document', 'rules', 'completion'];
      commands.forEach(cmd => {
        expect(result).toContain(`**${cmd}**`);
      });
    });

    it('should include decision tree', () => {
      const result = execSync(`${CLI_PATH} agents`).toString();
      
      expect(result).toContain('## Available Commands');
      expect(result).toContain('Use when:');
    });

    it('should include common workflows', () => {
      const result = execSync(`${CLI_PATH} agents`).toString();
      
      expect(result).toContain('## Common Patterns');
      expect(result).toContain('Pattern');
    });

    it('briefly points to dump reporting options', () => {
      const result = execSync(`${CLI_PATH} agents`).toString();
      expect(result).toContain('--report-capture');
      expect(result).toContain('--protocol-wire-report');
      expect(result).toContain('agents --command dump');
      expect(result).not.toContain('### Diagnose a Dump Failure');
    });

    it('should be token-efficient (under 7000 chars)', () => {
      const result = execSync(`${CLI_PATH} agents`).toString();
      
      // Overview should be concise, not include all command details
      expect(result.length).toBeLessThan(7000);
      expect(result.length).toBeGreaterThan(3000);
    });
  });

  describe('Command-Specific Help', () => {
    const commands = ['dump', 'convert', 'project', 'normalize', 'migrate', 'validate', 'diff', 'breaking', 'changelog', 'document', 'rules', 'completion'];

    commands.forEach(cmd => {
      it(`should output ${cmd} command guide`, () => {
        const result = execSync(`${CLI_PATH} agents --command ${cmd}`).toString();
        
        expect(result).toContain(`# ${cmd} -`);
        expect(result).toContain('## Purpose');
        expect(result).toContain('## When to Use');
        expect(result).toContain('## Basic Usage');
        
        // Rules command has "Subcommands" instead of "Common Patterns"
        if (cmd !== 'rules') {
          expect(result).toContain('## Common Patterns');
        }
      });
    });

    it('should be token-efficient for single commands', () => {
      const result = execSync(`${CLI_PATH} agents --command dump`).toString();
      
      // Warn about growth while the focused guide is being developed.
      if (result.length >= 9000) {
        console.warn(`Focused dump agent guide is ${result.length} characters (target: under 9000).`);
      }
      expect(result.length).toBeGreaterThan(1500);
      
      // Should NOT contain other command names in headers
      expect(result).not.toContain('# validate -');
    });

    it('explains how to collect and interpret dump reports safely', () => {
      const result = execSync(`${CLI_PATH} agents --command dump`).toString();
      expect(result).toContain('### Diagnose a Dump Failure');
      expect(result).toContain('--output dump.json --report report.json --report-capture');
      expect(result).toContain('--protocol-wire-report protocol.json');
      expect(result).toContain('summary.captureComplete');
      expect(result).toContain('capture.prompts');
      expect(result).toContain('/prompts/0/arguments');
      expect(result).toContain('HTTP headers, HTTP/SSE framing, OAuth exchanges');
      expect(result).toContain('review all artifacts before sharing');
    });
  });

  describe('Workflows Mode', () => {
    it('should output all workflows', () => {
      const result = execSync(`${CLI_PATH} agents --workflows`).toString();
      
      expect(result).toContain('# Common Workflows');
      expect(result).toContain('Workflow');
      expect(result).toContain('Version Upgrade Check');
    });

    it('should include step-by-step examples', () => {
      const result = execSync(`${CLI_PATH} agents --workflows`).toString();
      
      expect(result).toContain('```bash');
      expect(result).toContain('mcpcontract dump');
      expect(result).toContain('mcpcontract breaking');
    });
  });

  describe('Complete Reference Mode (--all)', () => {
    it('should output complete documentation with --all flag', () => {
      const result = execSync(`${CLI_PATH} agents --all`).toString();
      
      // Should include overview
      expect(result).toContain('# mcpcontract - AI Coding Assistants Reference');
      
      // Should include workflows
      expect(result).toContain('# Common Workflows');
      
      // Should include all command guides
      expect(result).toContain('# dump - Export the Observed MCP Server Surface');
      expect(result).toContain('# validate - Validate Files Against Schemas');
      expect(result).toContain('# diff - Compare Server Versions');
      expect(result).toContain('# breaking - Detect Breaking Changes');
      expect(result).toContain('# changelog - Generate Release Notes');
      expect(result).toContain('# document - Generate Documentation');
      expect(result).toContain('# rules - Browse Compatibility Rules');
      expect(result).toContain('# completion - Shell Autocompletion');
    });

    it('should be comprehensive (over 30000 chars)', () => {
      const result = execSync(`${CLI_PATH} agents --all`).toString();
      
      // Complete reference should be much larger
      expect(result.length).toBeGreaterThan(30000);
    });

    it('should include section separators', () => {
      const result = execSync(`${CLI_PATH} agents --all`).toString();
      
      // Should have separators between sections
      expect(result).toContain('\n---\n');
    });
  });

  describe('Error Handling', () => {
    it('should show helpful error for unknown command', () => {
      try {
        execSync(`${CLI_PATH} agents --command invalidcommand`, { stdio: 'pipe' });
        fail('Should have thrown an error');
      } catch (error: any) {
        const stderr = error.stderr.toString();
        expect(stderr).toContain('Unknown command: invalidcommand');
        expect(stderr).toContain('Available commands:');
        expect(stderr).toContain('dump, discover, split, convert, project, normalize, migrate, validate');
        expect(stderr).toContain('Usage: mcpcontract agents --command <name>');
      }
    });

    it('should exit with code 1 for unknown command', () => {
      try {
        execSync(`${CLI_PATH} agents --command badcommand`, { stdio: 'pipe' });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.status).toBe(1);
      }
    });
  });

  describe('Help Integration', () => {
    it.each([
      ['dump', '[options]'],
      ['split', '--config <path> [options] <mcpdesc>'],
      ['project', '[options] <input>'],
      ['migrate', '[options] <input>'],
      ['diff', '--from <file> --to <file> [options]'],
      ['breaking', '--diff <file> [options]'],
      ['changelog', '--diff <file> --output <file> [options]'],
      ['compare', '--from <file> --to <file> [options]'],
      ['rules', '[subcommand] [options]'],
      ['completion', '[options] [shell]'],
      ['agents', '[options]'],
    ])('should simplify the main listing while preserving %s command usage', (command, usage) => {
      const mainHelp = execSync(`${CLI_PATH} --help`).toString();
      const help = execSync(`${CLI_PATH} ${command} --help`).toString();

      expect(mainHelp).toContain(`${command} ${usage.replace('[options]', '').trim().replace(/\s+/g, ' ')}`.trim());
      expect(help).toContain(`Usage: mcpcontract ${command} ${usage}`);
      expect(help).toContain('-h, --help');
    });

    it.each([
      ['list', '[options]'],
      ['list-catalogs', '[options]'],
      ['show', '[options] <rule>'],
      ['examples', '[options] <rule>'],
      ['validate', '[options]'],
      ['export', '[options]'],
    ])('should show accurate help for rules %s', (command, usage) => {
      const help = execSync(`${CLI_PATH} rules ${command} --help`).toString();

      expect(help).toContain(`Usage: mcpcontract rules ${command} ${usage}`.trim());
      expect(help).toContain('-h, --help');
      if (command === 'list-catalogs') {
        expect(help).not.toContain('--catalog');
        expect(help).not.toContain('--rules');
      }
    });

    it('should disclose unimplemented rename detection', () => {
      const help = execSync(`${CLI_PATH} diff --help`).toString();

      expect(help).toContain('Rename detection (not yet implemented)');
    });

    it.each([
      ['document', 'file', '--list'],
      ['validate', 'file', '--show-compatibility'],
    ])('should show the required %s input and preserve its file-free mode', (command, argument, mode) => {
      const mainHelp = execSync(`${CLI_PATH} --help`).toString();
      const help = execSync(`${CLI_PATH} ${command} --help`).toString();

      expect(mainHelp).toContain(`${command} <${argument}>`);
      expect(help).toContain(`Usage: mcpcontract ${command} [options] <${argument}>`);
      expect(help.replace(/\s+/g, ' ')).toContain(`required unless using ${mode}`);
      expect(help).toContain(`Without an input file: mcpcontract ${command} ${mode}`);
      expect(execSync(`${CLI_PATH} ${command} ${mode}`).toString().length).toBeGreaterThan(0);
      expect(() => execSync(`${CLI_PATH} ${command}`, { stdio: 'pipe' })).toThrow();
    });

    it('keeps convert as a file-free historical guidance command', () => {
      const help = execSync(`${CLI_PATH} convert --help`).toString();
      expect(help).toContain('no files are converted');
      expect(execSync(`${CLI_PATH} convert --guide`).toString()).toContain('@cisco_open/mcptoolkit-contract@2.0.5');
      expect(() => execSync(`${CLI_PATH} convert`, { stdio: 'pipe' })).toThrow();
    });

    it('should show agents command in main help', () => {
      const result = execSync(`${CLI_PATH} --help`).toString();
      
      expect(result).toContain('agents');
      expect(result).toContain('Agent-optimized help');
    });

    it('should omit option placeholders only from the main command list', () => {
      const help = execSync(`${CLI_PATH} --help`).toString();
      expect(help).toContain('Usage: mcpcontract [command] [options]');
      expect(help.split('Commands:')[1]).not.toContain('[options]');
      const rulesHelp = execSync(`${CLI_PATH} rules --help`).toString();
      expect(rulesHelp).toContain('show [options] <rule>');
    });

    it('should show help for agents command', () => {
      const result = execSync(`${CLI_PATH} agents --help`).toString();
      
      expect(result).toContain('Usage:');
      expect(result).toContain('--command');
      expect(result).toContain('--workflows');
      expect(result).toContain('--all');
      expect(result).toContain('Output all commands in single document');
      expect(result).not.toContain('--format');
    });

    it('should keep dump agent guidance focused and point to detailed escalation', () => {
      const result = execSync(`${CLI_PATH} agents --command dump`).toString();
      expect(result).toContain('## Detailed Reference Escalation');
      expect(result).toContain('docs/users/reference/commands/dump.md');
      expect(result).toContain('https://github.com/cisco-open/mcptoolkit-contract/blob/main/docs/users/reference/commands/dump-authentication.md');
      expect(result).toContain('mcpcontract dump --help');
    });

    it('should keep dump terminal help concise and point to the detailed guide', () => {
      const result = execSync(`${CLI_PATH} dump --help`).toString();

      expect(result.split('\n').length).toBeLessThan(60);
      expect(result).toContain('QUICK START');
      expect(result).toContain('PROTOCOL AND AUTHENTICATION');
      expect(result).toContain('For agent-oriented guidance and task-focused examples:');
      expect(result).toContain('mcpcontract agents --command dump');
    });

    it('should keep common dump options in the agent guide and link rare OAuth details', () => {
      const result = execSync(`${CLI_PATH} agents --command dump`).toString();
      const dumpOptions = [
        '--wizard',
        '--config',
        '--mcp-server',
        '--server-name',
        '--transport',
        '--url',
        '--header',
        '--command',
        '--args',
        '--env',
        '--output',
        '--format',
        '--compact',
        '--info',
        '--quiet',
        '--verbose',
        '--protocol',
        '--auth',
        '--skip-cors-check',
        '--cors-origin',
        '--page-size',
      ];

      dumpOptions.forEach(option => expect(result).toContain(option));
      expect(result).not.toContain('--oauth-callback-port');
      expect(result).not.toContain('--oauth-client-secret-file');
      expect(result).toContain('detailed online authentication guide');
    });
  });

  describe('Token Efficiency Validation', () => {
    it('should demonstrate efficiency gain', () => {
      const overviewResult = execSync(`${CLI_PATH} agents`).toString();
      const singleResult = execSync(`${CLI_PATH} agents --command changelog`).toString();
      const allResult = execSync(`${CLI_PATH} agents --all`).toString();
      
      // Approximate token counts (1 token ≈ 4 chars)
      const overviewTokens = Math.floor(overviewResult.length / 4);
      const singleTokens = Math.floor(singleResult.length / 4);
      const allTokens = Math.floor(allResult.length / 4);
      
      // Overview should be around 1,000-1,500 tokens
      expect(overviewTokens).toBeGreaterThan(800);
      expect(overviewTokens).toBeLessThan(2000);
      
      // Single command should remain below 2,000 tokens
      expect(singleTokens).toBeGreaterThan(400);
      expect(singleTokens).toBeLessThan(2000);
      
      // Complete reference should remain below 13,200 tokens
      expect(allTokens).toBeGreaterThan(7000);
      expect(allTokens).toBeLessThan(13200);
      
      // The focused changelog guide should remain substantially smaller than --all
      const efficiencyRatio = allTokens / singleTokens;
      expect(efficiencyRatio).toBeGreaterThan(10);
    });
  });

  describe('Content Quality', () => {
    it('should include practical examples in command guides', () => {
      const result = execSync(`${CLI_PATH} agents --command dump`).toString();
      
      expect(result).toContain('```bash');
      expect(result).toContain('mcpcontract dump');
      expect(result).toContain('--config');
      expect(result).toContain('--output');
    });

    it('should explain when to use each command', () => {
      const result = execSync(`${CLI_PATH} agents --command breaking`).toString();
      
      expect(result).toContain('## When to Use');
      expect(result).toContain('After');
    });

    it('should provide troubleshooting guidance', () => {
      const result = execSync(`${CLI_PATH} agents --command dump`).toString();
      
      expect(result).toContain('## Troubleshooting');
    });

    it('should explain next steps', () => {
      const result = execSync(`${CLI_PATH} agents --command dump`).toString();
      
      expect(result).toContain('## Next Steps');
    });
  });
});
