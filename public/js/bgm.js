'use strict';

/* ============================================================
   단풍 RPG — BGM 엔진 (Web Audio · 외부 음원 없이 합성)
     · 클래식 메이플스토리 · 라테일 OST의 감성(목가적 마을 · 산뜻한
       사냥터 · 몽환적 고원 · 웅장한 보스전)을 참고한 **오리지널** 멜로디.
     · 트라이앵글/사인/펄스파 + 부드러운 엔벨로프 + 로우패스 필터
     · 16분음표 스텝 스케줄러로 심리스 루프 · 트랙 간 크로스페이드
     · 효과음(Sound)과 별개로 BGM만 켜고 끌 수 있다 (save: bgmMuted)
   ============================================================ */

/* ---------- 음악 유틸 ---------- */
function bgmFreq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

/* 음계 안에서 n도만큼 이동한 음 (화음/오브리게이트용) */
function bgmScaleShift(midi, scale, steps) {
  const root = scale[0];
  let oct = Math.floor((midi - root) / 12);
  let idx = -1;
  for (let i = 0; i < scale.length; i++) {
    if (scale[i] + oct * 12 === midi) { idx = i; break; }
  }
  if (idx < 0) {
    /* 음계 밖 음은 가장 가까운 아래 음계음으로 스냅 */
    let best = 0, bestD = 999;
    for (let i = 0; i < scale.length; i++) {
      const d = Math.abs(scale[i] + oct * 12 - midi);
      if (d < bestD) { bestD = d; best = i; }
    }
    idx = best;
  }
  const deg = oct * scale.length + idx + steps;
  const o = Math.floor(deg / scale.length);
  const i2 = ((deg % scale.length) + scale.length) % scale.length;
  return scale[i2] + o * 12;
}

