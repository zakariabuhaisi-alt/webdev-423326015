// R1 (Exercise 5): the MCP server a client actually starts must offer the ClubHub tools.
// These tests start mcp-server/server.js as a real process and talk to it over stdin/stdout,
// exactly like an MCP client does, one JSON message per line.
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const readline = require('node:readline');

function startServer() {
  const env = { ...process.env, DATABASE_URL: '', MCP_TOKEN: '' };
  const child = spawn(process.execPath, [path.join(__dirname, '..', 'mcp-server', 'server.js')], { env });
  const waiting = new Map();
  readline.createInterface({ input: child.stdout }).on('line', (line) => {
    const msg = JSON.parse(line);
    waiting.get(msg.id)?.(msg);
  });
  let nextId = 1;
  const request = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    const timer = setTimeout(() => reject(new Error(`no answer to ${method}`)), 15000);
    waiting.set(id, (msg) => { clearTimeout(timer); resolve(msg); });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
  return { child, request };
}

describe('MCP server process', () => {
  let server;
  before(async () => {
    server = startServer();
    await server.request('initialize', { protocolVersion: '2025-11-25' });
  });
  after(() => server.child.kill());

  test('R1 AC-15 tools/list offers the ClubHub tools next to the lecture tools', async () => {
    const answer = await server.request('tools/list');
    const names = answer.result.tools.map((t) => t.name);
    for (const name of ['find_lecture', 'list_events', 'register_for_event', 'my_registrations']) {
      assert.ok(names.includes(name), `${name} is missing from tools/list`);
    }
  });

  test('R1 AC-15 calling a ClubHub tool without MCP_TOKEN is a tool error, not an unknown tool', async () => {
    const answer = await server.request('tools/call', { name: 'list_events', arguments: {} });
    assert.equal(answer.error, undefined, 'the server must not answer "Unknown tool"');
    assert.equal(answer.result.isError, true);
    assert.match(answer.result.content[0].text, /MCP_TOKEN/);
  });
});
