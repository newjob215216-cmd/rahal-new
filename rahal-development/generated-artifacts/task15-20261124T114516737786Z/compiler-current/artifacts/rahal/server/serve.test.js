const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { createStaticResolver, negotiateLocale, serveStaticFile } = require('./serve');

function responseFor(requestPath, resolver) {
  const response = { statusCode: undefined, headers: undefined, body: '' };
  const res = {
    writeHead(statusCode, headers) {
      response.statusCode = statusCode;
      response.headers = headers;
    },
    end(body = '') {
      response.body = Buffer.isBuffer(body) ? body.toString('utf8') : body;
    },
  };
  serveStaticFile(requestPath, res, resolver);
  return response;
}

async function withFixture(run) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rahal-server-'));
  fs.writeFileSync(path.join(root, 'asset.js'), 'console.log("asset");\n');
  fs.writeFileSync(
    path.join(root, 'index.html'),
    '<!doctype html><div id="root"></div><script defer></script>\n',
  );
  const resolver = createStaticResolver(root);

  try {
    await run(resolver);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test('serves a normal static asset', async () => {
  await withFixture(async (resolver) => {
    const response = responseFor('/asset.js', resolver);
    assert.equal(response.statusCode, 200);
    assert.equal(response.body, 'console.log("asset");\n');
  });
});

test('rejects literal traversal without exposing filesystem contents', async () => {
  await withFixture(async (resolver) => {
    const response = responseFor('/../package.json', resolver);
    assert.equal(response.statusCode, 403);
    assert.equal(response.body, 'Forbidden');
    assert.doesNotMatch(response.body, /rahal-server|package\.json/);
  });
});

test('rejects encoded and multiply encoded traversal', async () => {
  await withFixture(async (resolver) => {
    for (const requestPath of ['/%2e%2e/package.json', '/%252e%252e/package.json']) {
      const response = responseFor(requestPath, resolver);
      assert.equal(response.statusCode, 403);
      assert.equal(response.body, 'Forbidden');
      assert.doesNotMatch(response.body, /package\.json/);
    }
  });
});

test('rejects malformed URI encoding', async () => {
  await withFixture(async (resolver) => {
    const response = responseFor('/asset%ZZ.js', resolver);
    assert.equal(response.statusCode, 400);
    assert.equal(response.body, 'Bad Request');
  });
});

test('falls back to the known index.html for an SPA route', async () => {
  await withFixture(async (resolver) => {
    const response = responseFor('/rides/123', resolver);
    assert.equal(response.statusCode, 200);
    assert.match(response.body, /data-rahal-startup-shell/);
    assert.match(response.body, /Preparing RAHAL/);
  });
});

test('falls back to the web app for auth and authenticated deep links', async () => {
  await withFixture(async (resolver) => {
    for (const requestPath of ['/auth', '/bike/RAHAL-123', '/maintenance/RAHAL-123']) {
      const response = responseFor(requestPath, resolver);
      assert.equal(response.statusCode, 200);
      assert.equal(response.headers['content-type'], 'text/html; charset=utf-8');
      assert.match(response.body, /data-rahal-startup-shell/);
    }
  });
});

test('negotiates only supported locales with query and cookie persistence', () => {
  const request = (headers = {}) => ({ headers });
  assert.deepEqual(
    negotiateLocale(request({ 'accept-language': 'fr-FR, tr-TR;q=0.9, ar;q=0.8' }), new URL('http://localhost/')),
    { locale: 'tr', persist: true },
  );
  assert.deepEqual(
    negotiateLocale(request({ cookie: 'rahal_locale=ar' }), new URL('http://localhost/')),
    { locale: 'ar', persist: false },
  );
  assert.deepEqual(
    negotiateLocale(request({ cookie: 'rahal_locale=tr' }), new URL('http://localhost/?lang=ar')),
    { locale: 'ar', persist: true },
  );
  assert.equal(
    negotiateLocale(request({ 'accept-language': 'fr,de' }), new URL('http://localhost/')).locale,
    'en',
  );
});