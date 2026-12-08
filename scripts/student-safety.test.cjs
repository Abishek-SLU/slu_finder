const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ts = require('typescript');
function load(file, mocks = {}) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../src/services', file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(code, { exports, require: name => mocks[name], Error, Promise, Map });
  return exports;
}
test('safety requests use authenticated backend contracts and blocked-user IDs', async () => {
  const calls = []; const cleared = [];
  const service = load('studentSafetyService.ts', {
    './api': { apiRequest: async (...args) => { calls.push(args); return []; } },
    './authSession': { getToken: async () => 'jwt', clearToken: async token => cleared.push(token) },
  });
  await service.blockStudent('student/id'); await service.unblockStudent('student/id'); await service.getBlockedStudents();
  for (const category of service.reportCategories) await service.reportStudent('reported', category, ' details ');
  await service.deleteAccount(' password ', true);
  assert.deepEqual(calls.slice(0, 3).map(c => [c[0], c[1]]), [
    ['/api/student/safety/block/student%2Fid', 'POST'], ['/api/student/safety/block/student%2Fid', 'DELETE'], ['/api/student/safety/blocked-students', 'GET'],
  ]);
  assert.ok(calls.every(c => c[3] === 'jwt'));
  assert.equal(JSON.stringify(calls[3][2]), JSON.stringify({ reportedUserId: 'reported', category: 'HARASSMENT', description: 'details' }));
  assert.equal(calls[8][0], '/api/student/safety/account'); assert.equal(calls[8][1], 'DELETE');
  assert.equal(JSON.stringify(calls[8][2]), JSON.stringify({ password: ' password ', confirmed: true }));
  assert.deepEqual(cleared, ['jwt']);
  await assert.rejects(service.deleteAccount('password', false));
  await assert.rejects(service.deleteAccount('', true));
  assert.throws(() => service.reportStudent('id', 'INVALID', 'details'));
  assert.throws(() => service.reportStudent('id', 'OTHER', ' '));
  assert.equal(calls.length, 9);
});
test('failed deletion retains authentication; signed-out requests never reach backend', async () => {
  let token = 'jwt', cleared = false, calls = 0;
  const service = load('studentSafetyService.ts', {
    './api': { apiRequest: async () => { calls++; throw new Error('Wrong password'); } },
    './authSession': { getToken: async () => token, clearToken: async () => { cleared = true; } },
  });
  await assert.rejects(service.deleteAccount('wrong', true), /Wrong password/); assert.equal(cleared, false);
  token = null;
  await assert.rejects(service.getBlockedStudents(), /log in/); assert.equal(calls, 1);
});
test('rapid sends share one request; a lost response retries the same UUID and original text', async () => {
  const { createMessageOutbox } = load('messageOutbox.ts');
  let ids = 0, fail = true; const calls = [];
  const outbox = createMessageOutbox(() => `uuid-${++ids}`, async (...args) => { calls.push(args); if (fail) throw new Error('lost response'); return { messageId: 'server-id' }; });
  const first = outbox.send('chat', ' Hello ');
  assert.equal(outbox.send('chat', 'Hello'), first);
  await assert.rejects(first, /lost response/);
  assert.equal(calls.length, 1); assert.equal(ids, 1);
  assert.equal(outbox.get('chat').messageText, 'Hello');
  assert.throws(() => outbox.send('chat', 'different'), /Retry/);
  fail = false; await outbox.send('chat', 'Hello');
  assert.deepEqual(calls[0], calls[1]); assert.equal(ids, 1); assert.equal(outbox.get('chat'), undefined);
  await outbox.send('chat', 'Hello'); assert.equal(ids, 2); assert.notEqual(calls[1][2], calls[2][2]);
});
test('pending sends survive screen recreation, are isolated by conversation, and clear on session reset', async () => {
  const { createMessageOutbox } = load('messageOutbox.ts');
  let ids = 0;
  const outbox = createMessageOutbox(() => `uuid-${++ids}`, async () => { throw new Error('offline'); });
  await assert.rejects(outbox.send('a', 'A')); await assert.rejects(outbox.send('b', 'B'));
  assert.equal(outbox.get('a').clientMessageId, 'uuid-1'); assert.equal(outbox.get('b').clientMessageId, 'uuid-2');
  outbox.clear(); assert.equal(outbox.get('a'), undefined); assert.equal(outbox.get('b'), undefined);
  assert.throws(() => outbox.send('a', ' ')); assert.throws(() => outbox.send('a', 'x'.repeat(2001))); assert.equal(ids, 2);
});
