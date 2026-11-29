import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { resolvePublicPath } from '../serve.js';

describe('serve resolvePublicPath', () => {
  const root = path.resolve('/tmp/demo-public');

  it('resolves valid paths inside root', () => {
    assert.equal(resolvePublicPath('/', root), path.join(root, 'index.html'));
    assert.equal(resolvePublicPath('/styles.css?v=1', root), path.join(root, 'styles.css'));
    assert.equal(resolvePublicPath('/lib/client.js', root), path.join(root, 'lib', 'client.js'));
  });

  it('blocks path traversal, encoded traversal, backslashes, and null bytes', () => {
    assert.equal(resolvePublicPath('/../package.json', root), null);
    assert.equal(resolvePublicPath('/%2e%2e/package.json', root), null);
    assert.equal(resolvePublicPath('/..%2fpackage.json', root), null);
    assert.equal(resolvePublicPath('/lib\\..\\..\\secret', root), null);
    assert.equal(resolvePublicPath('/index.html%00.js', root), null);
    assert.equal(resolvePublicPath('/index.html\0.js', root), null);
    assert.equal(resolvePublicPath('/%E0%A4%A', root), null);
  });
});
