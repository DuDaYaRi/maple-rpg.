'use strict';

/* ============================================================
   단풍 RPG — 모바일 터치 조작
   ------------------------------------------------------------
   · 휴대폰·태블릿(굵은 포인터)에서만 켜진다. ?touch=1 로 PC에서도 켤 수 있고,
     ☰ 메뉴의 「터치 버튼 끄기」 또는 ?touch=0 으로 끈다 (localStorage 에 기억).
   · 버튼은 키보드와 똑같이 Input.press / Input.release 를 부른다 —
     게임 로직은 키보드인지 터치인지 모른다.
   · 왼쪽 가상 스틱 = ← → ↑ ↓ (사다리·포탈·대화), 오른쪽 = 공격·점프·스킬.
   · 화면을 직접 누르는 것(NPC·HUD 슬롯·창 버튼)은 지금처럼 클릭으로 동작한다.
   ============================================================ */
const TOUCH_STORE_KEY = 'maple-touch';

/* 위치·크기는 960×540 기준 좌표 — #stage 의 --s 배율로 함께 커진다.
   오른쪽 무리는 HUD 위 「협동 모드」 버튼(y 442~468) 위에 놓는다. */
const TOUCH_BUTTONS = [
  { act: 'attack', label: '공격', key: 'Z', size: 104, right: 20, bottom: 104, main: true },
  { act: 'jump', label: '점프', key: 'Space', size: 76, right: 138, bottom: 102 },
  { act: 'skill', label: '슬래시', key: 'A', size: 64, right: 34, bottom: 222 },
  { act: 'dodge', label: '회피', key: 'D', size: 58, right: 226, bottom: 106 },
  { act: 'melody', label: '선율', key: 'E', size: 58, right: 112, bottom: 194 },
  { act: 'bark', label: '멍!', key: 'Q', size: 54, right: 186, bottom: 176 },
  { act: 'interact', label: '채집', key: 'F', size: 54, right: 252, bottom: 172 },
  { act: 'js1', label: 'R', key: 'R', size: 50, right: 28, bottom: 302, need: 'job' },
  { act: 'js2', label: 'T', key: 'T', size: 50, right: 92, bottom: 266, need: 'job' },
  { act: 'js3', label: 'Y', key: 'Y', size: 50, right: 156, bottom: 248, need: 'job2' },
  { act: 'js4', label: 'U', key: 'U', size: 50, right: 220, bottom: 236, need: 'job3' }
];

const TOUCH_MENU = [
  { act: 'stats', label: '정보 · 장비', key: 'I' },
  { act: 'quest', label: '의뢰', key: 'L' },
  { act: 'job', label: '전직', key: 'J' },
  { act: 'craft', label: '제작', key: 'K' },
  { act: 'dex', label: '도감', key: 'B' },
  { act: 'bonds', label: '인연', key: 'N' },
  { act: 'home', label: '내 집', key: 'H' },
  { act: 'multi', label: '협동', key: 'M' },
  { act: 'chat', label: '채팅', key: 'Enter' },
  { act: 'fxlevel', label: '이펙트 강도', key: 'F3' },
  { act: 'close', label: '창 닫기', key: 'Esc' },
  { act: '__off', label: '터치 버튼 끄기', key: '' }
];