/* ---------- 트랙 정의 ----------
   chords : 마디별 화음(미디 노트 배열)
   bass   : {s:스텝, len:길이(스텝), deg:화음 인덱스, oct, v}
   arp    : {rate, offset, seq:화음 인덱스 순서, oct, v, dur(초), wave, filt}
   pad    : {v, attack, release, filt, oct}
   melody : [스텝, 길이(스텝), 미디, 세기]
   harmony: 같은 형식의 화음 레이어(따뜻한 변주)
   perc   : {kick:[], snare:[], hat:[], v}
*/
const BGM_TRACKS = {
  /* ===== 단풍마을 — 헤네시스 · 엘리니아 · 엘리아스풍 목가적 힐링 ===== */
  town: {
    id: 'town',
    name: '단풍마을',
    desc: '따뜻한 오르골 아르페지오와 나무 패드의 목가적 루프',
    bpm: 74,
    mix: 1.3,
    scale: [65, 67, 69, 70, 72, 74, 76],          /* F major */
    chords: [
      [53, 57, 60, 64],   /* Fmaj7 */
      [50, 53, 57, 60],   /* Dm7   */
      [46, 53, 58, 62],   /* Bb    */
      [48, 55, 60, 64],   /* C     */
      [53, 57, 60, 64],   /* Fmaj7 */
      [45, 52, 57, 60],   /* Am7   */
      [46, 53, 58, 62],   /* Bb    */
      [48, 55, 60, 62]    /* Cadd9 */
    ],
    bass: [
      { s: 0, len: 12, deg: 0, v: 0.30 },
      { s: 8, len: 6, deg: 2, v: 0.15 }
    ],
    arp: { rate: 2, offset: 0, seq: [0, 1, 2, 3, 2, 1], oct: 1, v: 0.075, dur: 0.9, wave: 'triangle', filt: 3400 },
    pad: { v: 0.045, attack: 0.85, release: 1.3, filt: 900 },
    melInst: 'bell',
    melody: [
      /* 1마디 */ [0, 4, 72, 0.22], [4, 2, 69, 0.18], [6, 2, 72, 0.2], [8, 4, 74, 0.22], [12, 4, 72, 0.2],
      /* 2마디 */ [16, 4, 69, 0.2], [20, 2, 65, 0.17], [22, 2, 69, 0.19], [24, 6, 72, 0.22], [30, 2, 74, 0.18],
      /* 3마디 */ [32, 4, 74, 0.21], [36, 2, 72, 0.18], [38, 2, 70, 0.18], [40, 4, 69, 0.2], [44, 4, 65, 0.17],
      /* 4마디 */ [48, 2, 67, 0.16], [50, 2, 69, 0.18], [52, 4, 70, 0.2], [56, 8, 72, 0.22],
      /* 5마디 */ [64, 4, 77, 0.24], [68, 2, 76, 0.19], [70, 2, 74, 0.2], [72, 4, 72, 0.21], [76, 4, 69, 0.18],
      /* 6마디 */ [80, 4, 72, 0.21], [84, 2, 69, 0.17], [86, 2, 72, 0.19], [88, 4, 76, 0.21], [92, 2, 74, 0.18], [94, 2, 72, 0.18],
      /* 7마디 */ [96, 4, 74, 0.21], [100, 4, 77, 0.23], [104, 2, 74, 0.18], [106, 2, 72, 0.18], [108, 4, 70, 0.17],
      /* 8마디 */ [112, 2, 70, 0.16], [114, 2, 69, 0.17], [116, 4, 67, 0.17], [120, 8, 65, 0.2]
    ]
  },

  /* ===== 사냥터(초록버섯의 언덕) — 초기 메이플 사냥터·라테일 필드풍 ===== */
  field: {
    id: 'field',
    name: '초록버섯의 언덕',
    desc: '통통 튀는 8비트 베이스와 산뜻한 리드의 모험 테마',
    bpm: 118,
    mix: 1.3,
    scale: [62, 64, 66, 67, 69, 71, 73],          /* D major */
    chords: [
      [50, 54, 57, 62],   /* D  */
      [43, 50, 55, 59],   /* G  */
      [45, 52, 57, 61],   /* A  */
      [50, 54, 57, 62],   /* D  */
      [47, 54, 59, 62],   /* Bm */
      [43, 50, 55, 59],   /* G  */
      [45, 52, 57, 61],   /* A  */
      [50, 54, 57, 62]    /* D  */
    ],
    bass: [
      { s: 0, len: 3, deg: 0, v: 0.32 },
      { s: 4, len: 3, deg: 2, v: 0.2 },
      { s: 6, len: 2, deg: 2, v: 0.11 },
      { s: 8, len: 3, deg: 0, v: 0.28 },
      { s: 12, len: 3, deg: 3, v: 0.2 },
      { s: 14, len: 2, deg: 3, v: 0.11 }
    ],
    arp: { rate: 2, offset: 1, seq: [1, 2, 3, 2], oct: 1, v: 0.05, dur: 0.16, wave: 'square', filt: 2400 },
    pad: { v: 0.028, attack: 0.35, release: 0.5, filt: 1400 },
    melInst: 'pluck',
    perc: { kick: [0, 8], snare: [4, 12], hat: [2, 6, 10, 14], v: 0.7 },
    melody: [
      [0, 2, 74, 0.22], [2, 1, 76, 0.16], [3, 1, 74, 0.16], [4, 3, 71, 0.2], [8, 2, 74, 0.19], [10, 2, 76, 0.19], [12, 4, 78, 0.23],
      [16, 2, 79, 0.23], [18, 2, 78, 0.19], [20, 2, 76, 0.19], [22, 2, 74, 0.18], [24, 4, 71, 0.2], [28, 4, 69, 0.18],
      [32, 2, 73, 0.19], [34, 2, 76, 0.2], [36, 4, 81, 0.24], [40, 2, 79, 0.2], [42, 2, 76, 0.19], [44, 4, 73, 0.19],
      [48, 2, 74, 0.21], [50, 2, 76, 0.2], [52, 4, 78, 0.23], [56, 4, 74, 0.19], [60, 4, 69, 0.17],
      [64, 2, 71, 0.19], [66, 2, 74, 0.2], [68, 4, 78, 0.23], [72, 2, 76, 0.2], [74, 2, 74, 0.19], [76, 4, 71, 0.2],
      [80, 2, 79, 0.22], [82, 2, 78, 0.19], [84, 2, 76, 0.19], [86, 2, 74, 0.18], [88, 4, 71, 0.2], [92, 4, 67, 0.17],
      [96, 2, 69, 0.19], [98, 2, 73, 0.2], [100, 4, 76, 0.22], [104, 2, 79, 0.22], [106, 2, 78, 0.19], [108, 4, 76, 0.2],
      [112, 2, 74, 0.2], [114, 2, 71, 0.18], [116, 2, 69, 0.18], [118, 2, 67, 0.16], [120, 4, 69, 0.2], [124, 4, 62, 0.18]
    ]
  },

  /* ===== 별빛 단풍 고원 — 엘리니아/별빛 맵풍 몽환 신스 ===== */
  highland: {
    id: 'highland',
    name: '별빛 단풍 고원',
    desc: '유리 종소리와 몽환적 패드가 흐르는 별빛 테마',
    bpm: 84,
    mix: 1.8,
    scale: [69, 71, 73, 74, 76, 78, 80],          /* A major */
    chords: [
      [57, 61, 64, 68],   /* Amaj7 */
      [54, 57, 61, 64],   /* F#m7  */
      [50, 54, 57, 61],   /* Dmaj7 */
      [52, 56, 59, 64],   /* E6    */
      [57, 61, 64, 68],   /* Amaj7 */
      [49, 52, 56, 59],   /* C#m7  */
      [50, 54, 57, 61],   /* Dmaj7 */
      [52, 56, 59, 64]    /* E6    */
    ],
    bass: [
      { s: 0, len: 14, deg: 0, v: 0.14 },
      { s: 8, len: 6, deg: 2, v: 0.06 }
    ],
    arp: { rate: 2, offset: 0, seq: [0, 1, 2, 3, 2, 1], oct: 2, v: 0.04, dur: 1.5, wave: 'sine', filt: 5200 },
    pad: { v: 0.04, attack: 1.3, release: 1.8, filt: 780 },
    melInst: 'bell',
    melody: [
      [0, 6, 76, 0.17], [8, 4, 73, 0.15], [12, 4, 71, 0.14],
      [16, 8, 73, 0.16], [24, 4, 69, 0.14], [28, 4, 71, 0.14],
      [32, 6, 78, 0.17], [40, 4, 76, 0.15], [44, 4, 74, 0.14],
      [48, 12, 76, 0.16], [60, 4, 71, 0.13],
      [64, 6, 81, 0.18], [72, 4, 80, 0.15], [76, 4, 78, 0.15],
      [80, 8, 76, 0.16], [88, 4, 73, 0.14], [92, 4, 76, 0.14],
      [96, 8, 78, 0.16], [104, 4, 76, 0.14], [108, 4, 74, 0.14],
      [112, 4, 73, 0.14], [116, 4, 71, 0.13], [120, 8, 69, 0.15]
    ],
    harmony: [
      [0, 6, 84, 0.03], [16, 8, 85, 0.03], [32, 6, 86, 0.03], [48, 12, 88, 0.03],
      [64, 6, 88, 0.035], [80, 8, 85, 0.03], [96, 8, 86, 0.03], [112, 8, 81, 0.03],
      /* 프레이즈 사이에 떠오는 유리 종소리 옥타브 에코 */
      [4, 2, 76, 0.07], [20, 2, 74, 0.07], [36, 2, 78, 0.07], [52, 2, 73, 0.07],
      [56, 2, 76, 0.07], [68, 2, 76, 0.07], [84, 2, 73, 0.07], [100, 2, 73, 0.07],
      [110, 2, 71, 0.07], [124, 4, 76, 0.07]
    ]
  },

  /* ===== 보스전 — 클래식 2D RPG 보스 테마 ===== */
  boss: {
    id: 'boss',
    name: '보스전',
    desc: '질주하는 베이스와 긴장감 있는 리드의 전투 테마',
    bpm: 148,
    mix: 1.0,
    scale: [62, 64, 65, 67, 69, 70, 72],          /* D natural minor */
    chords: [
      [50, 57, 62, 65],   /* Dm */
      [50, 57, 62, 65],   /* Dm */
      [46, 53, 58, 62],   /* Bb */
      [48, 55, 60, 64],   /* C  */
      [50, 57, 62, 65],   /* Dm */
      [53, 57, 60, 65],   /* F  */
      [43, 50, 55, 58],   /* Gm */
      [45, 52, 57, 61]    /* A  */
    ],
    bass: [
      { s: 0, len: 2, deg: 0, v: 0.34 },
      { s: 2, len: 2, deg: 0, v: 0.2 },
      { s: 4, len: 2, deg: 2, v: 0.26 },
      { s: 6, len: 2, deg: 0, v: 0.2 },
      { s: 8, len: 2, deg: 0, v: 0.32 },
      { s: 10, len: 2, deg: 0, v: 0.2 },
      { s: 12, len: 2, deg: 2, v: 0.26 },
      { s: 14, len: 2, deg: 1, v: 0.22 }
    ],
    arp: { rate: 2, offset: 1, seq: [0, 2, 1, 3], oct: 1, v: 0.045, dur: 0.16, wave: 'square', filt: 1900 },
    pad: { v: 0.03, attack: 0.12, release: 0.2, filt: 1100 },
    melInst: 'lead',
    perc: { kick: [0, 8], snare: [4, 12], hat: [2, 6, 10, 14], v: 0.9 },
    melody: [
      [0, 2, 74, 0.22], [2, 2, 72, 0.18], [4, 2, 70, 0.2], [6, 2, 69, 0.18], [8, 3, 74, 0.22], [12, 2, 72, 0.18], [14, 2, 70, 0.17],
      [16, 4, 69, 0.2], [20, 2, 67, 0.17], [22, 2, 65, 0.18], [24, 4, 62, 0.2], [28, 4, 65, 0.18],
      [32, 2, 70, 0.2], [34, 2, 72, 0.2], [36, 4, 74, 0.23], [40, 2, 77, 0.24], [42, 2, 74, 0.19], [44, 4, 72, 0.2],
      [48, 4, 76, 0.22], [52, 2, 74, 0.18], [54, 2, 72, 0.18], [56, 8, 70, 0.2],
      [64, 2, 74, 0.21], [66, 2, 77, 0.23], [68, 2, 81, 0.25], [70, 2, 79, 0.21], [72, 4, 77, 0.23], [76, 4, 74, 0.2],
      [80, 4, 72, 0.2], [84, 2, 74, 0.2], [86, 2, 77, 0.22], [88, 8, 81, 0.24],
      [96, 2, 79, 0.21], [98, 2, 77, 0.2], [100, 2, 76, 0.2], [102, 2, 74, 0.19], [104, 4, 72, 0.2], [108, 4, 70, 0.18],
      [112, 4, 69, 0.2], [116, 2, 70, 0.18], [118, 2, 72, 0.19], [120, 8, 74, 0.22]
    ]
  },

  /* ===== 보스 진정/계승 후 — 아련하고 잔잔한 톤 ===== */
  boss_calm: {
    id: 'boss_calm',
    name: '잠든 제단',
    desc: '긴장을 풀어 놓는 느린 종소리와 따뜻한 패드',
    bpm: 64,
    mix: 1.55,
    scale: [62, 64, 66, 67, 69, 71, 73],          /* D major */
    chords: [
      [50, 54, 57, 61],   /* Dmaj7 */
      [47, 50, 54, 57],   /* Bm7   */
      [43, 47, 50, 54],   /* Gmaj7 */
      [45, 49, 52, 57],   /* A     */
      [50, 54, 57, 61],   /* Dmaj7 */
      [42, 49, 54, 57],   /* F#m7  */
      [47, 50, 54, 57],   /* Bm7   */
      [45, 49, 52, 57]    /* A     */
    ],
    bass: [
      { s: 0, len: 16, deg: 0, v: 0.13 }
    ],
    arp: { rate: 4, offset: 0, seq: [0, 1, 2, 3], oct: 1, v: 0.055, dur: 1.6, wave: 'sine', filt: 4200 },
    pad: { v: 0.055, attack: 1.5, release: 2.0, filt: 850 },
    melInst: 'bell',
    melody: [
      [0, 8, 69, 0.16], [8, 4, 73, 0.14], [12, 4, 74, 0.14],
      [16, 12, 73, 0.16], [28, 4, 69, 0.13],
      [32, 6, 71, 0.15], [38, 2, 69, 0.13], [40, 8, 66, 0.14],
      [48, 8, 64, 0.14], [56, 4, 66, 0.13], [60, 4, 67, 0.13],
      [64, 8, 74, 0.16], [72, 4, 76, 0.14], [76, 4, 78, 0.15],
      [80, 12, 76, 0.16], [92, 4, 73, 0.13],
      [96, 6, 74, 0.15], [102, 2, 73, 0.13], [104, 8, 71, 0.14],
      [112, 4, 69, 0.14], [116, 4, 66, 0.13], [120, 8, 62, 0.14]
    ],
    harmony: [
      /* 잦아드는 여운 — 낮은 음의 부드러운 메아리 */
      [4, 4, 76, 0.07], [20, 3, 71, 0.07], [24, 3, 74, 0.07], [34, 3, 74, 0.07],
      [44, 3, 62, 0.07], [52, 3, 69, 0.07], [68, 3, 73, 0.07], [84, 3, 74, 0.07],
      [100, 3, 71, 0.07], [108, 4, 66, 0.07], [124, 4, 69, 0.07]
    ]
  },

  /* ===== 안개 단풍 해안 — 물결처럼 흔들리는 몽환 발라드 ===== */
  coast: {
    id: 'coast', name: '안개 단풍 해안', desc: '잔잔한 파도와 안개를 담은 몽환 발라드',
    bpm: 72, mix: 1.5, scale: [62, 64, 66, 69, 71, 73, 74],
    chords: [[50,54,57,61],[47,50,54,57],[45,50,54,57],[49,52,57,61],[50,54,57,61],[45,49,52,57],[47,50,54,57],[49,52,57,61]],
    bass: [{ s: 0, len: 12, deg: 0, v: 0.14 }, { s: 8, len: 6, deg: 2, v: 0.07 }],
    arp: { rate: 4, offset: 2, seq: [0,2,1,3], oct: 1, v: 0.038, dur: 1.0, wave: 'sine', filt: 3300 },
    pad: { v: 0.05, attack: 1.2, release: 1.8, filt: 780 }, melInst: 'bell',
    melody: [
      [0,4,74,.16],[4,2,73,.14],[6,2,69,.13],[8,4,71,.15],[12,4,69,.13],
      [16,4,73,.14],[20,4,74,.15],[24,8,78,.17],[32,4,76,.15],[36,4,73,.13],
      [40,4,74,.16],[44,4,71,.14],[48,6,69,.13],[54,2,71,.13],[56,4,73,.15],[60,4,74,.16],
      [64,4,76,.16],[68,4,78,.18],[72,8,81,.18],[80,4,78,.16],[84,4,76,.15],
      [88,4,74,.15],[92,4,73,.14],[96,6,71,.14],[102,2,73,.13],[104,4,74,.15],[108,4,71,.13],
      [112,4,73,.14],[116,4,74,.15],[120,8,69,.14],[124,4,66,.12]
    ]
  },

  /* ===== 난파선 보스 — 느린 3박 뱃노래와 디르지 ===== */
  shipwreck: {
    id: 'shipwreck', name: '난파된 해적선', desc: '3박자 뱃노래와 낮은 디르지의 보스 테마',
    bpm: 84, stepsPerBar: 12, mix: 1.25, scale: [62,64,65,67,69,70,72],
    chords: [[50,57,62,65],[46,53,58,62],[48,55,60,64],[45,52,57,60],[50,57,62,65],[43,50,55,58],[46,53,58,62],[45,52,57,61]],
    bass: [{ s: 0, len: 7, deg: 0, v: 0.3 }, { s: 6, len: 4, deg: 2, v: 0.16 }],
    arp: { rate: 3, offset: 0, seq: [0,2,1,3], oct: 0, v: 0.026, dur: 0.2, wave: 'triangle', filt: 1500 },
    pad: { v: 0.04, attack: 0.5, release: 0.9, filt: 620 }, melInst: 'lead',
    perc: { kick: [0], snare: [6], hat: [3,9], v: 0.32 },
    melody: [
      [0,3,74,.2],[3,3,72,.17],[6,3,70,.16],[9,3,69,.16],
      [12,3,70,.18],[15,3,74,.2],[18,3,72,.17],[21,3,69,.16],
      [24,3,74,.2],[27,3,72,.17],[30,3,70,.16],[33,3,67,.16],
      [36,3,69,.18],[39,3,70,.17],[42,3,72,.18],[45,3,74,.2],
      [48,3,70,.19],[51,3,69,.17],[54,3,67,.16],[57,3,65,.15],
      [60,3,67,.17],[63,3,69,.18],[66,3,70,.19],[69,3,72,.2],
      [72,3,74,.2],[75,3,72,.17],[78,3,70,.16],[81,3,69,.16],
      [84,3,67,.17],[87,3,69,.18],[90,3,70,.19],[93,3,74,.2]
    ]
  },

  /* ===== 진정 후 — 푸른 등불 아래 이어지는 오르골 뱃노래 ===== */
  shipwreck_calm: {
    id: 'shipwreck_calm', name: '루카의 잔잔한 뱃노래', desc: '푸른 등불 아래 이어지는 오르골 선율',
    bpm: 58, stepsPerBar: 12, mix: 1.45, scale: [62,64,65,67,69,70,72],
    chords: [[50,57,62,65],[46,53,58,62],[48,55,60,64],[45,52,57,60],[50,57,62,65],[43,50,55,58],[46,53,58,62],[45,52,57,61]],
    bass: [{ s: 0, len: 12, deg: 0, v: 0.1 }],
    arp: { rate: 3, offset: 0, seq: [0,2,1,3], oct: 1, v: 0.04, dur: 1.4, wave: 'sine', filt: 3600 },
    pad: { v: 0.055, attack: 1.4, release: 2.2, filt: 720 }, melInst: 'bell',
    melody: [
      [0,3,74,.15],[3,3,72,.13],[6,3,69,.12],[9,3,70,.13],
      [12,3,72,.14],[15,3,70,.13],[18,3,69,.12],[21,3,67,.11],
      [24,3,69,.13],[27,3,70,.13],[30,3,72,.14],[33,3,74,.15],
      [36,3,73,.14],[39,3,71,.12],[42,3,69,.12],[45,3,67,.11],
      [48,3,70,.14],[51,3,69,.13],[54,3,67,.12],[57,3,65,.11],
      [60,3,67,.12],[63,3,69,.13],[66,3,70,.14],[69,3,72,.14],
      [72,3,74,.15],[75,3,73,.14],[78,3,70,.12],[81,3,69,.12],
      [84,3,70,.14],[87,3,69,.13],[90,3,67,.12],[93,3,74,.15]
    ],
    harmony: [[4,3,81,.045],[28,3,77,.04],[52,3,79,.04],[76,3,81,.045]]
  }
};

