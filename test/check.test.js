import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkDirectory } from '../scripts/check.js';

describe('scripts/check.js', () => {
  it('passes on a clean temp directory and fails on forbidden patterns or CRLF', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'flowops-check-'));
    try {
      const pub = path.join(tmp, 'public');
      fs.mkdirSync(pub);
      fs.writeFileSync(
        path.join(pub, 'ok.js'),
        "localStorage.setItem('flowops_gateway_url', 'http://localhost:8173');\n",
        'utf8'
      );
      assert.equal(checkDirectory(tmp).ok, true);

      fs.writeFileSync(
        path.join(pub, 'bad.js'),
        "el.innerHTML = 'x';\r\nlocalStorage.setItem('secret_key', '123');\nconsole.log('hi'); \n",
        'utf8'
      );
      const res = checkDirectory(tmp);
      assert.equal(res.ok, false);
      assert.ok(res.violations.some((v) => v.includes('innerHTML')));
      assert.ok(res.violations.some((v) => v.includes('CRLF')));
      assert.ok(res.violations.some((v) => v.includes('secret_key')));
      assert.ok(res.violations.some((v) => v.includes('console.log')));
      assert.ok(res.violations.some((v) => v.includes('trailing whitespace')));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