const Touch = {
  enabled: false,
  root: null,
  stick: null,
  knob: null,
  stickId: null,
  stickActs: new Set(),
  held: new Map(),        // pointerId -> act
  menuOpen: false,
  refreshT: 0,

  /** 켤지 정한다 — URL > 저장된 선택 > 기기 감지 */
  wanted() {
    try {
      const q = new URLSearchParams(location.search).get('touch');
      if (q === '1' || q === '0') {
        localStorage.setItem(TOUCH_STORE_KEY, q === '1' ? 'on' : 'off');
        return q === '1';
      }
      const saved = localStorage.getItem(TOUCH_STORE_KEY);
      if (saved === 'on') return true;
      if (saved === 'off') return false;
    } catch (e) { /* private mode */ }
    return Touch.isTouchDevice();
  },

  isTouchDevice() {
    try {
      if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true;
    } catch (e) { /* 무시 */ }
    return typeof navigator !== 'undefined' && (navigator.maxTouchPoints || 0) > 1 && !/Windows|Macintosh|Linux x86/.test(navigator.userAgent || '');
  },

  init() {
    const stage = document.getElementById('stage');
    if (!stage || !this.wanted()) return false;
    this.enabled = true;
    document.body.classList.add('touch-on');
    this.build(stage);
    window.addEventListener('blur', () => this.releaseAll());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.releaseAll(); });
    this.refresh();
    return true;
  },

  build(stage) {
    const root = document.createElement('div');
    root.id = 'touchpad';
    root.innerHTML = `
      <div class="tp-stick" data-stick><div class="tp-knob"></div></div>
      ${TOUCH_BUTTONS.map(b => `
        <button class="tp-btn${b.main ? ' main' : ''}" data-act="${b.act}" aria-label="${b.label} (${b.key})"
          style="--sz:${b.size};--r:${b.right};--b:${b.bottom}">${b.label}</button>`).join('')}
      <button class="tp-menu-btn" data-menu aria-label="메뉴">☰</button>
      <div class="tp-menu" data-menupanel>
        ${TOUCH_MENU.map(m => `<button data-menuact="${m.act}">${m.label}${m.key ? `<small>${m.key}</small>` : ''}</button>`).join('')}
      </div>`;
    stage.appendChild(root);
    this.root = root;
    this.stick = root.querySelector('[data-stick]');
    this.knob = root.querySelector('.tp-knob');

    /* 버튼 위의 터치가 캔버스 클릭(mousedown)으로 새지 않게 막는다 */
    root.addEventListener('mousedown', (e) => e.stopPropagation());
    root.addEventListener('contextmenu', (e) => e.preventDefault());

    for (const btn of root.querySelectorAll('[data-act]')) {
      btn.addEventListener('pointerdown', (e) => this.onBtnDown(e, btn.dataset.act, btn));
    }
    this.stick.addEventListener('pointerdown', (e) => this.onStickDown(e));
    root.addEventListener('pointermove', (e) => this.onMove(e));
    root.addEventListener('pointerup', (e) => this.onUp(e));
    root.addEventListener('pointercancel', (e) => this.onUp(e));

    root.querySelector('[data-menu]').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      Input.gesture();
      this.toggleMenu();
    });
    for (const btn of root.querySelectorAll('[data-menuact]')) {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        Input.gesture();
        this.menuAction(btn.dataset.menuact);
      });
    }
  },

  /* ---------------- 버튼 ---------------- */
  onBtnDown(e, act, btn) {
    e.preventDefault();
    try { btn.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    this.held.set(e.pointerId, { act, btn });
    btn.classList.add('on');
    Input.press(act);
    Input.gesture();
    if (navigator.vibrate) { try { navigator.vibrate(6); } catch (err) { /* 무시 */ } }
  },

  /* ---------------- 가상 스틱 ---------------- */
  onStickDown(e) {
    e.preventDefault();
    if (this.stickId !== null) return;
    try { this.stick.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    this.stickId = e.pointerId;
    this.stick.classList.add('on');
    Input.gesture();
    this.updateStick(e);
  },

  onMove(e) {
    if (e.pointerId === this.stickId) this.updateStick(e);
  },

  onUp(e) {
    if (e.pointerId === this.stickId) {
      this.stickId = null;
      this.stick.classList.remove('on');
      this.setStick(new Set());
      if (this.knob) this.knob.style.transform = '';
      return;
    }
    const h = this.held.get(e.pointerId);
    if (h) {
      this.held.delete(e.pointerId);
      h.btn.classList.remove('on');
      /* 같은 동작을 다른 손가락이 아직 누르고 있으면 떼지 않는다 */
      for (const other of this.held.values()) if (other.act === h.act) return;
      Input.release(h.act);
    }
  },

  updateStick(e) {
    const r = this.stick.getBoundingClientRect();
    const R = r.width / 2;
    let dx = (e.clientX - (r.left + R)) / R;
    let dy = (e.clientY - (r.top + R)) / R;
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    this.setStick(Touch.stickActs4(dx, dy));
    if (this.knob) this.knob.style.transform = `translate(${dx * 42}%, ${dy * 42}%)`;
  },

  /** 스틱 방향 → 동작. 좌우는 넉넉하게, 위아래는 사다리·포탈을 실수로 잡지 않게 깊게 밀어야 한다 */
  stickActs4(dx, dy) {
    const out = new Set();
    if (dx < -0.3) out.add('left');
    else if (dx > 0.3) out.add('right');
    if (dy < -0.55) out.add('up');
    else if (dy > 0.55) out.add('down');
    return out;
  },

  setStick(next) {
    for (const act of this.stickActs) if (!next.has(act)) Input.release(act);
    for (const act of next) if (!this.stickActs.has(act)) Input.press(act);
    this.stickActs = next;
  },

  releaseAll() {
    this.setStick(new Set());
    this.stickId = null;
    for (const h of this.held.values()) { Input.release(h.act); h.btn.classList.remove('on'); }
    this.held.clear();
    if (this.knob) this.knob.style.transform = '';
  },

  /* ---------------- 메뉴 ---------------- */
  toggleMenu(open) {
    this.menuOpen = open === undefined ? !this.menuOpen : !!open;
    if (this.root) this.root.classList.toggle('menu-open', this.menuOpen);
  },

  menuAction(act) {
    this.toggleMenu(false);
    if (act === '__off') { this.disable(); return; }
    /* 메뉴 동작은 한 프레임짜리 누름 — 다음 프레임 전에 뗀다 */
    Input.press(act);
    Input.release(act);
    this.refreshT = 0;   // 창이 열리고 닫힌 것을 다음 프레임에 바로 반영
  },

  disable() {
    try { localStorage.setItem(TOUCH_STORE_KEY, 'off'); } catch (e) { /* 무시 */ }
    this.releaseAll();
    this.enabled = false;
    document.body.classList.remove('touch-on');
    if (this.root && this.root.parentNode) this.root.parentNode.removeChild(this.root);
    this.root = null;
    if (typeof UI !== 'undefined' && UI.toast) UI.toast('터치 버튼을 껐어요 — 주소 끝에 ?touch=1 을 붙이면 다시 켜져요', '#dcefff');
  },

  /* ---------------- 상태 반영 (전직 스킬 버튼 표시) ---------------- */
  update(dt, game) {
    if (!this.enabled) return;
    this.refreshT -= dt;
    if (this.refreshT > 0) return;
    this.refreshT = 0.5;
    this.refresh(game);
  },

  refresh(game) {
    if (!this.root) return;
    const g = game || (typeof Game !== 'undefined' ? Game : null);
    const p = g && g.player;
    const have = {
      job: !!(p && p.job),
      job2: !!(p && p.job2),
      job3: !!(p && p.job3)
    };
    for (const b of TOUCH_BUTTONS) {
      if (!b.need) continue;
      const el = this.root.querySelector(`[data-act="${b.act}"]`);
      if (el) el.hidden = !have[b.need];
    }
    /* 창이 열려 있으면 버튼을 옅게 — 창 안의 버튼을 누르기 쉽게 */
    const panel = typeof UI !== 'undefined' && UI.panel;
    this.root.classList.toggle('dim', !!panel);
  }
};

if (typeof globalThis !== 'undefined') globalThis.Touch = Touch;
