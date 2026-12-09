'use strict';
/* 협동 방 서버(worker.js) — 맵 허용 목록 일치 · 메시지 검증 */
const { section, ok, done, loadWorker, makeRoom, topLevelKeys } = require('./lib/harness');

(async () => {
  const W = loadWorker();

  section('맵 허용 목록 = 클라이언트 맵 목록');
  const clientMaps = topLevelKeys('public/js/entities.js', 'MAPS');
  ok(Array.isArray(clientMaps) && clientMaps.length >= 19, '클라이언트 MAPS 키를 읽는다', clientMaps && clientMaps.length);
  const serverMaps = Array.from(W.MAPS);
  const missing = clientMaps.filter(m => serverMaps.indexOf(m) < 0);
  const extra = serverMaps.filter(m => clientMaps.indexOf(m) < 0);
  ok(missing.length === 0, '모든 클라이언트 맵을 서버가 허용한다', missing);
  ok(extra.length === 0, '서버에만 있는 유령 맵이 없다', extra);

  section('새 지역에서도 위치가 중계된다');
  {
    const { connect, send } = makeRoom(W);
    const a = await connect({ map: 'echo_village' });
    const b = await connect({ map: 'echo_village' });
    ok(b.last('welcome') && b.last('welcome').members[0].map === 'echo_village', '참가 시 잔향의 마을 위치가 유지된다');
    send(a, { t: 'state', p: { map: 'tide_reef', x: 10, y: 20, lv: 30, hp: 50, mhp: 100 } });
    const st = b.last('state');
    ok(st && st.p.map === 'tide_reef' && st.p.x === 10, 'tide_reef 상태가 친구에게 전달된다', st);
    ok(b.last('claim') && b.sent.some(m => m.t === 'claim' && m.map === 'tide_reef'), '새 맵의 시뮬레이션 권한(claim)이 정해진다');
  }

  section('state 정리');
  {
    const { connect, send } = makeRoom(W);
    const a = await connect({ map: 'town' });
    const b = await connect({ map: 'town' });
    send(a, { t: 'state', p: { map: 'town', job: { evil: 1 }, ak: 'x'.repeat(500), lv: 1e9, hp: 1e9, mhp: 100, facing: -7 } });
    const st = b.last('state').p;
    ok(st.job === null, '객체 job 은 버린다');
    ok(st.ak.length === 16, 'ak 는 16자로 자른다');
    ok(st.lv === 999 && st.hp === 100 && st.facing === -1, '레벨·HP·방향 범위를 지킨다', st);
    const before = b.sent.length;
    send(a, { t: 'state', p: { map: 'not_a_map' } });
    ok(b.sent.length === before, '모르는 맵 state 는 버린다');
  }

  section('dmg / kill / calm / reson');
  {
    const { connect, send } = makeRoom(W);
    const a = await connect({ map: 'boss' });
    const b = await connect({ map: 'boss' });
    send(a, { t: 'dmg', sid: 'm1', map: 'boss', dmg: 1e12, knock: 99, step: 50, kind: { x: 1 } });
    const d = b.last('dmg');
    ok(d && d.dmg === 99999 && d.knock === 5 && d.step === 9 && d.kind === 'basic', '피해량·넉백·단계를 상한으로 자른다', d);
    send(a, { t: 'dmg', sid: 'm1', map: 'boss', dmg: 'Infinity' });
    ok(b.last('dmg').dmg === 0, '숫자가 아닌 피해량은 0');
    const n = b.sent.length;
    send(a, { t: 'dmg', sid: 'm1', map: 'nowhere', dmg: 5 });
    send(a, { t: 'kill', sid: '', map: 'boss' });
    send(a, { t: 'calm', sid: { a: 1 }, map: 'boss' });
    ok(b.sent.length === n, '모르는 맵·빈 sid·객체 sid 는 버린다');
    send(a, { t: 'reson', sid: 'chrono', map: 'sanctum' });
    ok(b.last('reson') && b.last('reson').sid === 'chrono', '정상 reson 은 그대로 전달');
  }

  section('mob / hz 스냅샷');
  {
    const row = ['s1', 'slime', 10, 20, 30, 40, 'walk', 1, '', 0.5, 0, 0, 0, 0, 0, [1, 2, 0, 0, 0, 0]];
    ok(JSON.stringify(W.cleanMobRow(row)) === JSON.stringify(row), '정상 몬스터 줄은 그대로 통과');
    const bad = W.cleanMobRow(['s1', 'slime', 1, 2, 3, 4, { huge: 'x'.repeat(1e4) }, 'y'.repeat(100)]);
    ok(bad[6] === 0 && bad[7].length === 24, '객체 필드는 0, 긴 문자열은 잘린다', bad);
    ok(W.cleanMobRow({ 0: 's' }) === null && W.cleanMobRow([null, 'x', 1, 2, 3, 4]) === null, '배열이 아니거나 sid 가 없으면 버린다');
    ok(W.cleanMobRow(new Array(500).fill(1).map((v, i) => i < 2 ? 'a' : v)).length === 20, '한 줄은 20칸까지');

    const hz = W.cleanHazard({ kind: 'bolt', x: 1, y: 2, dmg: 30, life: 2, maxLife: 2, color: '#fff', vx: 3, vy: 4, r: 8, extra: 'drop' });
    ok(hz && hz.vx === 3 && hz.color === '#fff' && !('extra' in hz) && !('style' in hz), 'bolt 는 알려진 필드만 남기고 없는 필드는 비워 둔다', hz);
    ok(W.cleanHazard({ kind: 'nuke' }) === null && W.cleanHazard('x') === null, '모르는 장판 종류는 버린다');
    ok(W.cleanHazard({ kind: 'zone', life: 1e9, dmg: 1e9 }).life === 30, '장판 수명·피해 상한');

    const { connect, send } = makeRoom(W);
    const a = await connect({ map: 'hill' });
    const b = await connect({ map: 'hill' });
    send(a, { t: 'mob', map: 'hill', list: [row, 'garbage', [1]] });
    ok(b.last('mob') && b.last('mob').list.length === 1, 'mob 메시지에서 깨진 줄만 빠진다');
  }

  done();
})();
