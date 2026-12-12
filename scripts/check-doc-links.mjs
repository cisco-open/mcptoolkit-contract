import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const ignoredDirs = new Set(['node_modules', '.git', 'build']);

async function markdownFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!ignoredDirs.has(entry.name)) {
        files.push(...await markdownFiles(path.join(directory, entry.name)));
      }
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      files.push(path.join(directory, entry.name));
    }
  }
  return files;
}

function githubSlug(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/<[^>]*>/g, '')
    .replace(/[`*_~]/g, '')
    .replace(/[^\p{L}\p{N}\p{M}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function headingFragments(file) {
  const content = await readFile(file, 'utf8');
  const fragments = new Set();
  const counts = new Map();
  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^#{1,6}\s+(.*)$/);
    if (!match) continue;
    const base = githubSlug(match[1]);
    const count = counts.get(base) ?? 0;
    counts.set(base, count + 1);
    fragments.add(count === 0 ? base : `${base}-${count}`);
  }
  for (const match of content.matchAll(/<a\s+(?:name|id)=["']([^"']+)["']/gi)) {
    fragments.add(match[1]);
  }
  return fragments;
}

const files = [
  path.join(root, 'README.md'),
  path.join(root, 'docs', '101-tutorial.md'),
  path.join(root, 'docs', 'versions-and-selectors.md'),
  ...await markdownFiles(path.join(root, 'docs', 'users')),
];
let failures = 0;

for (const file of files) {
  const content = await readFile(file, 'utf8');
  const links = content.matchAll(/(?:!?)\[[^\]]*\]\(([^)]+)\)/g);
  for (const match of links) {
    let destination = match[1].trim();
    if (destination.startsWith('<') && destination.endsWith('>')) {
      destination = destination.slice(1, -1);
    }
    destination = destination.split(/\s+["'][^"']*["']$/)[0];
    if (/^(?:https?:|mailto:|tel:)/i.test(destination)) continue;

    const hashIndex = destination.indexOf('#');
    const targetText = hashIndex >= 0 ? destination.slice(0, hashIndex) : destination;
    const fragment = hashIndex >= 0 ? decodeURIComponent(destination.slice(hashIndex + 1)) : '';
    if (!targetText && fragment) {
      if (file.includes(`${path.sep}docs${path.sep}users${path.sep}examples${path.sep}`)) continue;
      if (!(await headingFragments(file)).has(githubSlug(fragment))) {
        failures += 1;
        console.error(`BROKEN ANCHOR: ${path.relative(root, file)} -> #${fragment}`);
      }
      continue;
    }

    const targetUrl = decodeURIComponent(targetText);
    let target;
    if (path.isAbsolute(targetUrl)) {
      target = path.join(root, targetUrl);
    } else {
      target = path.resolve(path.dirname(file), targetUrl);
    }

    let exists = false;
    try {
      const info = await stat(target);
      exists = info.isFile() || info.isDirectory();
    } catch {
      exists = false;
    }

    if (exists && fragment) {
      const markdownTarget = (await stat(target)).isDirectory()
        ? path.join(target, 'README.md')
        : target;
      if (markdownTarget.endsWith('.md') && !markdownTarget.includes(`${path.sep}docs${path.sep}users${path.sep}examples${path.sep}`)) {
        const fragments = await headingFragments(markdownTarget);
        if (!fragments.has(githubSlug(fragment))) {
          failures += 1;
          console.error(`BROKEN ANCHOR: ${path.relative(root, file)} -> ${targetUrl}#${fragment}`);
        }
      }
    } else if (!exists) {
      failures += 1;
      console.error(`BROKEN LINK: ${path.relative(root, file)} -> ${targetUrl}`);
    }
  }
}

if (failures > 0) {
  console.error(`Found ${failures} broken Markdown link(s) or anchor(s).`);
  process.exit(1);
}

console.log(`Checked ${files.length} Markdown files; all local links and fragments resolve.`);