/* 4장 「마을의 합주」 완료 후 — 같은 단풍마을 테마에 따뜻한 화음 레이어 추가 */
BGM_TRACKS.town_warm = Object.assign({}, BGM_TRACKS.town, {
  id: 'town_warm',
  name: '단풍마을 · 합주 이후',
  desc: '합주를 마친 마을 — 한 겹 따뜻해진 화음',
  warm: true,
  pad: { v: 0.058, attack: 1.0, release: 1.6, filt: 1000 },
  harmony: BGM_TRACKS.town.melody.map(function (n) {
    return [n[0], n[1], bgmScaleShift(n[2], BGM_TRACKS.town.scale, -2), (n[3] || 0.18) * 0.55];
  })
});

/* 3번 — 유준의 오두막: 마을 테마를 더 느리고 다정하게 줄인 오르골 루프 */
BGM_TRACKS.home = Object.assign({}, BGM_TRACKS.town_warm, {
  id: 'home',
  name: '유준의 오두막',
  desc: '벽난로 옆 오르골 — 느린 박자의 따뜻한 집 테마',
  bpm: 60,
  mix: 1.15,
  arp: { rate: 3, offset: 0, seq: [0, 2, 1, 3], oct: 1, v: 0.05, dur: 1.3, wave: 'triangle', filt: 2800 },
  pad: { v: 0.05, attack: 1.2, release: 1.8, filt: 820 }
});

