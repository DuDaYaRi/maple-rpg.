/* ============================================================
   단풍 RPG — Cloudflare Worker 엔트리 + 협동 방 Durable Object
   ------------------------------------------------------------
   · 정적 자산(public/)은 지금까지와 똑같이 ASSETS 바인딩이 서빙한다.
   · /ws/room/:code  WebSocket 만 MapleRoom Durable Object 로 넘긴다.
   · 방 하나 = Durable Object 하나(idFromName) — 최대 4명.
   · 방 상태(누가 어느 맵에 있는지, 마지막 위치)는 메모리에만 두고,
     연결이 끊겨도 살아남아야 하는 값(이름·레벨·직업)은 소켓 attachment 에 둔다.
   ============================================================ */

const ROOM_MAX = 4;
const CODE_RE = /^[A-Z0-9]{4,8}$/;
const MAPS = ['town', 'hill', 'boss', 'highland', 'star_boss', 'coast', 'shipwreck',
  'cloud_road', 'clocktower', 'sanctum', 'my_home', 'home_room'];
/* 초당 메시지 상한 — 클라이언트는 초당 ~40개(상태 15 + 몬스터 10 + 여유)를 보낸다 */
const RATE_LIMIT = 90;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });

/* 같은 ms 에 들어와도 순서가 흔들리지 않게 (at, seq, id) 로 정렬한다 */
const joinOrder = (a, b) => (a.at - b.at) || ((a.seq || 0) - (b.seq || 0)) || String(a.id).localeCompare(String(b.id));

/* ============================================================
   MapleRoom — 2~4인 협동 방
   ------------------------------------------------------------
   클라이언트 → 서버
     {t:'join', name, lv, job, job2, map, x, y}
     {t:'state', p:{map,x,y,facing,vx,vy,g,climb,walk,at,ak,as,job,job2,lv,hp,mhp,dead}}
     {t:'dmg', sid, map, dmg, fromX, kind, crit, step, attr, knock}
     {t:'kill', sid, map} / {t:'calm', sid, map} / {t:'reson', sid, map}
     {t:'mob', map, list:[[sid,type,x,y,hp,maxHp,state,facing,pose,anim,calm,resonate,resTimer,tier]...]}
     {t:'hz', map, hz:{...}}
     {t:'chat', text} / {t:'emoji', e}
     {t:'ping'}
   서버 → 클라이언트
     {t:'welcome', you, code, max, host, claims, members:[...]}
     {t:'joined', m} {t:'left', id} {t:'host', id} {t:'claim', map, id}
     {t:'state', id, p} {t:'dmg', id, ...} {t:'kill', id, ...} {t:'reson', id, ...}
     {t:'mob', id, map, list} {t:'hz', id, map, hz}
     {t:'chat', id, name, text} {t:'emoji', id, name, e}
     {t:'full'} {t:'pong'} {t:'error', error}
   ============================================================ */
