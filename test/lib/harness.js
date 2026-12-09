'use strict';
/* 작은 테스트 도우미 — 파일 단위 테스트가 공유한다 (smoke.js 는 기존 방식 그대로) */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const nodeCrypto = require('crypto');

const ROOT = path.join(__dirname, '..', '..');
let pass = 0;
let fail = 0;

function section(name) { console.log('\n[' + name + ']'); }
function ok(cond, name, detail) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (detail !== undefined ? ' — ' + JSON.stringify(detail) : '')); }
}
function done() {
  console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패');
  if (fail) process.exitCode = 1;
}

/* ---------- worker.js 를 Durable Object 스텁 위에 올린다 ---------- */
function makeSocket() {
  return {
    readyState: 1, sent: [], attachment: null,
    send(m) { this.sent.push(JSON.parse(String(m))); },
    close() { this.readyState = 3; },
    serializeAttachment(o) { this.attachment = JSON.parse(JSON.stringify(o)); },
    deserializeAttachment() { return this.attachment; },
    last(t) { for (let i = this.sent.length - 1; i >= 0; i--) if (this.sent[i].t === t) return this.sent[i]; return null; }
  };
}
function loadWorker() {
  const src = fs.readFileSync(path.join(ROOT, 'worker.js'), 'utf8').replace(/^export .*$/gm, '');
  class Pair { constructor() { this[0] = makeSocket(); this[1] = makeSocket(); } }
  class Resp { constructor(body, init) { this.status = (init && init.status) || 200; this.webSocket = init && init.webSocket; } }
  const ctx = {
    console, Math, JSON, Object, Array, String, Number, Boolean, Date, isFinite, Map, Set,
    URL, TextDecoder, Response: Resp, WebSocketPair: Pair,
    crypto: { randomUUID: () => nodeCrypto.randomUUID() }
  };
  vm.createContext(ctx);
  vm.runInContext(src + '\n;this.__exports = { MapleRoom, WorkerEntry, MAPS, cleanMobRow, cleanHazard };', ctx, { filename: 'worker.js' });
  return ctx.__exports;
}

/** 방 하나 + 접속 도우미 */
function makeRoom(W) {
  const sockets = [];
  const state = {
    id: { name: 'room-TEST1' },
    acceptWebSocket(ws) { sockets.push(ws); },
    getWebSockets() { return sockets.filter(s => s.readyState === 1); }
  };
  const room = new W.MapleRoom(state, {});
  const req = { url: 'https://x/ws/room/TEST1', headers: { get: () => 'websocket' } };
  async function connect(join) {
    await room.fetch(req);
    const ws = sockets[sockets.length - 1];
    room.webSocketMessage(ws, JSON.stringify(Object.assign({ t: 'join', name: 'p' + sockets.length }, join || {})));
    return ws;
  }
  const send = (ws, msg) => room.webSocketMessage(ws, JSON.stringify(msg));
  return { room, sockets, connect, send };
}

/** 클라이언트 스크립트에서 최상위 const 객체의 키를 읽는다 (브라우저 전역 없이) */
function topLevelKeys(file, name) {
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const start = src.indexOf('const ' + name + ' = {');
  if (start < 0) return null;
  const open = src.indexOf('{', start);
  const keys = [];
  let depth = 0, lineDepth = 1, line = '';
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (c === '\n') {
      const m = lineDepth === 1 && line.match(/^\s*([a-z_0-9]+)\s*:\s*\{/);
      if (m) keys.push(m[1]);
      line = '';
      lineDepth = depth;
      continue;
    }
    line += c;
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) break;
  }
  return keys;
}

module.exports = { ROOT, section, ok, done, loadWorker, makeRoom, topLevelKeys };
