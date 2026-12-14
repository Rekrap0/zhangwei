const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../pages/api/search.js'), 'utf8')
  .replace('export default async function handler', 'async function handler');
const handler = new Function(`${source}; return handler;`)();

test('normalizes Geekflare results and returns internal-only fallback when credits are exhausted', async () => {
  const originalFetch = global.fetch;
  const originalKey = process.env.GEEKFLARE_API_KEY;
  const originalError = console.error;
  process.env.GEEKFLARE_API_KEY = 'test-key';
  console.error = () => {};

  const invoke = async (fetchImpl) => {
    global.fetch = fetchImpl;
    const res = {
      statusCode: 0,
      body: null,
      status(code) { this.statusCode = code; return this; },
      json(body) { this.body = body; return this; },
    };
    await handler({ query: { query: '张薇' } }, res);
    return res;
  };

  try {
    let request;
    const mapped = await invoke(async (url, options) => {
      request = { url, options };
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: [
            { title: 'Result', url: 'https://example.com', snippet: 'Summary' },
            { title: 'Invalid', url: null },
          ],
        }),
      };
    });
    assert.equal(request.url, 'https://api.geekflare.com/search');
    assert.equal(request.options.headers['x-api-key'], 'test-key');
    assert.deepEqual(mapped.body, {
      results: [{ title: 'Result', url: 'https://example.com', content: 'Summary' }],
    });

    const exhausted = await invoke(async () => ({
      ok: false,
      status: 402,
      json: async () => { throw new Error('402 response should not need JSON'); },
    }));
    assert.equal(exhausted.statusCode, 200);
    assert.deepEqual(exhausted.body, { results: [] });
  } finally {
    global.fetch = originalFetch;
    console.error = originalError;
    if (originalKey === undefined) delete process.env.GEEKFLARE_API_KEY;
    else process.env.GEEKFLARE_API_KEY = originalKey;
  }
});