/* ============================================================
   3차 — 구름 위의 단풍 길 · 잊혀진 시계탑 · 성소 제단
     고원/난파선/보스 테마의 변주로 새 지역의 공기를 만든다.
   ============================================================ */
BGM_TRACKS.cloud_road = Object.assign({}, BGM_TRACKS.highland, {
  id: 'cloud_road',
  name: '구름 위의 단풍 길',
  desc: '별빛 고원의 변주 — 구름 위로 떠오르는 밝은 종소리',
  bpm: 92,
  mix: 1.55,
  arp: { rate: 2, offset: 1, seq: [0, 2, 1, 3], oct: 2, v: 0.05, dur: 0.5, wave: 'triangle', filt: 3800 },
  pad: { v: 0.05, attack: 1.0, release: 1.8, filt: 1000 },
  melody: BGM_TRACKS.highland.melody.map(function (n) {
    return [n[0], n[1], n[2] + 12, (n[3] || 0.18) * 0.9];
  })
});

BGM_TRACKS.clocktower = Object.assign({}, BGM_TRACKS.shipwreck, {
  id: 'clocktower',
  name: '잊혀진 시계탑',
  desc: '뱃노래 왈츠의 변주 — 톱니가 맞물리는 3박자',
  bpm: 100,
  mix: 1.3,
  arp: { rate: 3, offset: 1, seq: [0, 1, 2, 3], oct: 1, v: 0.032, dur: 0.16, wave: 'square', filt: 2100 },
  perc: { kick: [0], snare: [6], hat: [3, 6, 9], v: 0.4 },
  melody: BGM_TRACKS.shipwreck.melody.map(function (n) {
    return [n[0], n[1], n[2] - 2, (n[3] || 0.18) * 0.95];
  })
});

