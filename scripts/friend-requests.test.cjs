/* global __dirname */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const deferred = () => { let resolve, reject; const promise = new Promise((a,b) => { resolve=a; reject=b; }); return {promise,resolve,reject}; };
const row = (id, sender='other', receiver='me', status='PENDING') => ({requestId:id,senderId:sender,receiverId:receiver,status,senderName:sender,senderUserName:sender,receiverName:receiver,receiverUserName:receiver});
function setup() {
  let states=[], refs=[], stateIndex=0, refIndex=0, focus, cleanup, result;
  let data={incoming:[row('incoming')],outgoing:[row('outgoing','me','other')],connections:[row('connection','me','other','ACCEPTED')]};
  let read = name => Promise.resolve(data[name]);
  let write = () => Promise.resolve();
  const calls=[];
  const api = Object.fromEntries(['accept','reject','cancel','remove'].map(action => [action === 'remove' ? 'removeConnection' : `${action}FriendRequest`, id => { calls.push([action,id]); return write(); }]));
  Object.assign(api,{getIncomingRequests:()=>read('incoming'),getOutgoingRequests:()=>read('outgoing'),getConnections:()=>read('connections')});
  const exports={};
  const react={useCallback:fn=>fn,useRef:value=>refs[refIndex++]??(refs[refIndex-1]={current:value}),useState:value=>{const i=stateIndex++; if(!(i in states)) states[i]=typeof value==='function'?value():value; return [states[i],v=>{states[i]=v;}];}};
  const source=ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src/hooks/use-friend-requests.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(source,{exports,require:name=>name==='react'?react:name==='expo-router'?{useFocusEffect:fn=>{focus=fn;}}:api,Error,Map,Set});
  const render=()=>{stateIndex=0;refIndex=0;result=exports.useFriendRequests('me');return result;};
  render();
  return {exports,calls,render,focus:()=>{cleanup=focus();},blur:()=>cleanup(),setRead:fn=>{read=fn;},setWrite:fn=>{write=fn;},setData:v=>{data=v;}};
}
const flush=async()=>{for(let i=0;i<12;i++) await Promise.resolve();};
test('filters statuses, ownership, self requests and duplicates; identifies the other student in either direction',()=>{
  const {exports:e}=setup();
  const r=row('a');
  const selected=e.selectRequests({incoming:[r,r,row('old','other','me','REJECTED'),row('self','me','me'),row('foreign','x','y')],outgoing:[],connections:[]},'me');
  assert.equal(selected.incoming.length,1);
  assert.equal(e.otherStudent(row('a','me','friend'),'me').name,'friend');
  assert.equal(e.otherStudent(row('a','friend','me'),'me').name,'friend');
});
for(const [action,id] of [['accept','incoming'],['reject','incoming'],['cancel','outgoing'],['remove','connection']]) {
  test(`${action}: dispatches once despite rapid taps and rejects stale actions`,async()=>{
    const h=setup();h.focus();await flush(); const screen=h.render();const pending=deferred();h.setWrite(()=>pending.promise);
    const first=screen.handleAction(id,action);await screen.handleAction(id,action);
    assert.deepEqual(h.calls,[[action,id]]);
    h.setData({incoming:[],outgoing:[],connections:[]});pending.resolve();await first;
    await screen.handleAction(id,action);assert.equal(h.calls.length,1);
  });
}
test('late loads cannot overwrite a newer focus',async()=>{
  const h=setup();const old=deferred();h.setRead(()=>old.promise);h.focus();h.blur();
  h.setRead(()=>Promise.resolve([]));h.focus();await flush();old.resolve([row('stale')]);await flush();
  assert.equal(h.render().incoming.length,0);assert.equal(h.render().ready,true);
});
test('failed post-action refresh keeps actions blocked until successful retry',async()=>{
  const h=setup();h.focus();await flush();let screen=h.render();
  h.setRead(()=>Promise.reject(new Error('offline')));await screen.handleAction('incoming','accept');screen=h.render();
  assert.equal(screen.ready,false);assert.match(screen.error,/offline/);
  await screen.handleAction('incoming','accept');assert.equal(h.calls.length,1);
  h.setRead(()=>Promise.resolve([]));await screen.loadRequests();assert.equal(h.render().ready,true);
});
test('returning while mutation is pending waits and reconciles; blur completion clears busy on next focus',async()=>{
  const h=setup();h.focus();await flush();const pending=deferred();h.setWrite(()=>pending.promise);
  const action=h.render().handleAction('incoming','accept');h.blur();h.focus();
  assert.equal(h.render().loading,true);pending.resolve();await action;assert.equal(h.render().savingId,null);
  const next=deferred();h.setWrite(()=>next.promise);const action2=h.render().handleAction('outgoing','cancel');h.blur();next.resolve();await action2;h.focus();await flush();
  assert.equal(h.render().savingId,null);assert.equal(h.render().ready,true);
});
test('failed mutation is reconciled without silently retrying the write',async()=>{
  const h=setup();h.focus();await flush();h.setWrite(()=>Promise.reject(new Error('Conflict')));
  h.setRead(()=>Promise.resolve([]));await h.render().handleAction('incoming','accept');
  assert.equal(h.calls.length,1);assert.match(h.render().error,/Conflict/);assert.equal(h.render().incoming.length,0);
});
