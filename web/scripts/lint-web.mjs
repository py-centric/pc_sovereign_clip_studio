import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.cwd(), 'src');
const exts = new Set(['.ts', '.tsx', '.css', '.html', '.json']);
const errors = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (exts.has(path.extname(entry.name))) {
      const content = fs.readFileSync(full, 'utf8');
      if (content.includes('\u2014') || content.includes('\u2013')) {
        errors.push(`Forbidden em-dash/en-dash in ${path.relative(process.cwd(), full)}`);
      }
      if (/transition\s*:\s*all\b/i.test(content)) {
        errors.push(`Forbidden 'transition: all' in ${path.relative(process.cwd(), full)}`);
      }
      if (/\bcalm[-_\s]?mode\b/i.test(content) || /\bwhimsical\b/i.test(content)) {
        errors.push(`Forbidden non-enterprise theme token in ${path.relative(process.cwd(), full)}`);
      }
    }
  }
}

walk(root);

if (errors.length > 0) {
  console.error('Web lint failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}

console.log('OK: web lint passed (0 em/en-dashes, 0 transition:all, 0 non-enterprise theme tokens)');