BGM_TRACKS.sanctum = Object.assign({}, BGM_TRACKS.boss, {
  id: 'sanctum',
  name: '성소 제단 · 시간의 수호자',
  desc: '보스 테마의 변주 — 느려지는 초침과 낮은 종',
  bpm: 96,
  mix: 1.35,
  pad: { v: 0.05, attack: 0.6, release: 1.2, filt: 800 },
  melody: BGM_TRACKS.boss.melody.map(function (n) {
    return [n[0], n[1], n[2] + 2, (n[3] || 0.18) * 1.02];
  })
});

BGM_TRACKS.sanctum_calm = Object.assign({}, BGM_TRACKS.boss_calm, {
  id: 'sanctum_calm',
  name: '멈춘 시간의 선율',
  desc: '크로노스가 시간을 멈춘 동안 — 아주 느린 초침 소리',
  bpm: 56,
  mix: 1.45,
  melody: BGM_TRACKS.boss_calm.melody.map(function (n) {
    return [n[0], n[1], n[2] + 2, (n[3] || 0.18) * 0.8];
  })
});

/* ============================================================
   2단계 — 잔뿌리골 · 물때포구 · 구름 정거장 (5~8장)
     기존 테마의 변주로 세 거점의 공기를 만든다.
   ============================================================ */
BGM_TRACKS.root_village = Object.assign({}, BGM_TRACKS.field, {
  id: 'root_village',
  name: '잔뿌리골',
  desc: '언덕 아래 물길의 변주 — 갈대 사이로 흐르는 잔잔한 3박자',
  bpm: 84,
  mix: 1.2,
  arp: { rate: 4, offset: 1, seq: [0, 2, 1, 3], oct: 1, v: 0.045, dur: 0.42, wave: 'triangle', filt: 2600 },
  pad: { v: 0.045, attack: 1.1, release: 1.6, filt: 760 },
  melody: BGM_TRACKS.field.melody.map(function (n) {
    return [n[0], n[1], n[2] - 2, (n[3] || 0.18) * 1.05];
  })
});

BGM_TRACKS.tide_port = Object.assign({}, BGM_TRACKS.coast, {
  id: 'tide_port',
  name: '물때포구',
  desc: '안개 해안의 변주 — 밧줄과 뱃노래가 섞인 느린 4박자',
  bpm: 76,
  mix: 1.3,
  arp: { rate: 3, offset: 0, seq: [0, 1, 3, 2], oct: 1, v: 0.04, dur: 0.5, wave: 'sine', filt: 2200 },
  pad: { v: 0.055, attack: 1.4, release: 2.0, filt: 700 },
  melody: BGM_TRACKS.coast.melody.map(function (n) {
    return [n[0], n[1], n[2] - 1, (n[3] || 0.18) * 1.1];
  })
});

BGM_TRACKS.echo_village = Object.assign({}, BGM_TRACKS.sanctum, {
  id: 'echo_village',
  name: '잔향의 마을',
  desc: '성소 아래 거꾸로 된 마을 — 같은 마디를 도는 느린 변주',
  bpm: 62,
  mix: 1.15,
  pad: { v: 0.055, attack: 1.8, release: 2.4, filt: 620 },
  arp: { rate: 2, offset: 1, seq: [0, 3, 1, 2], oct: 1, v: 0.035, dur: 0.9, wave: 'sine', filt: 1800 },
  melody: BGM_TRACKS.sanctum.melody.map(function (n) {
    return [n[0], n[1], n[2] - 5, (n[3] || 0.18) * 0.8];
  })
});

