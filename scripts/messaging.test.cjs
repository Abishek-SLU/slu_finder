/* global __dirname */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
function readModule(file, mocks, globals = {}) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src', file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(code, { exports, Error, require: name => mocks[name], ...globals });
  return exports;
}
test('all messaging endpoints carry JWT and preserve actual DTO fields', async () => {
  const calls = []; let token = 'jwt';
  const service = readModule('services/messageService.ts', {
    './api': { apiRequest: (...args) => { calls.push(args); return Promise.resolve({ id: 'started-id' }); } },
    './authSession': { getToken: async () => token, subscribeSession: () => {} },
    'expo-crypto': { randomUUID: () => 'd437c182-91c5-4d50-b477-1ca48783b442' },
    './messageOutbox': { createMessageOutbox: () => ({ get() {}, send() {}, clear() {} }) },
  });
  assert.equal((await service.startConversation('friend/id')).id, 'started-id');
  await service.getConversations(); await service.getMessages('chat/id'); await service.sendMessage('chat/id', '  Hello  ', 'd437c182-91c5-4d50-b477-1ca48783b442');
  assert.deepEqual(calls.map(c => c[0]), ['/api/student/messages/start/friend%2Fid', '/api/student/messages/conversations', '/api/student/messages/chat%2Fid', '/api/student/messages/chat%2Fid/send']);
  assert.deepEqual(calls.map(c => c[1]), ['POST', 'GET', 'GET', 'POST']);
  assert.ok(calls.every(c => c[3] === 'jwt'));
  assert.equal(calls[3][2].messageText, 'Hello');
  assert.equal(calls[3][2].clientMessageId, 'd437c182-91c5-4d50-b477-1ca48783b442');
  assert.throws(() => service.sendMessage('id', ' '));
  assert.throws(() => service.sendMessage('id', 'x'.repeat(2001)));
  token = null; await assert.rejects(service.getConversations(), /log in/); assert.equal(calls.length, 4);
});
const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
function harness(load) {
  let states = [], refs = [], si = 0, ri = 0, focus, cleanup, listener, removed = false;
  const timers = new Map(); let next = 0;
  const app = { currentState: 'active', addEventListener: (_, fn) => { listener = fn; return { remove: () => { removed = true; } }; } };
  const react = { useCallback: fn => fn, useRef: v => refs[ri++] ?? (refs[ri - 1] = { current: v }), useState: v => { const i = si++; if (!(i in states)) states[i] = v; return [states[i], value => { states[i] = value; }]; } };
  const module = readModule('hooks/use-focused-poll.ts', { react, 'expo-router': { useFocusEffect: fn => { focus = fn; } }, 'react-native': { AppState: app, Platform: { OS: 'ios' } } }, { setTimeout: fn => { const id = ++next; timers.set(id, fn); return id; }, clearTimeout: id => timers.delete(id) });
  const render = () => { si = 0; ri = 0; return module.useFocusedPoll(load); };
  render();
  return { render, focus: () => { cleanup = focus(); }, blur: () => cleanup(), background: () => { app.currentState = 'background'; listener(); }, foreground: () => { app.currentState = 'active'; listener(); }, timers, removed: () => removed };
}
test('polling is serial and ignores a result after blur; cleanup removes timers/listeners', async () => {
  let resolve, calls = 0;
  const h = harness(() => { calls++; return new Promise(r => { resolve = r; }); });
  h.focus(); h.render().refresh(); h.render().refresh(); assert.equal(calls, 1);
  h.blur(); resolve(['private']); await flush();
  assert.equal(h.render().data, null); assert.equal(h.timers.size, 0); assert.equal(h.removed(), true);
});
test('polling pauses in background, resumes immediately and clears history on failed authorization', async () => {
  let calls = 0, fail = false;
  const h = harness(async () => { calls++; if (fail) throw new Error('Forbidden'); return ['message']; });
  h.focus(); await flush(); assert.equal(h.render().data[0], 'message'); assert.equal(h.timers.size, 1);
  h.background(); assert.equal(h.timers.size, 0); h.render().refresh(); assert.equal(calls, 1);
  fail = true; h.foreground(); await flush(); assert.equal(calls, 2); assert.equal(h.render().data, null); assert.equal(h.render().error, 'Forbidden'); h.blur();
});

test('rapid blur/refocus waits for the old request and never publishes its private result', async () => {
  const resolvers = []; let calls = 0;
  const h = harness(() => { calls++; return new Promise(resolve => resolvers.push(resolve)); });
  h.focus(); h.blur(); h.focus();
  assert.equal(calls, 1);
  resolvers[0](['old focus']); await flush();
  assert.equal(calls, 2);
  assert.equal(h.render().data, null);
  resolvers[1](['current focus']); await flush();
  assert.equal(h.render().data[0], 'current focus');
  assert.equal(h.timers.size, 1);
  h.blur(); assert.equal(h.timers.size, 0);
});

test('refresh during an in-flight read queues a fresh read without showing stale history', async () => {
  const resolvers = []; let calls = 0;
  const h = harness(() => { calls++; return new Promise(resolve => resolvers.push(resolve)); });
  h.focus(); h.render().refresh();
  resolvers[0](['before send']); await flush();
  assert.equal(h.render().data, null);
  assert.equal(calls, 1);
  const [id, callback] = [...h.timers.entries()][0];
  h.timers.delete(id); callback();
  assert.equal(calls, 2);
  resolvers[1](['after send']); await flush();
  assert.equal(h.render().data[0], 'after send'); h.blur();
});