class MapleRoom {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.live = new Map();      // id -> 마지막 상태 (휘발성, 다음 state 메시지로 복구된다)
    this.hits = new Map();      // id -> { t, n } 초당 메시지 수 제한
    this.seq = 0;               // 같은 ms 접속의 순서를 가르는 카운터
    this.claims = {};           // map -> id (그 맵의 몬스터를 시뮬레이션하는 사람)
  }

  /* ---------------- 연결 ---------------- */
  async fetch(request) {
    const url = new URL(request.url);
    const code = (url.pathname.split('/').pop() || '').toUpperCase();
    if (!CODE_RE.test(code)) return json({ ok: false, error: 'bad_code' }, 400);
    if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') {
      return json({ ok: true, code, do: 'maple-room', max: ROOM_MAX });
    }
    if (this.roster().length >= ROOM_MAX) {
      /* 자리는 없지만, 정중히 알리고 닫을 수 있게 소켓은 잠깐 연다 */
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.state.acceptWebSocket(server, ['player']);
      try {
        server.send(JSON.stringify({ t: 'full', max: ROOM_MAX }));
        server.close(4001, 'room full');
      } catch (e) { /* ignore */ }
      return new Response(null, { status: 101, webSocket: client });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.state.acceptWebSocket(server, ['player']);
    const id = crypto.randomUUID().replace(/-/g, '').slice(0, 8);
    this.seq = (this.seq || 0) + 1;
    server.serializeAttachment({ id, at: Date.now(), seq: this.seq, name: '모험가', joined: false });
    return new Response(null, { status: 101, webSocket: client });
  }

  /* ---------------- 로스터 ---------------- */
  sockets() {
    return this.state.getWebSockets('player').filter(ws => {
      try { return ws.readyState === 1; } catch (e) { return false; }
    });
  }

  roster() {
    const out = [];
    for (const ws of this.sockets()) {
      const a = ws.deserializeAttachment() || {};
      if (!a.id) continue;
      out.push({ ws, a });
    }
    out.sort((x, y) => joinOrder(x.a, y.a));
    return out;
  }

  hostId(list) {
    const r = list || this.roster();
    return r.length ? r[0].a.id : null;
  }

  /** 같은 맵에서 가장 먼저 들어온 사람이 그 맵의 몬스터를 시뮬레이션한다 */
  recomputeClaims(list) {
    const r = list || this.roster();
    const next = {};
    for (const { a } of r) {
      const st = this.live.get(a.id);
      const map = (st && st.map) || a.map;
      if (!map) continue;
      if (!next[map]) next[map] = a.id;
    }
    const changed = [];
    const maps = new Set([...Object.keys(this.claims), ...Object.keys(next)]);
    for (const map of maps) {
      if (this.claims[map] !== next[map]) changed.push({ map, id: next[map] || null });
    }
    this.claims = next;
    return changed;
  }

  memberInfo(id, a) {
    const st = this.live.get(id) || {};
    return {
      id,
      name: a.name || '모험가',
      lv: a.lv || 1,
      job: a.job || null,
      job2: a.job2 || null,
      map: st.map || a.map || 'town',
      x: st.x || a.x || 0,
      y: st.y || a.y || 0
    };
  }

  broadcast(obj, exceptId) {
    const msg = JSON.stringify(obj);
    for (const ws of this.sockets()) {
      const a = ws.deserializeAttachment() || {};
      if (exceptId && a.id === exceptId) continue;
      try { ws.send(msg); } catch (e) { /* ignore */ }
    }
  }

  sendTo(id, obj) {
    const msg = JSON.stringify(obj);
    for (const ws of this.sockets()) {
      const a = ws.deserializeAttachment() || {};
      if (a.id !== id) continue;
      try { ws.send(msg); } catch (e) { /* ignore */ }
      return true;
    }
    return false;
  }

  /* ---------------- 메시지 ---------------- */
  webSocketMessage(ws, raw) {
    const a = ws.deserializeAttachment() || {};
    if (!a.id) return;
    if (this.overRate(a.id)) return;

    let msg = null;
    try { msg = JSON.parse(typeof raw === 'string' ? raw : new TextDecoder().decode(raw)); } catch (e) { return; }
    if (!msg || typeof msg.t !== 'string') return;

    if (msg.t === 'join') return this.onJoin(ws, a, msg);
    if (msg.t === 'ping') { try { ws.send('{"t":"pong"}'); } catch (e) { /* ignore */ } return; }
    /* 아직 join 하지 않은 소켓은 상태를 흘리지 않는다 */
    if (!a.joined) return;

    if (msg.t === 'state') {
      const p = msg.p;
      if (!p || typeof p !== 'object') return;
      if (p.map && MAPS.indexOf(p.map) < 0) return;
      const st = {
        map: p.map, x: num(p.x), y: num(p.y), facing: num(p.facing, 1),
        vx: num(p.vx), vy: num(p.vy), g: p.g ? 1 : 0, climb: p.climb ? 1 : 0,
        walk: num(p.walk), at: num(p.at), ak: p.ak || 'basic', as: num(p.as, 1),
        job: p.job || null, job2: p.job2 || null, lv: num(p.lv, 1),
        hp: num(p.hp), mhp: num(p.mhp), dead: p.dead ? 1 : 0
      };
      const before = this.live.get(a.id);
      this.live.set(a.id, st);
      if (!before || before.map !== st.map) {
        const changed = this.recomputeClaims();
        for (const c of changed) this.broadcast({ t: 'claim', map: c.map, id: c.id });
      }
      this.broadcast({ t: 'state', id: a.id, p: st }, a.id);
      return;
    }

    if (msg.t === 'chat') {
      const text = String(msg.text || '').slice(0, 80).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
      if (!text) return;
      this.broadcast({ t: 'chat', id: a.id, name: a.name || '모험가', text }, a.id);
      return;
    }

    if (msg.t === 'emoji') {
      const e = String(msg.e || '').slice(0, 8);
      if (!e) return;
      this.broadcast({ t: 'emoji', id: a.id, name: a.name || '모험가', e }, a.id);
      return;
    }

    if (msg.t === 'dmg') {
      this.broadcast({
        t: 'dmg', id: a.id, sid: String(msg.sid), map: msg.map,
        dmg: num(msg.dmg), fromX: num(msg.fromX), kind: msg.kind || 'basic',
        crit: msg.crit ? 1 : 0, step: num(msg.step, 1), attr: msg.attr || 'physical',
        knock: num(msg.knock, 1)
      }, a.id);
      return;
    }

    if (msg.t === 'kill') {
      this.broadcast({ t: 'kill', id: a.id, sid: String(msg.sid), map: msg.map }, a.id);
      return;
    }

    if (msg.t === 'calm') {
      /* 보스 진정/계승 — 기타 선율(E)을 연주한 사람이 그 맵을 맡은 사람에게 알린다 */
      this.broadcast({ t: 'calm', id: a.id, sid: String(msg.sid), map: msg.map }, a.id);
      return;
    }

    if (msg.t === 'reson') {
      /* 3차 레이드 — 멈춘 시간에 E 로 공명한 사람이 그 맵을 맡은 사람에게 알린다 */
      this.broadcast({ t: 'reson', id: a.id, sid: String(msg.sid), map: msg.map }, a.id);
      return;
    }

    if (msg.t === 'mob') {
      if (!Array.isArray(msg.list)) return;
      this.broadcast({ t: 'mob', id: a.id, map: msg.map, list: msg.list.slice(0, 64) }, a.id);
      return;
    }

    if (msg.t === 'hz') {
      if (!msg.hz || typeof msg.hz !== 'object') return;
      this.broadcast({ t: 'hz', id: a.id, map: msg.map, hz: msg.hz }, a.id);
      return;
    }
  }

  onJoin(ws, a, msg) {
    if (a.joined) return;
    const name = String(msg.name || '모험가').slice(0, 12).replace(/[\u0000-\u001f<>]/g, '').trim() || '모험가';
    const map = MAPS.indexOf(msg.map) >= 0 ? msg.map : 'town';
    const job = typeof msg.job === 'string' ? msg.job.slice(0, 12) : null;
    const job2 = typeof msg.job2 === 'string' ? msg.job2.slice(0, 12) : null;
    const lv = clamp(Math.floor(num(msg.lv, 1)), 1, 999);
    const at = a.at || Date.now();
    const patch = { id: a.id, at, seq: a.seq || 0, name, lv, job, job2, map, joined: true };
    ws.serializeAttachment(patch);
    this.live.set(a.id, {
      map, x: num(msg.x), y: num(msg.y), facing: 1, vx: 0, vy: 0,
      g: 1, climb: 0, walk: 0, at: 0, ak: 'basic', as: 1,
      job, job2, lv, hp: 1, mhp: 1, dead: 0
    });

    const list = this.roster();
    const members = list.filter(x => x.a.id !== a.id).map(x => this.memberInfo(x.a.id, x.a));
    const changed = this.recomputeClaims(list);
    const claims = Object.assign({}, this.claims);

    this.sendTo(a.id, {
      t: 'welcome', you: a.id, code: this.code(msg.code), max: ROOM_MAX,
      host: this.hostId(list), claims, members
    });
    this.broadcast({ t: 'joined', m: this.memberInfo(a.id, patch) }, a.id);
    for (const c of changed) this.broadcast({ t: 'claim', map: c.map, id: c.id });
  }

  webSocketClose(ws, code, reason, wasClean) {
    const a = ws.deserializeAttachment() || {};
    if (!a.id) return;
    try { ws.close(code, reason); } catch (e) { /* ignore */ }
    this.live.delete(a.id);
    const list = this.roster();
    this.broadcast({ t: 'left', id: a.id });
    const changed = this.recomputeClaims(list);
    for (const c of changed) this.broadcast({ t: 'claim', map: c.map, id: c.id });
    const host = this.hostId(list);
    if (host) this.broadcast({ t: 'host', id: host });
  }

  webSocketError(ws, err) {
    const a = ws.deserializeAttachment() || {};
    if (!a.id) return;
    this.live.delete(a.id);
    this.broadcast({ t: 'left', id: a.id });
    this.recomputeClaims();
  }

  overRate(id) {
    const now = Date.now();
    let h = this.hits.get(id);
    if (!h || now - h.t > 1000) { h = { t: now, n: 0 }; this.hits.set(id, h); }
    h.n++;
    return h.n > RATE_LIMIT;
  }

  code(fromClient) {
    /* DO 이름이 방 코드와 1:1 이므로 이름에서 되찾는다 (없으면 클라이언트가 보낸 값) */
    const name = String(this.state.id ? this.state.id.name || '' : '');
    const fromName = name.replace(/^room-/, '').toUpperCase();
    if (fromName) return fromName;
    return String(fromClient || '').toUpperCase();
  }
}

function num(v, d) {
  const n = Number(v);
  return isFinite(n) ? n : (d === undefined ? 0 : d);
}
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

/* ============================================================
   Worker 엔트리 — 정적 자산 + /ws/room/:code
   ============================================================ */
const WorkerEntry = {
  /* async 가 필요 없다 — 라우팅만 하고 실제 응답은 각자 돌려준다 */
  fetch(request, env) {
    const url = new URL(request.url);
    const m = url.pathname.match(/^\/ws\/room\/([A-Za-z0-9]{4,8})\/?$/);
    if (m) {
      const code = m[1].toUpperCase();
      if (!CODE_RE.test(code)) return json({ ok: false, error: 'bad_code' }, 400);
      const upgrade = (request.headers.get('Upgrade') || '').toLowerCase();
      if (upgrade !== 'websocket') {
        return json({ ok: true, code, room: 'maple-room', max: ROOM_MAX });
      }
      const id = env.MAPLE_ROOM.idFromName('room-' + code);
      return env.MAPLE_ROOM.get(id).fetch(request);
    }
    return env.ASSETS.fetch(request);
  }
};

export { MapleRoom };
export default WorkerEntry;