BGM_TRACKS.echo_village_calm = Object.assign({}, BGM_TRACKS.sanctum_calm, {
  id: 'echo_village_calm',
  name: '잔향의 침목',
  desc: '조율사의 공방 — 백 년 동안 고쳐 온 기타의 낮은 울림',
  bpm: 48,
  mix: 1.2,
  melody: BGM_TRACKS.sanctum_calm.melody.map(function (n) {
    return [n[0], n[1], n[2] - 4, (n[3] || 0.18) * 0.7];
  })
});

BGM_TRACKS.mail_stop = Object.assign({}, BGM_TRACKS.cloud_road, {
  id: 'mail_stop',
  name: '바람우편정거장',
  desc: '구름 길의 변주 — 종이 넘기는 소리와 우편 종',
  bpm: 96,
  mix: 1.45,
  arp: { rate: 2, offset: 1, seq: [0, 2, 3, 1], oct: 2, v: 0.045, dur: 0.34, wave: 'triangle', filt: 3200 },
  perc: { kick: [0], snare: [], hat: [2, 5, 8, 11], v: 0.28 },
  melody: BGM_TRACKS.cloud_road.melody.map(function (n) {
    return [n[0], n[1], n[2] + 2, (n[3] || 0.18) * 0.9];
  })
});

