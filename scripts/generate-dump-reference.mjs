import { writeFile } from 'node:fs/promises';
import { dumpCommand } from '../build/commands/dump.js';
import { buildDumpReference, renderDumpMarkdown } from '../build/lib/dump-reference.js';

const reference = buildDumpReference(dumpCommand());
const page = renderDumpMarkdown(reference).trimEnd() + '\n';

await writeFile(new URL('../docs/users/reference/commands/dump.md', import.meta.url), page, 'utf8');
console.log('Generated dump reference.');
