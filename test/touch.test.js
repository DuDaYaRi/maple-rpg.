'use strict';
/* 모바일 터치 조작(touch.js) · 입력 공용 경로(Input.press/release) · 서비스 워커 목록 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, section, ok, done } = require('./lib/harness');

const store = {};
let search = '';
let coarse = false;
const ctx = {
  console, Math, JSON, Object, Array, String, Number, Boolean, Date, Set, Map, isFinite, URLSearchParams,
  window: { addEventListener() {}, matchMedia: () => ({ matches: coarse }) },
  document: { addEventListener() {}, getElementById: () => null, body: { classList: { add() {}, remove() {} } } },
  navigator: { maxTouchPoints: 0, userAgent: 'test' },
  localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
  get location() { return { search }; }
};
ctx.globalThis = ctx;
vm.createContext(ctx);
const read = f => fs.readFileSync(path.join(ROOT, 'public', f), 'utf8');
vm.runInContext(read('js/util.js') + '\n;this.Input = Input; this.Sound = Sound;', ctx, { filename: 'util.js' });
vm.runInContext(read('js/touch.js'), ctx, { filename: 'touch.js' });
const { Input, Touch } = ctx;
ctx.Sound.init = () => {}; ctx.Sound.resume = () => {};

section('Input.press / release — 키보드와 터치가 같은 길');
Input.reset();
Input.press('attack');
ok(Input.is('attack') && Input.pressed('attack'), 'press 하면 눌림 + 이번 프레임 새로 눌림');
Input.endFrame();
Input.press('attack');
ok(Input.is('attack') && !Input.pressed('attack'), '누른 채로 다시 press 해도 새로 눌림이 아니다');
Input.release('attack');
ok(!Input.is('attack'), 'release 하면 떼어진다');
Input.press('left'); Input.release('left'); Input.endFrame(); Input.press('left');
ok(Input.doubleTap('left'), '← 를 빠르게 두 번 = 더블탭 회피 (터치 스틱도 동일)');
Input.reset();

section('가상 스틱 방향');
const acts = (dx, dy) => Array.from(Touch.stickActs4(dx, dy)).sort().join(',');
ok(acts(0, 0) === '', '가운데 = 아무것도 아님');
ok(acts(0.2, 0.1) === '', '작은 흔들림(데드존)은 무시');
ok(acts(0.8, 0) === 'right' && acts(-0.8, 0) === 'left', '좌우');
ok(acts(0.6, -0.4) === 'right', '살짝 위로 기운 이동은 ↑(사다리·포탈)을 잡지 않는다');
ok(acts(0, -0.9) === 'up' && acts(0.5, 0.8) === 'down,right', '깊게 밀면 ↑ / ↓ (대각선 포함)');

section('스틱 → Input 전달');
Touch.setStick(new Set(['right']));
ok(Input.is('right'), '스틱 오른쪽 = right 누름');
Touch.setStick(new Set(['left', 'up']));
ok(!Input.is('right') && Input.is('left') && Input.is('up'), '방향이 바뀌면 이전 방향을 뗀다');
Touch.releaseAll();
ok(!Input.is('left') && !Input.is('up'), 'releaseAll 은 모든 방향을 뗀다');

section('메뉴 동작은 한 프레임짜리 누름');
Touch.menuAction('stats');
ok(Input.pressed('stats') && !Input.is('stats'), '정보창: 이번 프레임 눌림, 누른 채로 남지 않음');
Input.endFrame();

section('켜짐 조건');
search = ''; coarse = false;
ok(Touch.wanted() === false, 'PC(가는 포인터)는 기본 꺼짐');
coarse = true;
ok(Touch.wanted() === true, '휴대폰·태블릿(굵은 포인터)은 기본 켜짐');
search = '?touch=0';
ok(Touch.wanted() === false && store['maple-touch'] === 'off', '?touch=0 으로 끄고 기억한다');
search = '';
ok(Touch.wanted() === false, '기억한 선택이 기기 감지보다 앞선다');
search = '?touch=1'; coarse = false;
ok(Touch.wanted() === true, '?touch=1 로 PC 에서도 켠다');

section('버튼 정의');
const btns = vm.runInContext('TOUCH_BUTTONS', ctx);
const keymapActs = new Set(Object.values(vm.runInContext('KEYMAP', ctx)));
ok(btns.every(b => keymapActs.has(b.act)), '모든 터치 버튼이 키보드에 있는 동작이다');
ok(btns.every(b => b.size >= 50), '버튼 지름 50 이상 (휴대폰에서 약 32px+)');
const menu = vm.runInContext('TOUCH_MENU', ctx);
ok(menu.filter(m => m.act !== '__off').every(m => keymapActs.has(m.act)), '메뉴 동작도 모두 키보드 동작');

section('서비스 워커 — 미리 담는 파일 = index.html 이 부르는 파일');
const html = read('index.html');
const refs = Array.from(html.matchAll(/(?:src|href)="((?:js\/|style|touch)[^"]+)"/g)).map(m => m[1]);
const sw = read('sw.js');
const core = vm.runInNewContext(sw.match(/const CORE = (\[[\s\S]*?\]);/)[1]);
const missing = refs.filter(r => core.indexOf(r) < 0);
ok(refs.length >= 13, 'index.html 의 스크립트·스타일을 읽는다', refs.length);
ok(missing.length === 0, '버전(?v=)까지 같은 주소로 미리 담는다 — 버전을 올리면 sw.js 도 함께', missing);
ok(/const CACHE = 'maple-rpg-v\d+'/.test(sw), '캐시 이름에 버전이 있다 (옛 캐시 정리용)');
ok(/\/ws\//.test(sw), '협동 WebSocket 은 서비스 워커가 건드리지 않는다');

done();