/* ---------- BGM 엔진 ---------- */
const BGM = {
  TRACKS: BGM_TRACKS,
  ctx: null,
  ready: false,
  master: null,
  duckNode: null,
  reverb: null,
  wet: null,
  track: 'town',            /* 논리적 현재 트랙 id (오디오 없이도 유지) */
  current: null,            /* 재생 중인 트랙 인스턴스 */
  fading: [],
  muted: false,
  hidden: false,
  volume: 0.5,
  fadeTime: 2.0,
  duckTarget: 1,
  duckValue: 1,
  _noise: null,

  /* ---------- 트랙 선택 규칙 ---------- */
  trackFor(mapId, opts) {
    const o = opts || {};
    if (mapId === 'my_home' || mapId === 'home_room') return 'home';
    if (mapId === 'shipwreck') return o.calm ? 'shipwreck_calm' : 'shipwreck';
    if (mapId === 'coast') return 'coast';
    if (mapId === 'boss' || mapId === 'star_boss') return o.calm ? 'boss_calm' : 'boss';
    if (mapId === 'sanctum') return o.calm ? 'sanctum_calm' : 'sanctum';
    if (mapId === 'cloud_road') return 'cloud_road';
    if (mapId === 'clocktower') return 'clocktower';
    /* 2단계 — 신규 거점 */
    if (mapId === 'root_village') return 'root_village';
    if (mapId === 'tide_port') return 'tide_port';
    if (mapId === 'mail_stop') return 'mail_stop';
    if (mapId === 'echo_village') return o.calm ? 'echo_village_calm' : 'echo_village';
    if (mapId === 'root_boss' || mapId === 'tide_reef' || mapId === 'mail_storm') return o.calm ? 'boss_calm' : 'boss';
    if (mapId === 'highland') return 'highland';
    if (mapId === 'hill' || mapId === 'field') return 'field';
    return o.warm ? 'town_warm' : 'town';
  },

  /* ---------- 초기화 (첫 입력/클릭 제스처에서 호출) ---------- */
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended' && this.ctx.resume) { try { this.ctx.resume(); } catch (e) { /* ignore */ } }
      return true;
    }
    const AC = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return false;
    try {
      /* 효과음과 같은 AudioContext를 재사용한다 (모바일 동시 컨텍스트 제한 회피) */
      this.ctx = (typeof Sound !== 'undefined' && Sound.ctx) ? Sound.ctx : new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.duckNode = this.ctx.createGain();
      this.duckNode.gain.value = 1;
      this.master.connect(this.duckNode);
      this.duckNode.connect(this.ctx.destination);
      /* 은은한 홀 리버브 — 외부 음원 없이 노이즈 임펄스로 생성 */
      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = this._makeIR(2.4, 2.8);
      this.wet = this.ctx.createGain();
      this.wet.gain.value = 0.55;
      this.reverb.connect(this.wet);
      this.wet.connect(this.master);
      this.ready = true;
      this._bindVisibility();
      this._bindGesture();
      this._switch(this.track, 0.5);
    } catch (e) {
      this.ready = false;
      return false;
    }
    return true;
  },

  /* 첫 키 입력 · 클릭에서 안전하게 오디오를 열고 현재 맵 BGM을 시작 */
  unlock() {
    if (!this.init()) return false;
    if (this.ctx && this.ctx.state === 'suspended' && this.ctx.resume) {
      try { this.ctx.resume(); } catch (e) { /* ignore */ }
    }
    this.hidden = false;
    if (this.ready && this.master) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.1);
    }
    if (!this.current) this._switch(this.track, 0.35);
    return true;
  },

  _makeIR(seconds, decay) {
    const c = this.ctx;
    const rate = c.sampleRate;
    const len = Math.max(1, Math.floor(rate * seconds));
    const buf = c.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  },

  _noiseBuffer() {
    if (this._noise) return this._noise;
    const c = this.ctx;
    const len = Math.floor(c.sampleRate * 0.5);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    this._noise = buf;
    return buf;
  },

  _bindGesture() {
    if (typeof document === 'undefined' || !document.addEventListener || this._gestureBound) return;
    this._gestureBound = true;
    const open = () => { if (!this.hidden) this.unlock(); };
    document.addEventListener('pointerdown', open);
    document.addEventListener('touchstart', open, { passive: true });
  },

  _bindVisibility() {
    if (typeof document === 'undefined' || !document.addEventListener) return;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.onHidden(); else this.onVisible();
    });
  },

  /* 탭이 백그라운드로 가면 잠시 멈추고, 돌아오면 이어서 재생 */
  onHidden() {
    this.hidden = true;
    if (!this.ready || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(0, now, 0.06);
    const ctx = this.ctx;
    if (typeof setTimeout === 'function') {
      setTimeout(() => {
        if (this.hidden && ctx && ctx.state === 'running' && ctx.suspend) {
          try { ctx.suspend(); } catch (e) { /* ignore */ }
        }
      }, 220);
    }
  },

  onVisible() {
    this.hidden = false;
    if (!this.ready || !this.ctx) return;
    if (this.ctx.state === 'suspended' && this.ctx.resume) {
      try { this.ctx.resume(); } catch (e) { /* ignore */ }
    }
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.2);
    if (this.current) this.current.nextTime = this.ctx.currentTime + 0.1;
  },

  /* ---------- 트랙 전환 (크로스페이드) ---------- */
  _buildMel(src) {
    if (src._mel) return src._mel;
    const map = new Map();
    const put = (list, kind) => {
      for (const n of list || []) {
        const arr = map.get(n[0]) || [];
        arr.push({ kind, len: n[1], n: n[2], v: n[3] === undefined ? 0.2 : n[3] });
        map.set(n[0], arr);
      }
    };
    put(src.melody, 'mel');
    put(src.harmony, 'harm');
    src._mel = map;
    return map;
  },

  _switch(id, fade) {
    const src = BGM_TRACKS[id];
    if (!src || !this.ready) return;
    const now = this.ctx.currentTime;
    const time = fade === undefined ? this.fadeTime : fade;
    const old = this.current;
    if (old && old.id === id) return;

    const gain = this.ctx.createGain();
    const lvl = src.mix === undefined ? 1 : src.mix;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(lvl, now + time);
    gain.connect(this.master);
    const send = this.ctx.createGain();
    send.gain.value = src.reverb === undefined ? 0.26 : src.reverb;
    gain.connect(send);
    send.connect(this.reverb);

    const inst = {
      id,
      src,
      gain,
      send,
      step: 0,
      mel: this._buildMel(src),
      stepDur: 60 / src.bpm / 4,
      total: src.chords.length * (src.stepsPerBar || 16),
      nextTime: now + 0.08
    };
    this.current = inst;

    if (old) {
      old.gain.gain.cancelScheduledValues(now);
      old.gain.gain.setValueAtTime(Math.max(0.0001, old.gain.gain.value), now);
      old.gain.gain.linearRampToValueAtTime(0.0001, now + time);
      this.fading.push({ inst: old, until: now + time + 0.3 });
    }
  },

  setTrack(id) {
    if (!BGM_TRACKS[id]) return false;
    const changed = this.track !== id;
    this.track = id;
    if (this.ready && this.current && this.current.id !== id) this._switch(id);
    return changed;
  },

  /* ---------- 볼륨 · 음소거 · 덕킹 ---------- */
  setMuted(v) {
    this.muted = !!v;
    if (this.ready && this.master) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.12);
    }
    return this.muted;
  },

  toggle() { return this.setMuted(!this.muted); },

  /* 연출(기타 선율 · 합주 · 컷인) 중 BGM을 부드럽게 낮춘다 */
  setDuck(level) {
    const v = clamp(Number(level), 0, 1);
    this.duckTarget = v;
    if (this.ready && this.duckNode) {
      this.duckNode.gain.setTargetAtTime(v, this.ctx.currentTime, 0.22);
    }
    return v;
  },

  /* ---------- 스케줄러 ---------- */
  update(dt) {
    const step = isFinite(dt) ? Math.max(0, dt) : 0;
    this.duckValue += (this.duckTarget - this.duckValue) * Math.min(1, step * 7);
    if (!this.ready || !this.ctx) return;
    const now = this.ctx.currentTime;
    /* 페이드 아웃이 끝난 트랙 정리 */
    this.fading = this.fading.filter(f => {
      if (f.until <= now) {
        try { f.inst.gain.disconnect(); f.inst.send.disconnect(); } catch (e) { /* ignore */ }
        return false;
      }
      return true;
    });
    const inst = this.current;
    if (!inst) return;
    /* 소리가 꺼져 있으면 스케줄만 건너뛰고 박자는 계속 흐르게 한다 */
    if (this.muted || this.hidden) {
      if (inst.nextTime < now) {
        const behind = now - inst.nextTime;
        const steps = Math.floor(behind / inst.stepDur);
        inst.step = (inst.step + steps) % inst.total;
        inst.nextTime = now + 0.05;
      }
      return;
    }
    let guard = 0;
    while (inst.nextTime < now + 0.15 && guard++ < 64) {
      this._step(inst, inst.step, inst.nextTime);
      inst.nextTime += inst.stepDur;
      inst.step = (inst.step + 1) % inst.total;
    }
  },

  _step(inst, stepNum, t) {
    const src = inst.src;
    const stepsPerBar = src.stepsPerBar || 16;
    const bar = Math.floor(stepNum / stepsPerBar) % src.chords.length;
    const s = stepNum % stepsPerBar;
    const chord = src.chords[bar];
    const stepDur = inst.stepDur;

    /* 패드 — 마디 첫 박에 화음을 길게 */
    if (s === 0 && src.pad) {
      const p = src.pad;
      const dur = stepDur * stepsPerBar * (p.len || 1);
      for (const n of chord) {
        this._pad(t, n + 12 * (p.oct || 0), dur, p, inst.gain);
      }
    }

    /* 베이스 */
    if (src.bass) {
      for (const b of src.bass) {
        if (b.s !== s) continue;
        const n = chord[(b.deg || 0) % chord.length] + 12 * (b.oct || 0);
        this._bass(t, n, stepDur * b.len * 0.95, b.v, inst.gain);
      }
    }

    /* 아르페지오 · 오프비트 */
    if (src.arp) {
      const a = src.arp;
      const off = a.offset || 0;
      if (s >= off && (s - off) % a.rate === 0) {
        const idx = ((s - off) / a.rate) % a.seq.length;
        const n = chord[a.seq[idx] % chord.length] + 12 * (a.oct || 0);
        this._pluck(t, n, a.dur, { wave: a.wave, v: a.v, filt: a.filt, attack: 0.005 }, inst.gain);
      }
    }

    /* 타악기 */
    if (src.perc) {
      const pc = src.perc;
      const pv = pc.v === undefined ? 0.8 : pc.v;
      if (pc.kick && pc.kick.indexOf(s) >= 0) this._kick(t, 0.5 * pv, inst.gain);
      if (pc.snare && pc.snare.indexOf(s) >= 0) this._snare(t, 0.16 * pv, inst.gain);
      if (pc.hat && pc.hat.indexOf(s) >= 0) this._hat(t, 0.05 * pv, inst.gain);
    }

    /* 멜로디 · 화음 레이어 */
    const notes = inst.mel.get(stepNum);
    if (notes) {
      for (const note of notes) {
        const dur = Math.max(0.08, stepDur * note.len * (src.melInst === 'lead' ? 0.92 : 1.6));
        if (note.kind === 'harm') {
          this._pluck(t, note.n, dur, { wave: 'sine', v: note.v, filt: 3000, attack: 0.02 }, inst.gain);
        } else if (src.melInst === 'lead') {
          this._lead(t, note.n, dur, note.v, inst.gain);
        } else if (src.melInst === 'pluck') {
          this._pluck(t, note.n, dur, { wave: 'triangle', v: note.v, filt: 4200, attack: 0.006 }, inst.gain);
        } else {
          this._bell(t, note.n, dur, note.v, inst.gain);
        }
      }
    }
  },

  /* ---------- 악기 ---------- */
  _env(t, dur, peak, attack, hold) {
    const g = this.ctx.createGain();
    const a = Math.max(0.003, attack === undefined ? 0.01 : attack);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t + a);
    if (hold) {
      g.gain.setValueAtTime(Math.max(0.0002, peak), t + Math.max(a + 0.01, hold));
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, a + hold + 0.05));
    } else {
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, a + 0.03));
    }
    return g;
  },

  _osc(t, n, dur, o, dest) {
    const c = this.ctx;
    const osc = c.createOscillator();
    osc.type = o.wave || 'triangle';
    osc.frequency.setValueAtTime(bgmFreq(n), t);
    if (o.detune) osc.detune.setValueAtTime(o.detune, t);
    let node = osc;
    if (o.filt) {
      const flt = c.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(o.filt, t);
      flt.Q.value = o.q === undefined ? 0.4 : o.q;
      node.connect(flt);
      node = flt;
    }
    const g = this._env(t, dur, o.v, o.attack, o.hold);
    node.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + Math.max(dur, 0.06) + 0.08);
  },

  _pluck(t, n, dur, o, dest) {
    this._osc(t, n, dur, { wave: o.wave || 'triangle', v: o.v, filt: o.filt, attack: o.attack || 0.005, q: 0.5 }, dest);
  },

  _bell(t, n, dur, v, dest) {
    this._osc(t, n, dur, { wave: 'sine', v: v, filt: 6000, attack: 0.004 }, dest);
    this._osc(t, n + 12, dur * 0.55, { wave: 'sine', v: v * 0.32, attack: 0.002 }, dest);
    this._osc(t, n + 19, dur * 0.32, { wave: 'sine', v: v * 0.1, attack: 0.002 }, dest);
  },

  _lead(t, n, dur, v, dest) {
    this._osc(t, n, dur, { wave: 'triangle', v: v, filt: 2800, attack: 0.012, q: 0.9 }, dest);
    this._osc(t, n, dur * 0.9, { wave: 'square', v: v * 0.22, filt: 1700, attack: 0.01 }, dest);
  },

  _bass(t, n, dur, v, dest) {
    this._osc(t, n, dur, { wave: 'triangle', v: v, filt: 620, attack: 0.008, q: 0.7 }, dest);
    this._osc(t, n - 12, dur * 0.9, { wave: 'sine', v: v * 0.5, attack: 0.01 }, dest);
  },

  _pad(t, n, dur, p, dest) {
    const a = p.attack === undefined ? 0.9 : p.attack;
    const hold = Math.max(a + 0.05, dur - (p.release === undefined ? 1.2 : p.release));
    this._osc(t, n, dur, { wave: 'triangle', v: p.v, filt: p.filt || 900, attack: a, hold: hold, detune: -5 }, dest);
    this._osc(t, n, dur, { wave: 'sine', v: p.v * 0.6, filt: (p.filt || 900) + 400, attack: a, hold: hold, detune: 6 }, dest);
  },

  _kick(t, v, dest) {
    const c = this.ctx;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(125, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
    const g = c.createGain();
    g.gain.setValueAtTime(Math.max(0.0002, v), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + 0.22);
  },

  _noiseHit(t, v, dur, freq, dest, type) {
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this._noiseBuffer();
    const flt = c.createBiquadFilter();
    flt.type = type || 'bandpass';
    flt.frequency.setValueAtTime(freq, t);
    flt.Q.value = type === 'highpass' ? 0.7 : 1.1;
    const g = c.createGain();
    g.gain.setValueAtTime(Math.max(0.0002, v), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + dur + 0.02);
  },

  _snare(t, v, dest) { this._noiseHit(t, v, 0.14, 1900, dest, 'bandpass'); },
  _hat(t, v, dest) { this._noiseHit(t, v, 0.05, 7200, dest, 'highpass'); },

  /* 디버그/검증용 요약 */
  info() {
    return {
      track: this.track,
      name: (BGM_TRACKS[this.track] || {}).name || '',
      muted: this.muted,
      ready: this.ready,
      hidden: this.hidden,
      duck: Math.round(this.duckTarget * 100) / 100,
      playing: !!(this.current && this.current.id)
    };
  }
};
