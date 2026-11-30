// R4 (Exercise 5): an event that has already started is hidden from the list (AC-5),
// so nobody may take a place at it through the API or the MCP tool either.
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { world } = require('./helpers');

describe('registering for a past event', () => {
  let w;
  before(async () => { w = await world(); });
  after(() => w.db.close());

  test('R4 AC-5 registering for an event that already started is refused with conflict, and nothing is saved', async () => {
    const event = await w.event();
    await w.db.query("UPDATE events SET starts_at = now() - interval '2 days' WHERE id = $1", [event.id]);
    await assert.rejects(w.services.events.register(w.member, event.id), { kind: 'conflict' });
    const mine = await w.services.events.myRegistrations(w.member);
    assert.equal(mine.some((r) => r.eventId === event.id), false);
  });
});
