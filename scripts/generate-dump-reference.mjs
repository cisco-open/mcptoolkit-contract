import { readFile, writeFile } from 'node:fs/promises';
import { dumpCommand } from '../build/commands/dump.js';
import { buildDumpReference, renderDumpMarkdown } from '../build/lib/dump-reference.js';

const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const reference = buildDumpReference(dumpCommand(), packageJson.version);
const page = renderDumpMarkdown(reference) + '\n## Stable and preview versions\n\nThe generated status above describes this package build. Stable and preview pages must be rebuilt from the corresponding release tag; do not treat a moving `main` checkout as a durable stable reference.\n';

await writeFile(new URL('../docs/users/reference/commands/dump.md', import.meta.url), page, 'utf8');
console.log(`Generated dump reference for mcpcontract ${packageJson.version}.`);
