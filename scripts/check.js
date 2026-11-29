import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const ALLOWED_LOCAL_STORAGE_KEYS = new Set([
  'flowops_gateway_url',
  'flowops_route_name'
]);

const SKIP_DIRS = new Set(['.git', 'node_modules']);

const FORBIDDEN_PUBLIC_PATTERNS = [
  { name: 'innerHTML', regex: /\binnerHTML\b/ },
  { name: 'eval(', regex: /\beval\s*\(/ },
  { name: 'document.write', regex: /\bdocument\.write\b/ },
  { name: 'sessionStorage', regex: /\bsessionStorage\b/ },
  { name: 'console.log', regex: /\bconsole\.log\b/ }
];

function walkFiles(dir, rootDir, out = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, rootDir, out);
    } else if (entry.isFile()) {
      out.push({
        fullPath,
        relPath: path.relative(rootDir, fullPath).replace(/\\/g, '/')
      });
    }
  }
  return out;
}

function checkLocalStorageCalls(content, relPath, violations) {
  const lsRegex = /\blocalStorage\b([^\n;]*)/g;
  let match;
  while ((match = lsRegex.exec(content)) !== null) {
    const snippet = match[0];
    const lineNum = content.slice(0, match.index).split('\n').length;
    const callMatch = /^\blocalStorage\.(getItem|setItem|removeItem)\(\s*(['"])([^'"]+)\2/.exec(snippet);
    if (!callMatch) {
      violations.push(`${relPath}:${lineNum}: disallowed localStorage usage "${snippet.trim()}"`);
      continue;
    }
    const key = callMatch[3];
    if (!ALLOWED_LOCAL_STORAGE_KEYS.has(key)) {
      violations.push(`${relPath}:${lineNum}: disallowed localStorage key "${key}"`);
    }
  }
}

/**
 * Check a project directory for security, storage, line ending, and whitespace rules.
 */
export function checkDirectory(rootDir) {
  const violations = [];
  const files = walkFiles(rootDir, rootDir);

  for (const { fullPath, relPath } of files) {
    const content = fs.readFileSync(fullPath, 'utf8');

    if (content.includes('\r\n')) {
      violations.push(`${relPath}: contains CRLF line endings`);
    }

    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      if (/[ \t]+$/.test(lines[i])) {
        violations.push(`${relPath}:${i + 1}: trailing whitespace`);
      }
    }

    if (relPath === 'public' || relPath.startsWith('public/')) {
      for (const rule of FORBIDDEN_PUBLIC_PATTERNS) {
        if (rule.regex.test(content)) {
          violations.push(`${relPath}: forbidden pattern "${rule.name}"`);
        }
      }
      checkLocalStorageCalls(content, relPath, violations);
    }
  }

  return { ok: violations.length === 0, violations };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const rootDir = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
  const result = checkDirectory(rootDir);
  if (!result.ok) {
    console.error('Quality check failed with the following violations:');
    for (const v of result.violations) {
      console.error(`  - ${v}`);
    }
    process.exit(1);
  }
  console.log('All quality checks passed.');
}
