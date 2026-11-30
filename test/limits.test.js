// R3 (Exercise 5): a request body over the 20 kb limit is the client's mistake, so it must get
// 413 Payload Too Large with a sentence, not 500 "Something went wrong on our side".
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { httpWorld } = require('./helpers');

describe('request size limit', () => {
  let h;
  before(async () => { h = await httpWorld(); });
  after(() => h.close());

  test('R3 AC-16 a JSON body over 20 kb answers 413 with a readable sentence', async () => {
    const big = { email: 'a@test.dev', password: 'x'.repeat(25 * 1024) };
    const res = await h.call('POST', '/api/auth/signin', { body: big });
    assert.equal(res.status, 413);
    assert.match(res.body.error, /too large/i);
  });
});
