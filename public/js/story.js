'use strict';

/* ============================================================
   단풍 RPG — 5장 통합 스토리 「은동이와 단풍마을의 멜로디」
     · 모닥불 · 멜로디 조각 · 챕터/목표 진행 상태
     · docs/story-script-reviewed.md (검수 반영본 v2) 대사·연출 반영
     · 세이브 v6 의 story 필드로 저장된다 (이전 세이브는 자동 병합)
   ============================================================ */

const MELODY_PIECES = {
  ember: { name: '불씨의 멜로디', short: '불씨', color: '#ffb45a' },
  water: { name: '물빛 음표', short: '물빛', color: '#8fd8ff' },
  lullaby: { name: '버섯 숲의 자장가', short: '자장가', color: '#c8a8ff' },
  chorus: { name: '마을의 합주', short: '합주', color: '#ffe06a' },
  star: { name: '잠든 별의 멜로디', short: '잠든 별', color: '#cfe4ff' },
  tide: { name: '조류의 뱃노래', short: '뱃노래', color: '#9bd8df' },
  finale: { name: '남은 악보의 선율', short: '남은 악보', color: '#ff9e6a' },
  memory: { name: '돌아온 기억의 선율', short: '기억', color: '#ffd6a0' }
};

/* ============================================================
   NPC 인연(Bond) — 9명 × 3단계 (부록 B-2)
     · 1단계는 프롤로그~제4장 안에서 열린다 (마리·덕팔·소하·은동이)
     · 2단계는 3~4장의 사건으로 일부 열리고, 나머지는 5~12장에서 이어진다
     · 효과는 인연 단계에 따라 실제 능력치·내실 보너스로 합산된다
   ============================================================ */
const BOND_TIERS = [
  { n: 1, name: '낯익음', gauge: 2 },
  { n: 2, name: '마음', gauge: 3 },
  { n: 3, name: '곁', gauge: 5 }
];

const BOND_NPCS = [
  {
    id: 'mari', name: '마리', role: '마을 치유사', portrait: 'portrait-mari', color: '#8fe0a8', open: true,
    tiers: [
      { name: '손을 맡긴 사이', effect: '받는 치유 +10%', cond: '1장 · 경첩에 긁힌 손' },
      { name: '같은 숨을 듣는 사이', effect: '받는 치유 +25%', cond: '3장 · 잠든 숲의 숨' },
      { name: '쓰러진 이를 깨우는 손', effect: '도전당 1회 HP 25% 부활', cond: '8장 · 그날 밤의 고백' }
    ]
  },
  {
    id: 'deokpal', name: '덕팔', role: '마을 상인', portrait: 'portrait-deokpal', color: '#ffcf8a', open: true,
    tiers: [
      { name: '첫 외상', effect: '상점 할인 5%', cond: '1장 · 매각 사진과 저녁 자리' },
      { name: '수리 재료를 나눈 사이', effect: '상점 할인 15%', cond: '4장 · 보면대 다리' },
      { name: '장부의 마지막 장', effect: '일반 몬스터 재료 +15% 추첨', cond: '8장 · 장부' }
    ]
  },
  {
    id: 'soha', name: '소하', role: '별지기', portrait: 'portrait-soha', color: '#cfe4ff', open: true,
    tiers: [
      { name: '첫 합주', effect: '치명타 확률 +5%p', cond: '4장 · 은동이의 한 박' },
      { name: '별병을 건넨 사이', effect: '치명타 피해 +30%p', cond: '5장 · 별병' },
      { name: '별지도', effect: '유효타 4회 뒤 확정 치명', cond: '9장 · 별지도 (2단계)' }
    ]
  },
  {
    id: 'eundongi', name: '은동이', role: '펫 · 마을의 첫 청중', portrait: 'portrait-eundong', color: '#ffe0b0', open: true,
    tiers: [
      { name: '새 이름표', effect: '처치 시 HP +8', cond: '1장 · 재 아래의 첫 화음' },
      { name: '문턱에서 기다리는 사이', effect: '최대 HP +120', cond: '9장 · 연습판 (2단계)' },
      { name: '마지막 쉼', effect: '도전당 1회 HP 40% 부활', cond: '9장 · 빈 소절 (2단계)' }
    ]
  },
  {
    id: 'noeul', name: '노을', role: '등대지기', portrait: 'portrait-noeul', color: '#9bd8df', open: true,
    tiers: [
      { name: '발밑의 돌', effect: '시야 +2m', cond: '6장 · 유도등' },
      { name: '귀항등 아래', effect: '받는 피해 8% 감소', cond: '6장 · 등불등' },
      { name: '불빛을 놓쳐도', effect: '안개 속 첫 피격 50% 감소', cond: '9장 · 귀항' }
    ]
  },
  {
    id: 'haram', name: '하람', role: '하늘 우편배달부', portrait: 'portrait-haram', color: '#ffe0a8', open: true,
    tiers: [
      { name: '능선을 넘는 발', effect: '이동 +8%', cond: '7장 · 폭풍' },
      { name: '지름길', effect: '경험치 +15%', cond: '9장 · 마지막 배달' },
      { name: '함께 적은 이름', effect: '마을을 나선 뒤 이동 +20', cond: '12장 · 새 주소' }
    ]
  },
  {
    id: 'dodam', name: '도담', role: '태엽장이', portrait: 'portrait-dodam', color: '#ffd06a', open: true,
    tiers: [
      { name: '작은 태엽', effect: '쿨타임 +5%p', cond: '7장 · 종' },
      { name: '손을 떼고 지켜보기', effect: '쿨타임 +10%p', cond: '9장 · 초침' },
      { name: '저절로 풀리는 박', effect: '보스 공명 시 쿨타임 3초 감소', cond: '11장 · 빈 박' }
    ]
  },
  {
    id: 'danbi', name: '단비', role: '묘목·수로지기', portrait: 'portrait-danbi', color: '#a8e0a0', open: true,
    tiers: [
      { name: '발 디딜 곳', effect: '최대 HP +5%', cond: '잔뿌리골 · 대피' },
      { name: '물길을 나눈 사이', effect: '최대 HP +15%', cond: '잔뿌리골 · 수문' },
      { name: '첫 묘목', effect: '최대 HP +30% · 12% 보호막', cond: '9장 · 첫 묘목' }
    ]
  },
  {
    id: 'isol', name: '이솔', role: '반송 담당', portrait: 'portrait-isol', color: '#f0d8ff', open: true,
    tiers: [
      { name: '반송함의 뚜껑', effect: '최대 MP +20', cond: '7장 · 봉투' },
      { name: '젖은 편지를 말린 사이', effect: 'MP 회복 +0.3/초', cond: '7장 · 반송' },
      { name: '편지가 갈 곳', effect: '스킬 쿨타임 -15% (8초)', cond: '12장 · 첫 편지' }
    ]
  }
];

/* 1단계에 실제로 열리는 인연 사건 — 해당 장의 조건을 채우면 자동으로 열린다 */
const BOND_EVENTS = [
  {
    id: 'mari1', npc: 'mari', tier: 1, ch: 1, title: '인연 · 마리',
    line1: '마리가 유준의 손등을 받치고 가시를 빼 줍니다. "그건 두고 가요. 손부터요."',
    line2: '경첩보다 먼저 손을 맡겼습니다 — 받는 치유 +10%.',
    when: (s) => (s.hinge || 0) > 0
  },
  {
    id: 'deokpal1', npc: 'deokpal', tier: 1, ch: 1, title: '인연 · 덕팔',
    line1: '덕팔이 나사 두 개를 앞치마에 넣고, 장부 첫 칸에 유준의 이름을 적습니다.',
    line2: '첫 외상을 튼 사이가 되었습니다 — 상점 할인 5%.',
    when: (s) => (s.salePhoto || 0) > 0
  },
  {
    id: 'eundongi1', npc: 'eundongi', tier: 1, ch: 1, title: '인연 · 은동이',
    line1: '은동이가 재를 킁킁대다 이름표 고리를 물고 옵니다. 유준이 새 고리로 갈아 줍니다.',
    line2: '이름표를 새로 단 사이가 되었습니다 — 처치 시 HP +8.',
    when: (s) => (s.firstChord || 0) > 0
  },
  {
    id: 'mari2', npc: 'mari', tier: 2, ch: 3, title: '인연 · 마리',
    line1: '킹슬라임이 잠든 뒤, 마리가 유준의 숨과 자기 숨을 나란히 놓고 듣습니다.',
    line2: '같은 숨을 듣는 사이가 되었습니다 — 받는 치유 +25%.',
    when: (s) => (s.boss || 0) > 0
  },
  {
    id: 'deokpal2', npc: 'deokpal', tier: 2, ch: 4, title: '인연 · 덕팔',
    line1: '덕팔이 버릴 나무 더미에서 보면대 다리 하나를 골라냅니다. "이건 아직 쓸 만해."',
    line2: '수리 재료를 나눈 사이가 되었습니다 — 상점 할인 15%.',
    when: (s) => (s.practice || 0) > 0
  },
  {
    id: 'soha1', npc: 'soha', tier: 1, ch: 4, title: '인연 · 소하',
    line1: '소하가 은동이의 한 박을 별병에 담아 들려줍니다. "방금, 딱 들어왔어요."',
    line2: '첫 합주를 마친 사이가 되었습니다 — 치명타 확률 +5%p.',
    when: (s) => (s.chorus || 0) > 0
  },
  /* ---------------- 2단계 — 5~8장 인연 사건 ---------------- */
  {
    id: 'soha2', npc: 'soha', tier: 2, ch: 5, title: '인연 · 소하',
    line1: '소하가 자기 별병을 유준의 손에 쥐여 줍니다. "하나는 비어 있어야 하니까요."',
    line2: '별병을 건넨 사이가 되었습니다 — 치명타 피해 +30%p.',
    when: (s) => (s.arka || 0) > 0
  },
  {
    id: 'danbi1', npc: 'danbi', tier: 1, ch: 5, title: '인연 · 단비',
    line1: '단비가 젖은 밭에 발 디딜 돌을 하나씩 놓아 줍니다. "여기부터 오세요."',
    line2: '물길을 함께 걷는 사이가 되었습니다 — 최대 HP +5%.',
    when: (s) => (s.rootVisit || 0) > 0
  },
  {
    id: 'danbi2', npc: 'danbi', tier: 2, ch: 5, title: '인연 · 단비',
    line1: '골잠이가 수문을 받쳐 주고, 단비가 갈라진 물길에 흙을 덮습니다.',
    line2: '물길을 나눈 사이가 되었습니다 — 최대 HP +15%.',
    when: (s) => (s.rootBoss || 0) > 0
  },
  {
    id: 'noeul1', npc: 'noeul', tier: 1, ch: 6, title: '인연 · 노을',
    line1: '노을이 안개 속 발밑의 돌을 짚어 줍니다. "여기, 딛고 가세요."',
    line2: '길을 함께 밝힌 사이가 되었습니다 — 안개 속 시야 +2m.',
    when: (s) => (s.lanterns || 0) >= 3
  },
  {
    id: 'noeul2', npc: 'noeul', tier: 2, ch: 6, title: '인연 · 노을',
    line1: '귀항등 아래에서 노을과 나란히 바람을 막습니다. 등불이 흔들리지 않습니다.',
    line2: '바람을 함께 막은 사이가 되었습니다 — 받는 피해 8% 감소.',
    when: (s) => (s.whale || 0) > 0
  },
  {
    id: 'haram1', npc: 'haram', tier: 1, ch: 7, title: '인연 · 하람',
    line1: '하람이 급한 우편을 품에 넣고 능선을 넘어 봉투를 받아 냅니다.',
    line2: '능선을 함께 넘은 사이가 되었습니다 — 이동속도 +8%.',
    when: (s) => (s.envelopes || 0) >= 3
  },
  {
    id: 'isol1', npc: 'isol', tier: 1, ch: 7, title: '인연 · 이솔',
    line1: '이솔이 반송함의 뚜껑을 함께 열고, 젖은 봉투부터 골라 냅니다.',
    line2: '반송함을 함께 연 사이가 되었습니다 — 최대 MP +20.',
    when: (s) => (s.mailBoss || 0) > 0
  },
  {
    id: 'isol2', npc: 'isol', tier: 2, ch: 7, title: '인연 · 이솔',
    line1: '이솔과 젖은 편지를 한 장씩 펴서 말립니다. 주소가 다시 읽힙니다.',
    line2: '편지를 함께 편 사이가 되었습니다 — MP 회복 +0.3/초.',
    when: (s) => (s.envelopes || 0) >= 3 && (s.mailBoss || 0) > 0
  },
  {
    id: 'dodam1', npc: 'dodam', tier: 1, ch: 7, title: '인연 · 도담',
    line1: '도담이 작은 태엽을 유준 손에 쥐여 주고, 초침을 함께 지켜봅니다.',
    line2: '태엽을 함께 감은 사이가 되었습니다 — 스킬 쿨타임 -5%p.',
    when: (s) => (s.bellHeard || 0) > 0
  }
];

/* 모닥불 내레이션 — 에필로그(엔딩 후) 변형 4종 · 55~65자 */
const CAMPFIRE_ENDING_LINES = {
  base: '모닥불이 환하게 타오릅니다. 은동이가 발치에 누워 꼬리를 천천히 흔듭니다. 오늘도 단풍마을은 노래하고 있습니다.',
  morning: '아침이 와 불씨가 잦아듭니다. 은동이가 재 냄새를 맡고, 작은 소리로 짖습니다. 오늘도 천천히 시작하면 됩니다.',
  night: '밤이 깊어도 모닥불 곁엔 온기가 남아 있습니다. 은동이가 먼저 자리를 잡았습니다. 오늘은 서두르지 않아도 됩니다.',
  highland: '별빛이 모닥불 불꽃에 섞여 듭니다. 은동이의 발끝이 아직 별가루로 반짝입니다. 오늘은 조금 먼 곳까지 다녀왔습니다.'
};

/* NPC 반응 — 에필로그(엔딩 후) 분기 · 40~60자 */
const NPC_ENDING_LINES = {
  healer: {
    main: '멜로디가 완성되었네요. 마을이 이렇게 포근했던가요?',
    repeat: '오늘은 어떤 노래를 들려주실 건가요? 아니면 그냥 쉬셔도 좋아요.',
    job: '이제 다른 길을 배울 만큼 익숙해지셨네요. 어떤 길을 걸어 볼까요?',
    enhance: '무기가 조금 무거워 보여요. 덕팔 씨에게 맡겨 보시면 좋을 텐데.'
  },
  shop: {
    main: '허허, 이 노래는 오래 들어도 좋구먼!',
    repeat: '장부 빈칸이 아직 많아. 고원 쪽도 가 봐. 거기 정령들은 성격이 세서 탈이지.',
    ledger: '자, 이 장부 이제 네가 채워. 만난 것들은 여기 남을 테니까.',
    enhance: '강화는 담금질이야. 실패해도 부러지진 않으니 편하게 와.'
  }
};

const STORY_CHAPTERS = [
  {
    n: 1,
    title: '팔 집',
    ribbon: '팔 집',
    where: '버스 종점 · 유준의 오두막 · 단풍마을',
    /* 1-1 · 첫 방문 68자 */
    campfire: '낡은 기타와 빈 상자를 문 앞에 내려놓았습니다. 일주일 뒤 매수인이 옵니다. 마을의 모닥불은 삼 년째 꺼져 있고, 재는 아직 차갑습니다.',
    /* 1-1 · 반복 64자 */
    campfireRepeat: '경첩은 아직 헐겁고, 접힌 악보는 할아버지 이름만 보이는 채로 굳어 있습니다. 오늘은 무엇부터 손댈까요, 은동아.',
    /* 1-1 · 첫 화음 뒤 66자 */
    campfireLit: '재 밑에서 붉은 빛이 한 번 숨을 쉬었습니다. 장작은 아직 어둡지만, 손끝에 남은 화음이 마을 끝까지 번진 듯합니다.',
    hint: '마을 왼쪽 끝 길로 오두막에 가서, 문 앞에서 F.',
    goals: [
      { id: 'hinge', text: '오두막 경첩 살펴보기', need: 1, get: (s) => s.hinge || 0 },
      { id: 'photo', text: '매각 사진 찍기', need: 1, get: (s) => s.salePhoto || 0 },
      { id: 'score', text: '신발장 아래 악보 표지 줍기', need: 1, get: (s) => s.scoreCover || 0 },
      { id: 'chord', text: '모닥불에서 첫 화음 울리기', need: 1, get: (s) => s.firstChord || 0 }
    ],
    npc: {
      healer: '경첩에 손이 긁혔네요. 그건 두고 가요. 손부터 볼게요. 이 집 문은 오래 손을 안 받았어요.',
      shop: '나사는 두 개면 되야. 큰 건 문틀까지 뚫어. 손에 가시가 남았으면 마리한테 먼저 보여.'
    },
    piece: 'ember',
    clearTitle: '제1장 클리어',
    clearLine1: '문짝이 닫히고, 재 밑에서 붉은 빛이 숨을 쉽니다.',
    clearLine2: '첫 화음이 닿았습니다 — 멜로디 「불씨」 획득!'
  },
  {
    n: 2,
    title: '아래 밭부터',
    ribbon: '아래 밭부터',
    where: '단풍마을 낚시터 · 초록버섯의 언덕',
    /* 2-1 · 66자 */
    campfire: '물 위에 악보 한 장이 떠내려왔다고 합니다. 부두에서 낚싯대로 건져 올려 보세요. 은동이도 꼬리를 세차게 흔듭니다.',
    hint: '낚시터에서 건진 뒤, 모닥불 연주 → 언덕 수문 순서로.',
    goals: [
      { id: 'fish', text: '낚시터에서 잃어버린 악보 건지기', need: 1, get: (s) => s.fish || 0 },
      { id: 'play', text: '모닥불에서 물빛의 멜로디 연주하기', need: 1, get: (s) => s.play || 0 },
      { id: 'sluice', text: '언덕 아래 잠긴 밭의 수문 열기', need: 1, get: (s) => s.sluice || 0 }
    ],
    npc: {
      healer: '아래 밭이 또 잠겼어요. 물이 모자랄 때 자기 몫부터 내주던 집인데… 이번엔 물이 너무 많네요.',
      shop: '낚싯대는 부두 끝에 있구먼. 찌가 내려갈 때까지 기다려. 손이 아직 그 매듭을 기억할 걸세.'
    },
    piece: 'water',
    clearTitle: '제2장 클리어',
    clearLine1: '찌가 잠기고, 물빛이 줄을 타고 올라옵니다.',
    clearLine2: '수문이 열려 잠긴 밭이 숨을 고릅니다 — 「물빛」!'
  },
  {
    n: 3,
    title: '눈을 감는 박자',
    ribbon: '눈을 감는 박자',
    where: '버섯 숲 깊은 곳',
    /* 3-1 · 66자 */
    campfire: '버섯 숲 깊은 곳에서 킹슬라임이 잠들지 못하고 있습니다. 숲이 잠을 못 자면 나무도 아파합니다. 자장가가 필요합니다.',
    hint: '착지를 넘기고, 숨이 고르는 틈에 E로 들려주세요.',
    goals: [
      { id: 'boss', text: '킹슬라임을 진정시키기', need: 1, get: (s) => s.boss || 0 }
    ],
    npc: {
      healer: '나무가 아파하고 있어요. 숲의 잠이 흐트러지면 나무도 같이요. 조심히 다녀오세요.',
      shop: '포션 챙겨 가게. 깊은 데선 물약도 모자랄지 모르니, 하나라도 더 챙겨 두게.'
    },
    piece: 'lullaby',
    clearTitle: '제3장 클리어',
    clearLine1: '킹슬라임이 조용히 잠들고, 보라빛 음표가 떠오릅니다.',
    clearLine2: '단풍나무가 피어납니다 — 「자장가」 획득!'
  },
  {
    n: 4,
    title: '한 박 먼저',
    ribbon: '한 박 먼저',
    where: '단풍마을 요리솥 · 오두막 연습판 · 모닥불',
    /* 4-1 · 70자 */
    campfire: '세 조각이 모였습니다. 모닥불 앞에 마리와 덕팔, 소하를 부르면 오래 잊고 있던 합주가 시작됩니다. 은동이도 귀를 세웁니다.',
    hint: '요리 나누기 → 연습판 → 모닥불 합주 순서로.',
    goals: [
      { id: 'deliver', text: '온천 요리를 마을 사람에게 나누기', need: 1, get: (s) => s.deliver || 0 },
      { id: 'practice', text: '오두막 연습판에서 운지 확인하기', need: 1, get: (s) => s.practice || 0 },
      { id: 'chorus', text: '모닥불에서 첫 합주 열기', need: 1, get: (s) => s.chorus || 0 }
    ],
    npc: {
      healer: '이제 다 함께 연주해 볼까요? 모닥불 앞에서 기다릴게요. 음이 조금 어긋나도 웃어넘겨 주세요.',
      shop: '합주라면 내 장구 하나쯤은 흔쾌히 빌려 주지! 숟가락이 한 박 빠르면 그냥 한 박 쉬면 돼.'
    },
    piece: 'chorus',
    clearTitle: '제4장 클리어',
    clearLine1: '은동이가 한 박을 먼저 짚고, 숟가락이 따라옵니다.',
    clearLine2: '사람들의 소리가 밤하늘로 퍼집니다 — 「합주」 획득!'
  },
  {
    n: 5,
    title: '잠든 별의 무게',
    ribbon: '잠든 별의 무게',
    where: '별빛 단풍 고원 · 별이 잠든 제단',
    campfire: '합주가 끝난 밤, 고원의 별이 하나 비어 있습니다. 소하가 그 자리에 손을 얹고, 유준은 별빛을 모으러 갑니다.',
    campfireRepeat: '고원의 별은 아직 잠들어 있습니다. 별빛 조각과 별빛 정령을 살펴보면 제단이 조금씩 밝아질 것입니다.',
    afterword: '모닥불 곁에 별병을 내려놓자 물이 잔잔해집니다. 은동이가 병 가장자리에 코를 대고, 마리와 덕팔이 조용히 자리를 잡습니다.',
    hint: '고원에서 별빛 조각과 정령을 살핀 뒤 제단으로.',
    goals: [
      { id: 'starShard', text: '별빛 조각 3개 모으기', need: 3, get: (s) => s.starShards || 0 },
      { id: 'starSprite', text: '별빛 정령 4마리 달래기', need: 4, get: (s) => s.starKills || 0 },
      { id: 'arka', text: '별이 잠든 제단에서 아르카와 공명하기', need: 1, get: (s) => s.arka || 0 }
    ],
    npc: {
      healer: '고원의 별이 하나 비어 있다고요? 소하가 걱정하고 있어요. 별은 세는 게 아니라 들어 보는 거래요.',
      shop: '별빛 조각은 고원 흙에 스민 거라네. 정령들이 성격이 세니, 노래로 먼저 인사하게.'
    },
    piece: 'star',
    clearTitle: '제5장 클리어',
    clearLine1: '잠든 별이 유준의 화음에만 눈을 뜹니다.',
    clearLine2: '제단의 별을 빌렸습니다 — 「잠든 별」 획득!'
  },
  {
    n: 6,
    title: '배가 돌아오는 쪽',
    ribbon: '배가 돌아오는 쪽',
    where: '안개 단풍 해안 · 물때포구 · 난파된 해적선',
    campfire: '별병을 품고 돌아온 밤, 바다 쪽에서 낮은 뱃노래가 들립니다. 안개 너머로 배 한 척이 길을 잃고 있습니다.',
    campfireRepeat: '물때포구의 등불은 아직 안개에 잠겨 있습니다. 유도등 세 개만 밝히면 고래도 방향을 알아볼 것입니다.',
    afterword: '모닥불 곁에 젖은 악보를 말리며, 마리와 덕팔이 그날 이후의 삼 년을 조심스럽게 꺼냅니다.',
    hint: '해안에서 포구로 가 현복을 만나고, 유도등 셋을 밝히세요.',
    goals: [
      { id: 'tideVisit', text: '물때포구에 도착하기', need: 1, get: (s) => s.tideVisit || 0 },
      { id: 'wetScore', text: '현복에게서 젖은 마지막 장 받기', need: 1, get: (s) => s.wetScore || 0 },
      { id: 'lanterns', text: '육지 유도등 3개 밝히기', need: 3, get: (s) => s.lanterns || 0 },
      { id: 'whale', text: '안개고래 등불등 진정시키기', need: 1, get: (s) => s.whale || 0 },
      { id: 'luca', text: '유령 선장 루카의 뱃노래에 답하기', need: 1, get: (s) => s.boss3 || 0 }
    ],
    npc: {
      healer: '안개가 오늘은 유난히 짙어요. 등대지기 노을 씨가 배를 들이지 말라고 했대요.',
      shop: '고래가 길을 안다는 말, 나도 들었네. 포구 사람들은 그걸 믿고 배를 띄우지.'
    },
    piece: 'tide',
    clearTitle: '제6장 클리어',
    clearLine1: '유도등 세 개가 안개를 밀어내고, 배가 돌아옵니다.',
    clearLine2: '루카가 닻을 거두었습니다 — 「뱃노래」 획득!'
  },
  {
    n: 7,
    title: '돌아온 종이',
    ribbon: '돌아온 종이',
    where: '구름 위의 단풍 길 · 바람우편정거장 · 잊혀진 시계탑',
    campfire: '젖은 악보가 마른 밤, 구름 길 위에서 우편함이 열렸습니다. 봉투가 지금 전부 바람에 날리고 있습니다.',
    campfireRepeat: '정거장의 반송함은 아직 젖어 있습니다. 봉투를 하나씩 주워 말리면 종의 여섯 번째 박이 들려옵니다.',
    afterword: '말린 악보를 펴자 두 장의 종이가 서로를 부릅니다. 아직 붙이지는 못했습니다.',
    hint: '구름 정거장에서 봉투를 받고, 시계탑에서 종을 들으세요.',
    goals: [
      { id: 'mailVisit', text: '바람우편정거장에 도착하기', need: 1, get: (s) => s.mailVisit || 0 },
      { id: 'envelopes', text: '폭풍에 날린 봉투 3개 받아 내기', need: 3, get: (s) => s.envelopes || 0 },
      { id: 'mailBoss', text: '봉투지기 호롱 진정시키기', need: 1, get: (s) => s.mailBoss || 0 },
      { id: 'bell', text: '시계탑에서 종의 여섯 번째 박 듣기', need: 1, get: (s) => s.bellHeard || 0 }
    ],
    npc: {
      healer: '구름 길 위에서 우편함이 열렸대요. 하람 씨가 혼자 봉투를 좇고 있다고 들었어요.',
      shop: '시계탑 종은 여섯 번까지만 울린다네. 일곱 번째 박은 누군가 막아 두었지.'
    },
    piece: 'finale',
    clearTitle: '제7장 클리어',
    clearLine1: '종이 여섯 번 울리고 일곱 번째가 비었습니다.',
    clearLine2: '두 장의 종이가 손 안에서 맞물립니다.'
  },
  {
    n: 8,
    title: '내가 치지 않은 음',
    ribbon: '내가 치지 않은 음',
    where: '잊혀진 시계탑 · 별이 잠든 제단 · 유준의 오두막',
    campfire: '시계탑에서 돌아온 밤, 재가 아직 붉습니다. 매수인은 오늘 옵니다. 오두막 상자는 아직 마당에 놓여 있습니다.',
    campfireRepeat: '매수인의 차가 곧 마당에 옵니다. 오두막 마당으로 가서, 남길 것과 보낼 것을 천천히 정해야 합니다.',
    afterword: '집은 팔지 않았습니다. 덕팔이 장부의 마지막 장을 펴고, 마리가 그 옆에 이름을 적습니다.',
    hint: '시계탑에서 악보를 맞추고, 오두막에서 매수인을 돌려보내세요.',
    goals: [
      { id: 'ch8Score', text: '종루에서 두 장의 악보 맞추기', need: 1, get: (s) => s.ch8Score || 0 },
      { id: 'ch8Vial', text: '별병을 열고 그날의 기억 되찾기', need: 1, get: (s) => s.ch8Vial || 0 },
      { id: 'ch8Buyer', text: '오두막에서 매수인 돌려보내기', need: 1, get: (s) => s.ch8Buyer || 0 }
    ],
    npc: {
      healer: '오늘 매수인이 온다면서요. …마을 사람들은 다 알고 있어요. 아무 말도 못 했지만요.',
      shop: '장부 마지막 장은 비워 뒀네. 거기에 뭐라고 적힐지, 나도 아직 궁금하구먼.'
    },
    piece: 'memory',
    clearTitle: '제8장 클리어',
    clearLine1: '빈 의자 옆에 상자가 다시 쌓였습니다.',
    clearLine2: '집은 팔지 않았습니다 — 「돌아온 기억」 획득!'
  }
];

/* 제6장 · 할아버지의 기억 세 조각 — 마리 · 덕팔 · 모닥불 */
const CH6_MEMORIES = {
  healer: '할아버지는 마지막 가을에도 이 의자에 앉아 같은 소절만 고치셨어요. 손이 아프다면서도, 웃으면서요.',
  shop: '단풍나무 아래에 뭔가 묻고는 허허 웃더군. "이건 우리 손자가 찾을 거야"라고 했네. 그게 벌써 몇 해 전일세.',
  campfire: '불꽃이 흔들리며 오래된 화음을 하나 흘립니다. 할아버지가 마지막으로 치던 소절과 닮았습니다.'
};

/* 보스 진정/계승 분기 문구 — 연주(E)로 마무리할 때 */
const BOSS_CALM = {
  boss: {
    ratio: 0.2,
    prompt: '기타 선율로 잠을 청해 보세요',
    toast: '킹슬라임이 잠들었습니다',
    float: '…잠들었습니다',
    guide: '기타 선율(E)로 진정시키세요',
    color: '#ffe06a'
  },
  boss2: {
    ratio: 0.15,
    prompt: '기타 선율로 답해 보세요',
    toast: '아르카가 무기를 거두었습니다',
    float: '계승',
    guide: '기타 선율(E)로 답하세요',
    color: '#cfe4ff'
  },
  boss3: {
    ratio: 0.15,
    prompt: '기타 선율로 뱃노래에 답해 보세요',
    toast: '유령 선장 루카가 닻을 거두었습니다',
    float: '노래가 닿았습니다',
    guide: '기타 선율(E)로 루카를 진정시키세요',
    color: '#9bd8df'
  },
  boss4: {
    ratio: 0.12,
    prompt: '기타 선율로 멈춘 시간에 공명해 보세요',
    toast: '크로노스가 시간을 다시 흘려보냅니다',
    float: '시간이 다시 흐릅니다',
    guide: '기타 선율(E)로 크로노스와 공명하세요',
    color: '#ffe6a0'
  },
  /* 2단계 — 거점 수호 보스 3종 (E 진정/정화) */
  boss_water: {
    ratio: 0.18,
    prompt: '물빛의 낮은 박을 들려주세요',
    toast: '골잠이가 수문을 제 앞발로 받쳐 줍니다',
    float: '물길이 나뉩니다',
    guide: '기타 선율(E)로 골잠이를 진정시키세요',
    color: '#8fd8ff'
  },
  boss_whale: {
    ratio: 0.15,
    prompt: '뱃노래로 등대 신호에 응답해 보세요',
    toast: '등불등이 포구 불빛을 확인하고 몸을 돌립니다',
    float: '고래가 길을 비춥니다',
    guide: '기타 선율(E)로 등불등에게 답하세요',
    color: '#b8e8ff'
  },
  boss_mail: {
    ratio: 0.15,
    prompt: '출발 박과 돌아오는 박을 이어 보세요',
    toast: '호롱이 제 발밑의 봉투부터 주워 돌려줍니다',
    float: '반송이 시작됩니다',
    guide: '기타 선율(E)로 호롱을 진정시키세요',
    color: '#f0d8ff'
  }
};

function defaultStory() {
  return {
    ch: 1, greet: {}, hunt: 0, deliver: 0, fish: 0, play: 0, boss: 0, boss3: 0, chorus: 0,
    /* v15 — 시나리오 1단계: 매각 D-day · 오두막 사건 진행 */
    deadline: 7, hinge: 0, salePhoto: 0, scoreCover: 0, firstChord: 0, practice: 0, sluice: 0,
    letterSeen: false, bonds: {}, bondEvents: {},
    pieces: {}, cleared: [], guitar: 1, bloom: 1, ending: false,
    rest: 0, played: 0,
    /* 검수 반영본에서 늘어난 진행 표시 (없던 세이브는 기본값) */
    fireRead: 0, npcSeen: {}, highland: false, bloomSeen: false,
    coastVisited: false, coastClues: 0, tidePlayed: 0, ch5IntroSeen: false, coastIntroSeen: false, ch5AfterwordSeen: false,
    /* 2단계 — 컷신 · 표정 · 제6장 */
    ch1IntroSeen: false, ch6IntroSeen: false, ch6Started: false, ch6Complete: false,
    scoreFound: false, memorySrc: {}, finalPlay: 0, title: '',
    /* 3차 — 제7장 「구름 너머의 시계탑」 */
    ch7Started: false, ch7Complete: false, ch7IntroSeen: false, ch7HintSeen: false,
    cloudVisited: false, clockVisited: false, ch7Boss: 0,
    /* v16 — 시나리오 2단계: 5~8장 (잠든 별 · 물때포구 · 구름 정거장 · 8장 반전) */
    ch5Started: false, ch5Complete: false, starShards: 0, starKills: 0, arka: 0,
    tideVisit: 0, wetScore: 0, lanterns: 0, whale: 0,
    mailVisit: 0, envelopes: 0, mailBoss: 0, bellHeard: 0,
    ch8Started: false, ch8Complete: false, ch8Score: 0, ch8Vial: 0, ch8Buyer: 0,
    rootVisit: 0, rootBoss: 0, flashbackSeen: false,
    revealed: { ch8: false }, migrated16: false,
    ch6AfterwordSeen: false, ch7AfterwordSeen: false, ch8AfterwordSeen: false
  };
}

/* 세이브 v16 — 5~8장으로 장 번호를 재편한다.
   · v15 이하 세이브의 옛 5장(해안·루카) 완료 → 새 5장 완료로 이어받는다.
   · 옛 6장(남은 악보)·7장(시계탑) 완료 → 새 7장 완료로 이어받고,
     반전(8장)은 어떤 경우에도 미리 열지 않는다 (스포일러 방지). */
function normalizeStory(raw, fromVersion) {
  const out = defaultStory();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  /* v16 이전 세이브의 5~7장은 새 5장부터 다시 잇는다 (보상 조각만 유지) */
  /* v16 표식이 없는 세이브는 이전 판이 남긴 것으로 보고 새 5장부터 다시 잇는다 */
  const legacy = fromVersion !== undefined && (Number(fromVersion) < 16 || !raw.migrated16);
  const numKeys = [
    'hunt', 'deliver', 'fish', 'play', 'boss', 'boss3', 'chorus', 'rest', 'played',
    'coastClues', 'tidePlayed', 'finalPlay', 'ch7Boss',
    'starShards', 'starKills', 'arka', 'tideVisit', 'wetScore', 'lanterns', 'whale',
    'mailVisit', 'envelopes', 'mailBoss', 'bellHeard', 'ch8Score', 'ch8Vial', 'ch8Buyer',
    'rootVisit', 'rootBoss'
  ];
  for (const k of numKeys) {
    const n = Math.floor(Number(raw[k]));
    if (n > 0) out[k] = n;
  }
  if (raw.greet && typeof raw.greet === 'object' && !Array.isArray(raw.greet)) {
    for (const k of Object.keys(raw.greet)) if (raw.greet[k]) out.greet[k] = true;
  }
  if (raw.pieces && typeof raw.pieces === 'object' && !Array.isArray(raw.pieces)) {
    for (const k of Object.keys(MELODY_PIECES)) if (raw.pieces[k]) out.pieces[k] = true;
  }
  if (Array.isArray(raw.cleared)) {
    out.cleared = raw.cleared.map(n => Math.floor(Number(n)))
      .filter(n => n >= 1 && n <= 8)
      .filter((n, i, a) => a.indexOf(n) === i)
      .sort((a, b) => a - b);
  }
  const fireRead = Math.floor(Number(raw.fireRead));
  if (fireRead >= 1 && fireRead <= 8) out.fireRead = fireRead;
  if (raw.npcSeen && typeof raw.npcSeen === 'object' && !Array.isArray(raw.npcSeen)) {
    for (const k of Object.keys(raw.npcSeen)) {
      const n = Math.floor(Number(raw.npcSeen[k]));
      if (n > 0) out.npcSeen[k] = Math.min(99, n);
    }
  }
  out.highland = !!raw.highland;
  out.coastVisited = !!raw.coastVisited;
  out.ch5IntroSeen = !!raw.ch5IntroSeen;
  out.coastIntroSeen = !!raw.coastIntroSeen;
  out.ch5AfterwordSeen = !!raw.ch5AfterwordSeen;
  out.guitar = Number(raw.guitar) >= 3 ? 3 : Number(raw.guitar) >= 2 ? 2 : 1;
  out.bloom = Number(raw.bloom) >= 2 ? 2 : 1;
  out.ch1IntroSeen = !!raw.ch1IntroSeen;
  out.ch6Complete = !!raw.ch6Complete;
  out.ch6Started = !!raw.ch6Started || out.ch6Complete;
  out.ch6IntroSeen = !!raw.ch6IntroSeen || out.ch6Complete;
  out.scoreFound = !!raw.scoreFound || out.ch6Complete;
  out.memorySrc = {};
  if (raw.memorySrc && typeof raw.memorySrc === 'object' && !Array.isArray(raw.memorySrc)) {
    for (const k of ['healer', 'shop', 'campfire']) if (raw.memorySrc[k]) out.memorySrc[k] = true;
  }
  out.finalPlay = out.ch6Complete ? 1 : (Math.floor(Number(raw.finalPlay)) > 0 ? 1 : 0);
  out.title = typeof raw.title === 'string' ? raw.title.slice(0, 40) : '';
  out.bloomSeen = !!raw.bloomSeen || out.bloom >= 2;
  for (const k of ['hinge', 'salePhoto', 'scoreCover', 'firstChord', 'practice', 'sluice']) {
    out[k] = Math.floor(Number(raw[k])) > 0 ? 1 : 0;
  }
  out.letterSeen = !!raw.letterSeen;
  out.bonds = {};
  if (raw.bonds && typeof raw.bonds === 'object' && !Array.isArray(raw.bonds)) {
    for (const npc of BOND_NPCS) {
      const n = Math.floor(Number(raw.bonds[npc.id]));
      if (n > 0) out.bonds[npc.id] = clamp(n, 0, 3);
    }
  }
  out.bondEvents = {};
  if (raw.bondEvents && typeof raw.bondEvents === 'object' && !Array.isArray(raw.bondEvents)) {
    for (const ev of BOND_EVENTS) if (raw.bondEvents[ev.id]) out.bondEvents[ev.id] = true;
  }
  out.ch7Complete = !!raw.ch7Complete;
  out.ch7Started = !!raw.ch7Started || out.ch7Complete;
  out.ch7IntroSeen = !!raw.ch7IntroSeen || out.ch7Complete;
  out.ch7HintSeen = !!raw.ch7HintSeen || out.ch7Started;
  out.cloudVisited = !!raw.cloudVisited || out.ch7Complete;
  out.clockVisited = !!raw.clockVisited || out.ch7Complete;

  /* ---- v16: 장 번호 재편 · 5~8장 진행 병합 ---- */
  out.ch5Started = !!raw.ch5Started;
  out.ch5Complete = !!raw.ch5Complete;
  out.ch5Started = out.ch5Started || out.ch5Complete;
  out.ch8Started = !!raw.ch8Started;
  out.ch8Complete = !!raw.ch8Complete;
  out.ch8Started = out.ch8Started || out.ch8Complete;
  out.flashbackSeen = !!raw.flashbackSeen;
  out.ch6AfterwordSeen = !!raw.ch6AfterwordSeen;
  out.ch7AfterwordSeen = !!raw.ch7AfterwordSeen;
  out.ch8AfterwordSeen = !!raw.ch8AfterwordSeen;
  out.revealed = { ch8: !!(raw.revealed && raw.revealed.ch8) };
  out.migrated16 = true;
  /* 반전은 8장 완료로만 참이 된다 */
  if (out.ch8Complete) out.revealed.ch8 = true;
  if (legacy) {
    /* 옛 5장(해안·루카) 완료 → 같은 보상(뱃노래)은 남기되, 새 5장은 다시 연다 */
    out.cleared = out.cleared.filter(n => n <= 4);
    if (raw.ch5Complete || raw.ch6Complete || raw.ch7Complete) {
      out.pieces.tide = true;
      out.boss3 = Math.max(out.boss3, 1);
    }
    if (raw.ch6Complete || raw.ch7Complete) out.pieces.finale = true;
    out.ch5Started = false; out.ch5Complete = false;
    out.ch6Started = false; out.ch6Complete = false;
    out.ch7Started = false; out.ch7Complete = false;
    out.ch7Boss = 0; out.cloudVisited = false; out.clockVisited = false;
  }
  if (out.ch7Complete) {
    if (!out.cleared.includes(7)) out.cleared.push(7);
    out.ch6Started = true;
    out.ch5Complete = true;
    if (!out.cleared.includes(5)) out.cleared.push(5);
  }
  out.cleared.sort((a, b) => a - b);
  /* 보상 조각 — 완료한 장에 맞춰 되살린다 */
  if (out.ch5Complete) out.pieces.star = true;
  /* 5장을 끝내지 않았는데 별 조각만 남은 세이브(구 판 마이그레이션 흔적)는 되돌린다 */
  if (!out.ch5Complete && !out.arka && out.pieces.star) out.pieces.star = false;
  if (out.ch7Complete) out.pieces.finale = true;
  if (out.ch8Complete) { out.pieces.memory = true; out.title = out.title || '한 박 너머'; out.guitar = 3; }
  out.ending = !!raw.ending || out.cleared.includes(4) || out.ch5Started;

  const clearedMax = out.cleared.length ? out.cleared[out.cleared.length - 1] : 0;
  let ch;
  if (out.ch8Started || out.ch8Complete) ch = 8;
  else if (out.ch7Started) ch = 7;
  else if (out.ch6Started) ch = 6;
  else if (out.ch5Started || out.ch5Complete) ch = 5;
  else {
    ch = Math.floor(Number(raw.ch));
    if (!(ch >= 1 && ch <= 4)) ch = Math.max(1, Math.min(4, clearedMax + 1));
  }
  /* 4장까지 마친(ending) 세이브는 5장부터 시작한다 */
  if (out.ending && ch < 5 && out.cleared.includes(4)) ch = 5;
  out.ch = clamp(ch, 1, 8);
  out.deadline = out.ch <= 4 ? Math.max(1, 8 - out.ch) : (out.ch <= 7 ? 8 - out.ch : (out.ch === 8 && !out.ch8Complete ? -1 : 0));
  return out;
}

const Story = {
  state() {
    return (typeof Game !== 'undefined' && Game.player && Game.player.story)
      ? Game.player.story : defaultStory();
  },

  chapter(n) {
    const s = this.state();
    const num = n || s.ch || 1;
    return STORY_CHAPTERS[clamp(num, 1, STORY_CHAPTERS.length) - 1];
  },

  /** 저장된 진행 상태를 즉시 기록 (컷신 분기 등) */
  save() {
    if (typeof Game !== 'undefined' && Game.saveGame) Game.saveGame();
  },

  /** 챕터 시작 리본용 짧은 제목 (14자 이내) */
  ribbon(n) {
    const ch = this.chapter(n);
    return ch ? (ch.ribbon || ch.title) : '';
  },

  isCleared(n) { return this.state().cleared.includes(n); },

  /* ---------------- 인연(Bond) ---------------- */
  /** 인연 단계 (0~3) */
  bondTier(id) {
    const b = this.state().bonds || {};
    return clamp(Math.floor(Number(b[id]) || 0), 0, 3);
  },

  /** 인연이 실제 능력치·내실에 보태는 값 */
  bondBonus(kind, st) {
    const s = st || this.state();
    const t = (id) => clamp(Math.floor(Number((s.bonds || {})[id]) || 0), 0, 3);
    if (kind === 'heal') return t('mari') >= 2 ? 0.25 : t('mari') >= 1 ? 0.10 : 0;
    if (kind === 'shop') return t('deokpal') >= 2 ? 0.15 : t('deokpal') >= 1 ? 0.05 : 0;
    if (kind === 'crit') return t('soha') >= 1 ? 0.05 : 0;
    if (kind === 'critDmg') return t('soha') >= 2 ? 0.30 : 0;
    if (kind === 'hp') {
      /* 은동이 2단계 +120 · 단비 1/2/3단계 5/15/30% (기준 1,000) */
      const danbiHp = t('danbi') >= 3 ? 300 : t('danbi') >= 2 ? 150 : t('danbi') >= 1 ? 50 : 0;
      return (t('eundongi') >= 2 ? 120 : 0) + danbiHp;
    }
    if (kind === 'killHp') return t('eundongi') >= 1 ? 8 : 0;
    if (kind === 'mp') return t('isol') >= 1 ? 20 : 0;
    if (kind === 'mpRegen') return t('isol') >= 2 ? 0.3 : 0;
    if (kind === 'move') return t('haram') >= 1 ? 0.08 : 0;
    if (kind === 'cdr') return t('dodam') >= 1 ? 0.05 : 0;
    if (kind === 'def') return t('noeul') >= 2 ? 0.08 : 0;
    if (kind === 'sight') return t('noeul') >= 1 ? 2 : 0;
    return 0;
  },

  /** 합주 게이지용 인연 기여 합 (1단계 2 · 2단계 3 · 3단계 5) */
  bondGauge() {
    const b = this.state().bonds || {};
    let n = 0;
    for (const npc of BOND_NPCS) {
      const t = clamp(Math.floor(Number(b[npc.id]) || 0), 0, 3);
      if (t > 0) n += BOND_TIERS[t - 1].gauge;
    }
    return n;
  },

  /** 인연 창·스탯 창이 쓰는 목록 */
  bondList() {
    const b = this.state().bonds || {};
    return BOND_NPCS.map(npc => {
      const tier = clamp(Math.floor(Number(b[npc.id]) || 0), 0, 3);
      const meta = tier > 0 ? npc.tiers[tier - 1] : null;
      return {
        id: npc.id, name: npc.name, role: npc.role, portrait: npc.portrait,
        color: npc.color, open: !!npc.open, tier,
        tierName: tier > 0 ? BOND_TIERS[tier - 1].name : '아직 모름',
        effect: meta ? meta.effect : '',
        next: tier < 3 ? npc.tiers[tier] : null,
        nextCond: tier < 3 ? npc.tiers[tier].cond : '최고 단계'
      };
    });
  },

  /** 현재 단계의 효과 문구 (없으면 다음 조건) */
  bondText(id) {
    const row = this.bondList().find(r => r.id === id);
    if (!row) return '';
    if (row.tier > 0) return row.effect;
    return row.nextCond;
  },

  /** 조건을 채운 인연 사건을 차례로 연다 (1단계는 1~4장 안에서 끝난다) */
  checkBondEvents() {
    const s = this.state();
    if (!s.bonds) s.bonds = {};
    if (!s.bondEvents) s.bondEvents = {};
    const gained = [];
    for (const ev of BOND_EVENTS) {
      if (s.bondEvents[ev.id]) continue;
      if (s.ch < ev.ch) continue;
      if ((s.bonds[ev.npc] || 0) + 1 !== ev.tier) continue;
      let ok = false;
      try { ok = !!ev.when(s); } catch (e) { ok = false; }
      if (!ok) continue;
      s.bonds[ev.npc] = ev.tier;
      s.bondEvents[ev.id] = true;
      gained.push(ev);
    }
    if (!gained.length) return gained;
    if (typeof Game !== 'undefined' && Game.player) {
      const last = gained[gained.length - 1];
      const npc = BOND_NPCS.find(n => n.id === last.npc);
      Game.addFloat(Game.player.x, Game.player.y - 108, `인연 · ${npc ? npc.name : ''} ${last.tier}단계`, npc ? npc.color : '#ffe9a6', 16);
      Game.addSparkle(Game.player.x, Game.player.y - 52, npc ? npc.color : '#ffe9a6', 24);
      const banner = {
        t: 5.4, max: 5.4, style: 'start', title: last.title,
        lines: [last.line1, last.line2]
      };
      if (Game.storyBanner) Game.storyBannerNext = banner; else Game.storyBanner = banner;
    }
    for (const ev of gained) {
      const npc = BOND_NPCS.find(n => n.id === ev.npc);
      if (typeof UI !== 'undefined') UI.toast(`인연 ${ev.tier}단계 · ${npc ? npc.name : ''} — ${npc ? npc.tiers[ev.tier - 1].effect : ''}`, npc ? npc.color : '#ffe9a6');
    }
    Sound.play('story');
    this.save();
    return gained;
  },

  /** 오두막·마을 사건 깃발 (1장~4장 목표) */
  flag(id) {
    const s = this.state();
    if (!['hinge', 'salePhoto', 'scoreCover', 'firstChord', 'practice', 'sluice'].includes(id)) return false;
    if (s[id]) return false;
    s[id] = 1;
    this.checkBondEvents();
    this.check();
    this.save();
    return true;
  },

  /** 2단계 — 거점 이야기 지점 · 8장 진행 깃발 */
  progress(id) {
    const s = this.state();
    const say = (text, color) => { if (typeof UI !== 'undefined') UI.toast(text, color || '#ffe9b8'); };
    if (id === 'lantern') {
      if (s.ch !== 6 || s.ch6Complete || s.lanterns >= 3) return false;
      s.lanterns = Math.min(3, (s.lanterns || 0) + 1);
      say(`육지 유도등 ${s.lanterns}/3 — 안개가 조금 걷힙니다`, '#ffe6a0');
      if (typeof Game !== 'undefined' && Game.player) {
        Game.addSparkle(Game.player.x, Game.player.y - 60, '#ffe6a0', 20);
        Game.addEffect({ type: 'pillar', x: Game.player.x, y: Game.player.y, life: 1.0, maxLife: 1.0, color: '#ffe6a0' });
      }
    } else if (id === 'envelope') {
      if (s.ch !== 7 || s.ch7Complete || s.envelopes >= 3) return false;
      s.envelopes = Math.min(3, (s.envelopes || 0) + 1);
      say(`젖은 봉투 ${s.envelopes}/3 — 주소가 조금씩 읽힙니다`, '#f0d8ff');
      if (typeof Game !== 'undefined' && Game.player) Game.addSparkle(Game.player.x, Game.player.y - 60, '#f0d8ff', 16);
    } else if (id === 'bell') {
      if (s.ch !== 7 || s.ch7Complete || s.bellHeard) return false;
      s.bellHeard = 1;
      say('종이 여섯 번 울리고, 일곱 번째 자리에서 추가 멈춥니다', '#ffe6a0');
      if (typeof Game !== 'undefined' && Game.player) {
        Game.shake(3);
        Game.addEffect({ type: 'shockRing', x: Game.player.x, y: Game.player.y - 40, life: 0.8, maxLife: 0.8, r: 60, color: '#ffe6a0' });
      }
    } else if (id === 'wetScore') {
      if (s.wetScore) return false;
      s.wetScore = 1;
    } else if (id === 'ch8Score') {
      if (s.ch !== 8 || s.ch8Score) return false;
      s.ch8Score = 1;
    } else if (id === 'ch8Vial') {
      if (s.ch !== 8 || s.ch8Vial) return false;
      s.ch8Vial = 1;
      s.flashbackSeen = true;
    } else if (id === 'ch8Buyer') {
      if (s.ch !== 8 || s.ch8Buyer) return false;
      s.ch8Buyer = 1;
    } else {
      return false;
    }
    this.checkBondEvents();
    this.check();
    this.save();
    return true;
  },

  /** 매수인 방문까지 남은 날 (5~7장 3·2·1, 8장 당일 = -1, 그 외 0) */
  dday() {
    const s = this.state();
    if (s.ch >= 5 && s.ch <= 7) return 8 - s.ch;
    if (s.ch === 8 && !s.ch8Complete) return -1;
    if (s.ch >= 1 && s.ch <= 4) return Math.max(1, 8 - s.ch);
    return 0;
  },

  bossCalm(bossType) { return BOSS_CALM[bossType] || BOSS_CALM.boss; },

  goals(chapter, s) {
    const st = s || this.state();
    return (chapter || this.chapter()).goals.map(g => {
      let prog = 0;
      try { prog = Number(g.get(st)) || 0; } catch (e) { prog = 0; }
      const ch = chapter || this.chapter();
      const done = (st.ending && ch.n < 5) ||
        (ch.n === 5 && st.ch5Complete) || (ch.n === 6 && st.ch6Complete) ||
        (ch.n === 7 && st.ch7Complete) || (ch.n === 8 && st.ch8Complete) || prog >= g.need;
      return { id: g.id, text: g.text, need: g.need, prog: done ? g.need : Math.min(g.need, prog), done };
    });
  },

  progressText(chapter, s) {
    const gs = this.goals(chapter, s);
    const done = gs.filter(g => g.done).length;
    return `${done}/${gs.length}`;
  },

  pieceIds() {
    const s = this.state();
    return Object.keys(MELODY_PIECES).filter(k => s.pieces[k]);
  },

  pieceCount() { return this.pieceIds().length; },

  hasPiece(id) { return !!this.state().pieces[id]; },

  /** 목표 카운터 증가 (현재 챕터의 목표일 때만) */
  bump(id, n) {
    const s = this.state();
    if (s.ending && s.ch < 5) return false;
    const ch = this.chapter();
    if (!ch || !ch.goals.some(g => g.id === id)) return false;
    s[id] = (s[id] || 0) + (n || 1);
    this.check();
    return true;
  },

  /* ---------------- 장면별 훅 ---------------- */
  greet(npcId) {
    const s = this.state();
    if (s.ch !== 1 || s.ending || !npcId) return false;
    if (s.greet[npcId]) return false;
    s.greet[npcId] = true;
    const n = Object.keys(s.greet).length;
    if (typeof UI !== 'undefined') {
      UI.toast(`인사 나누기 ${Math.min(2, n)}/2`, '#ffe9a6');
    }
    this.check();
    return true;
  },

  onKill(type) {
    const s = this.state();
    if (s.ch === 5 && !s.ch5Complete && type === 'star_sprite') {
      s.starKills = (s.starKills || 0) + 1;
      this.check();
      return true;
    }
    if (s.ch !== 1 || s.ending) return;
    if (type === 'boss') return;
    this.bump('hunt', 1);
  },

  wantsScore() {
    const s = this.state();
    return s.ch === 2 && !s.ending && (s.fish || 0) < 1;
  },

  onScoreFound() {
    const s = this.state();
    if (s.ch !== 2 || s.ending) return false;
    s.fish = (s.fish || 0) + 1;
    /* 제2장 — 줄을 타고 물빛이 먼저 올라온다 (수문을 열기 전에 필요) */
    s.pieces.water = true;
    if (typeof UI !== 'undefined') {
      UI.toast('물빛 음표를 건졌습니다 — 모닥불에서 연주해 보세요', '#8fd8ff');
    }
    this.checkBondEvents();
    this.check();
    return true;
  },

  onBossCalmed() {
    const s = this.state();
    const bossType = arguments.length ? arguments[0] : 'boss';
    /* 2단계 — 거점 수호 보스 3종 */
    if (bossType === 'boss_water') {
      s.rootBoss = 1;
      if (typeof Game !== 'undefined' && Game.player) {
        Game.addFloat(Game.player.x, Game.player.y - 100, '물길이 나뉩니다', '#8fd8ff', 17);
        Game.addSparkle(Game.player.x, Game.player.y - 52, '#8fd8ff', 26);
      }
      if (typeof UI !== 'undefined') UI.toast('골잠이가 수문을 제 앞발로 받쳐 줍니다', '#8fd8ff');
      this.checkBondEvents(); this.check(); this.save();
      return true;
    }
    if (bossType === 'boss_whale') {
      if (s.ch === 6 && !s.ch6Complete) {
        s.whale = 1;
        if (typeof Game !== 'undefined' && Game.player) {
          Game.addFloat(Game.player.x, Game.player.y - 100, '고래가 길을 비춥니다', '#b8e8ff', 17);
          Game.addSparkle(Game.player.x, Game.player.y - 52, '#b8e8ff', 26);
        }
        if (typeof UI !== 'undefined') UI.toast('등불등이 암초의 위치를 비춥니다', '#b8e8ff');
        this.check();
      }
      this.checkBondEvents(); this.save();
      return true;
    }
    if (bossType === 'boss_mail') {
      if (s.ch === 7 && !s.ch7Complete) s.mailBoss = 1;
      if (typeof Game !== 'undefined' && Game.player) {
        Game.addFloat(Game.player.x, Game.player.y - 100, '반송이 시작됩니다', '#f0d8ff', 17);
        Game.addSparkle(Game.player.x, Game.player.y - 52, '#f0d8ff', 26);
      }
      if (typeof UI !== 'undefined') UI.toast('호롱이 제 발밑의 봉투부터 주워 돌려줍니다', '#f0d8ff');
      this.checkBondEvents(); this.check(); this.save();
      return true;
    }
    /* 제5장 — 잠든 별: 아르카와 공명 */
    if (bossType === 'boss2' && s.ch === 5 && !s.ch5Complete) {
      s.arka = 1;
      if (!s.pieces.star) {
        s.pieces.star = true;
        if (typeof Game !== 'undefined' && Game.player) {
          Game.addFloat(Game.player.x, Game.player.y - 96, '잠든 별의 멜로디', MELODY_PIECES.star.color, 16);
          Game.addSparkle(Game.player.x, Game.player.y - 52, MELODY_PIECES.star.color, 26);
        }
      }
      this.checkBondEvents(); this.check(); this.save();
      return true;
    }
    if (bossType === 'boss4') {
      if (s.ch !== 7 || s.ch7Complete) return false;
      if (!s.ch7Boss) {
        s.ch7Boss = 1;
        if (typeof Game !== 'undefined' && Game.player) {
          Game.addSparkle(Game.player.x, Game.player.y - 52, '#ffe6a0', 26);
          Game.addFloat(Game.player.x, Game.player.y - 100, '시간이 다시 흐릅니다', '#ffe6a0', 17);
        }
        if (typeof UI !== 'undefined') UI.toast('제7장 목표 — 크로노스와 공명했습니다', '#ffe6a0');
      }
      this.check();
      return true;
    }
    if (bossType === 'boss3' && s.ch === 6 && !s.ch6Complete) {
      s.boss3 = (s.boss3 || 0) + 1;
      if (!s.pieces.tide) {
        s.pieces.tide = true;
        if (typeof Game !== 'undefined' && Game.player) {
          Game.addFloat(Game.player.x, Game.player.y - 96, '조류의 뱃노래 조각', MELODY_PIECES.tide.color, 16);
          Game.addSparkle(Game.player.x, Game.player.y - 52, MELODY_PIECES.tide.color, 22);
        }
      }
      if (typeof Game !== 'undefined') {
        const scene = {
          t: 5.2, max: 5.2, style: 'scene', title: '루카의 뱃노래',
          lines: [
            '마지막 음이 닿자 루카는 천천히 닻을 내렸습니다. 바람이 잦아들고, 돛 아래 푸른 등불이 다시 켜졌어요.',
            '루카: 그 노래를 기억하고 있었군요. 이제 안개가 길을 막지 않을 겁니다.'
          ]
        };
        if (Game.storyBanner || Game.storyBannerNext) Game.storyBannerNext = scene;
        else Game.storyBanner = scene;
      }
      this.check();
      return true;
    }
    if (s.ch !== 3 || s.ending) return false;
    s.boss = (s.boss || 0) + 1;
    this.checkBondEvents();
    this.check();
    return true;
  },

  onMapVisit(mapId) {
    const s = this.state();
    /* 2단계 — 신규 거점 3곳 도착 */
    if (mapId === 'root_village') {
      const first = !s.rootVisit;
      s.rootVisit = 1;
      if (first && typeof Game !== 'undefined') {
        const banner = {
          t: 5.0, max: 5.0, style: 'start', title: '잔뿌리골',
          lines: ['언덕 아래 수로와 갈대밭 사이에 묘목 농가가 있습니다. 단비가 삽을 든 채 고개를 듭니다.']
        };
        if (Game.storyBanner) Game.storyBannerNext = banner; else Game.storyBanner = banner;
      }
      this.checkBondEvents(); this.check(); this.save();
      return first;
    }
    if (mapId === 'tide_port') {
      const first = !s.tideVisit;
      s.tideVisit = 1;
      if (first && typeof Game !== 'undefined') {
        const banner = {
          t: 5.0, max: 5.0, style: 'start', title: '물때포구',
          lines: ['부표 줄이 끊겨 암초 쪽으로 떠내려갔습니다. 순덕이 손을 흔들고, 현복이 기름천을 듭니다.']
        };
        if (Game.storyBanner) Game.storyBannerNext = banner; else Game.storyBanner = banner;
      }
      this.check(); this.save();
      return first;
    }
    if (mapId === 'mail_stop') {
      const first = !s.mailVisit;
      s.mailVisit = 1;
      if (first && typeof Game !== 'undefined') {
        const banner = {
          t: 5.0, max: 5.0, style: 'start', title: '바람우편정거장',
          lines: ['반송함 뚜껑이 뜯겨 있고, 봉투가 구름 아래로 흩날립니다. 이솔이 젖은 편지를 폅니다.']
        };
        if (Game.storyBanner) Game.storyBannerNext = banner; else Game.storyBanner = banner;
      }
      this.check(); this.save();
      return first;
    }
    /* 7장을 마친 뒤 시계탑·성소 쪽에 서면 8장이 이어진다 */
    if ((mapId === 'clocktower' || mapId === 'sanctum') && s.ch7Complete && !s.ch8Started) {
      if (typeof Cutscene !== 'undefined') Cutscene.play('ch8', { after: () => this.startCh8() });
      else this.startCh8();
      return true;
    }
    return false;
  },

  onReturnToTown() {
    const s = this.state();
    if (s.ch !== 5 || s.ch5IntroSeen || s.ch5Complete) return false;
    s.ch5IntroSeen = true;
    const banner = {
      t: 5.2, max: 5.2, style: 'start', title: '제5장 · 안개 너머의 뱃노래',
      lines: ['바다에서 돌아온 악보가 모닥불 곁에 조용히 놓였습니다. 이번 노래는 안개 너머의 누군가를 기다립니다.']
    };
    if (typeof Game !== 'undefined') {
      if (Game.storyBanner) Game.storyBannerNext = banner;
      else Game.storyBanner = banner;
      Game.saveGame();
    }
    return true;
  },

  onGather(kind) {
    const s = this.state();
    if (s.ch === 5 && !s.ch5Complete && kind === 'star_shard') {
      s.starShards = Math.min(9, (s.starShards || 0) + 1);
      this.check();
      return true;
    }
    if (s.ch === 5 && !s.ch5Complete && (kind === 'fog_shell' || kind === 'drift_score')) {
      s.coastClues = Math.min(9, (s.coastClues || 0) + 1);
      this.check();
      return true;
    }
    return false;
  },

  /** 3-5 — 마을로 돌아와 단풍나무가 2단계로 피어나는 순간 */
  onReturnBloom() {
    const s = this.state();
    if (s.ending || s.bloom < 2 || s.bloomSeen) return false;
    s.bloomSeen = true;
    if (typeof Game !== 'undefined' && Game.player) {
      Game.chapterFlash = 1.4;
      Game.addSparkle(MAPS.town.guardian.x, MAPS.town.guardian.y - 140, '#ffd06a', 30);
      if (typeof UI !== 'undefined') UI.toast('수호 단풍나무가 황금빛으로 피어납니다', '#ffe06a');
    }
    return true;
  },

  /* ---------------- 완료 ---------------- */
  check() {
    const s = this.state();
    if (s.ch8Complete) return false;
    if (s.ch7Complete && !s.ch8Started) return false;
    if (s.ch6Complete && !s.ch7Started) return false;
    if (s.ch5Complete && !s.ch6Started) return false;
    if (s.ending && s.ch < 5) return false;
    const ch = this.chapter();
    if (!ch) return false;
    const gs = this.goals(ch, s);
    if (gs.length && gs.every(g => g.done)) {
      this.complete(ch);
      return true;
    }
    return false;
  },

  complete(ch) {
    const s = this.state();
    if (!ch) return false;
    if (s.cleared.includes(ch.n)) return false;
    s.cleared.push(ch.n);
    if (ch.piece && MELODY_PIECES[ch.piece]) s.pieces[ch.piece] = true;
    if (ch.n === 2) s.guitar = 2;
    if (ch.n === 3) { s.bloom = 2; s.bloomSeen = false; }
    if (ch.n === 4) {
      s.ending = true; s.ch = 5; s.ch5IntroSeen = false;
      if (typeof Cutscene !== 'undefined') Cutscene.queueScene('ch5');
    }
    else if (ch.n === 5) {
      /* 5장 완료 → 모닥불(또는 자동)에서 6장 컷신이 이어진다 */
      s.ending = true; s.ch5Complete = true; s.ch = 5;
      if (typeof Cutscene !== 'undefined') Cutscene.queueScene('ch6');
    }
    else if (ch.n === 6) {
      s.ch6Complete = true; s.ch = 6;
      if (typeof Cutscene !== 'undefined') Cutscene.queueScene('ch7');
    }
    else if (ch.n === 7) {
      s.ch7Complete = true; s.ch = 7; s.ch7Boss = 1; s.cloudVisited = true; s.clockVisited = true;
      /* 제7장 클리어 = 일곱 번째 박 확인 → 제8장이 즉시 이어진다 */
      if (typeof Cutscene !== 'undefined') Cutscene.queueScene('ch8');
    }
    else if (ch.n === 8) {
      s.ch8Complete = true; s.revealed = s.revealed || {};
      s.revealed.ch8 = true; s.ch = 8; s.ch8Buyer = 1;
      s.title = s.title || '한 박 너머';
      s.guitar = 3;
      if (typeof Cutscene !== 'undefined') Cutscene.queueScene('ch8end');
    }
    else {
      s.ch = ch.n + 1;
      if (ch.n >= 1 && ch.n <= 3 && typeof Cutscene !== 'undefined') Cutscene.queueScene('ch' + (ch.n + 1));
    }
    s.greet = {}; s.hunt = 0; s.deliver = 0; s.fish = 0; s.play = 0; s.boss = 0; s.chorus = 0;
    s.hinge = 0; s.salePhoto = 0; s.scoreCover = 0; s.firstChord = 0; s.practice = 0; s.sluice = 0;
    s.fireRead = 0;
    if (ch.n !== 4 && s.npcSeen) s.npcSeen = {};

    const piece = ch.piece ? MELODY_PIECES[ch.piece] : null;
    if (typeof Game !== 'undefined' && Game.player) {
      const banner = {
        t: 5.6, max: 5.6, style: 'clear',
        title: ch.clearTitle,
        lines: [ch.clearLine1, ch.clearLine2]
      };
      /* 4장은 합주 연출(9초 + 2초 정적)이 끝난 뒤 클리어 배너를 띄운다 */
      if (ch.n === 4 && Game.finaleT > 0) Game.storyBannerPending = banner;
      else Game.storyBanner = banner;
      /* 3순위 — 챕터 클리어 연출: 따뜻한 섬광 + 흩날리는 잎 */
      Game.chapterFlash = 1.4;
      Game.shake(ch.n === 4 ? 3 : 3.5);
      for (let i = 0; i < 14; i++) {
        Game.addEffect({
          type: 'confetti', x: Game.player.x + rand(-150, 150), y: rand(40, 160),
          life: rand(2.0, 3.2), maxLife: 3.2,
          vx: rand(-18, 18), vy: rand(28, 64), spin: rand(0.4, 1.2),
          color: pick(['#ffb45a', '#ffe06a', '#ff8a6a', '#c8a8ff'])
        });
      }
      if (piece) {
        Game.addFloat(Game.player.x, Game.player.y - 92, `멜로디 조각 · ${piece.short}`, piece.color, 16);
        Game.addSparkle(Game.player.x, Game.player.y - 46, piece.color, 26);
        Game.addEffect({ type: 'pillar', x: Game.player.x, y: Game.player.y, life: 1.2, maxLife: 1.2, color: piece.color });
      }
      Sound.play('story');
      Game.saveGame();
    }
    return true;
  },

  /* ---------------- 2단계: 5~8장 시작 ---------------- */
  startCh5() {
    const s = this.state();
    if (s.ch5Complete) { s.ch = 5; return false; }
    s.ch5Started = true;
    s.ending = true;
    s.ch = 5;
    this.save();
    return true;
  },

  startCh6() {
    const s = this.state();
    if (s.ch6Complete) { s.ch = 6; return false; }
    if (!s.ch5Complete) return false;
    s.ch6Started = true;
    s.ch5AfterwordSeen = true;
    s.ch = 6;
    this.save();
    return true;
  },

  startCh7() {
    const s = this.state();
    if (s.ch7Complete) { s.ch = 7; return false; }
    if (!s.ch6Complete) return false;
    s.ch7Started = true;
    s.ch = 7;
    this.save();
    return true;
  },

  startCh8() {
    const s = this.state();
    if (s.ch8Complete) { s.ch = 8; return false; }
    if (!s.ch7Complete) return false;
    s.ch8Started = true;
    s.ch = 8;
    const banner = {
      t: 5.4, max: 5.4, style: 'start', title: '제8장 · 내가 치지 않은 음',
      lines: ['종이 여섯 번 울리고 일곱 번째 자리가 비었습니다. 오늘, 매수인이 오두막에 옵니다.']
    };
    if (typeof Game !== 'undefined') {
      if (Game.storyBanner) Game.storyBannerNext = banner; else Game.storyBanner = banner;
      Game.saveGame();
    }
    this.save();
    return true;
  },

  /* ---------------- 모닥불 도입 컷신 ---------------- */
  /** 모닥불 상호작용 때 재생할 컷신이 있는가 (1장 도입 · 5~8장 도입) */
  beginCampfireCutscene() {
    const s = this.state();
    if (s.ch === 1 && !s.ch1IntroSeen) {
      s.ch1IntroSeen = true;
      this.save();
      return 'ch1';
    }
    /* 4장을 마친 뒤 모닥불 — 잠든 별(5장) 이야기를 연다 */
    if (s.ending && !s.ch5Started && !s.ch5Complete) {
      s.ch5Started = true;
      s.ch = 5;
      this.save();
      return 'ch5';
    }
    /* 5장을 마친 뒤 모닥불 — 배가 돌아오는 쪽(6장) */
    if (s.ch5Complete && !s.ch6Started) {
      s.ch6IntroSeen = true;
      this.save();
      return 'ch6';
    }
    /* 6장을 마친 뒤 모닥불 — 돌아온 종이(7장) */
    if (s.ch6Complete && !s.ch7Started && !s.ch7IntroSeen) {
      s.ch7IntroSeen = true;
      this.save();
      return 'ch7';
    }
    return null;
  },

  /* ---------------- 모닥불 · NPC 대사 ---------------- */
  /** 모닥불 창을 열 때마다 호출 — 첫 방문/반복 문구를 가른다 */
  markCampfireRead() {
    const s = this.state();
    s.fireRead = this.chapter().n;
    if (s.ch5Complete) s.ch5AfterwordSeen = true;
    if (s.ch8Complete) s.ch8AfterwordSeen = true;
    return s.fireRead;
  },

  /** 모닥불 내레이션 — 장 진행 · 엔딩 후 시간대/고원 분기 4종 */
  campfireLine(opts) {
    const o = opts || {};
    const s = this.state();
    /* 2단계 — 5~8장 (반전 전후 문구를 가른다) */
    if (s.ch >= 5 && s.ch <= 8) {
      const ch = this.chapter();
      if (s.ch === 8 && s.ch8Complete && s.ch8AfterwordSeen) {
        /* 8장 후일담을 한 번 본 뒤에는 시간대·고원 4종 내레이션 */
        if (s.highland || o.highland) return CAMPFIRE_ENDING_LINES.highland;
        const hour = o.hour === undefined ? new Date().getHours() : Number(o.hour);
        if (hour >= 5 && hour < 11) return CAMPFIRE_ENDING_LINES.morning;
        if (hour >= 20 || hour < 5) return CAMPFIRE_ENDING_LINES.night;
        return CAMPFIRE_ENDING_LINES.base;
      }
      if (s.ch === 8 && s.ch8Complete) return ch.afterword || ch.campfire;
      if (s.ch === 7 && s.ch7Complete && !s.ch8Started) return ch.afterword || ch.campfire;
      if (s.ch === 6 && s.ch6Complete && !s.ch7Started) return ch.afterword || ch.campfire;
      if (s.ch === 5 && s.ch5Complete && !s.ch6Started) return ch.afterword || ch.campfire;
      if (ch && ch.campfireRepeat && s.fireRead === ch.n) return ch.campfireRepeat;
      return ch ? ch.campfire : '';
    }
    if (s.ending) {
      if (s.highland || o.highland) return CAMPFIRE_ENDING_LINES.highland;
      const hour = o.hour === undefined ? new Date().getHours() : Number(o.hour);
      if (hour >= 5 && hour < 11) return CAMPFIRE_ENDING_LINES.morning;
      if (hour >= 20 || hour < 5) return CAMPFIRE_ENDING_LINES.night;
      return CAMPFIRE_ENDING_LINES.base;
    }
    const ch = this.chapter();
    if (!ch) return '';
    if (ch.n === 1 && s.pieces.ember && ch.campfireLit) return ch.campfireLit;
    if (ch.campfireRepeat && s.fireRead === ch.n) return ch.campfireRepeat;
    return ch.campfire;
  },

  /** NPC 대화를 열 때 호출 — 에필로그 분기 순환 */
  noteNpcTalk(npcId) {
    const s = this.state();
    if (!npcId) return 0;
    s.npcSeen = s.npcSeen || {};
    const n = s.npcSeen[npcId] || 0;
    s.npcSeen[npcId] = Math.min(9, n + 1);
    /* 대화로 열리는 인연 사건 확인 */
    this.checkBondEvents();
    return n;
  },

  npcLine(npcId) {
    const s = this.state();
    const ch = this.chapter();
    if (!ch) return '';
    if (s.ch >= 5 && !s.ch8Complete) return (ch.npc && ch.npc[npcId]) || '';
    if (s.ending) {
      const set = NPC_ENDING_LINES[npcId];
      if (!set) return '';
      const n = (s.npcSeen && s.npcSeen[npcId]) || 0;
      if (npcId === 'healer') {
        if (typeof Game !== 'undefined' && Game.player && Game.player.job) return set.job;
        if (n === 0) return set.main;
        if (n === 1) return set.repeat;
        return set.enhance;
      }
      if (n === 0) return set.main;
      if (n === 1) return set.repeat;
      if (n === 2) return set.ledger;
      return set.enhance;
    }
    return (ch.npc && ch.npc[npcId]) || '';
  },

  /** 모닥불: 멜로디 연주 (진행 목표 반영) */
  playAtCampfire() {
    const s = this.state();
    const pieces = this.pieceIds();
    /* 제1장 — 아직 조각이 없어도 꺼진 재에 첫 화음을 울릴 수 있다 */
    const firstChord = s.ch === 1 && !s.firstChord && !s.ending;
    if (!pieces.length && !firstChord) {
      if (typeof UI !== 'undefined') UI.toast('아직 연주할 멜로디 조각이 없습니다', '#ffe9b8');
      return false;
    }
    if (s.ch === 6 && !s.ch6Complete && !s.pieces.tide) {
      if (typeof UI !== 'undefined') UI.toast('루카의 뱃노래 조각을 먼저 찾아보세요', '#9bd8df');
      return false;
    }
    s.played = (s.played || 0) + 1;
    if (typeof Sound !== 'undefined') Sound.play(s.guitar >= 2 ? 'guitar2' : 'guitar');
    if (typeof Game !== 'undefined' && Game.player) {
      const cf = MAPS.town.campfire || { x: Game.player.x, y: Game.player.y };
      const shown = pieces.length ? pieces : ['ember'];
      for (let i = 0; i < Math.max(4, shown.length * 2); i++) {
        Game.addEffect({
          type: 'note', x: cf.x + rand(-22, 22), y: cf.y - 40 - rand(0, 10),
          life: rand(0.9, 1.5), maxLife: 1.5,
          vx: rand(-22, 22), vy: rand(-70, -38),
          color: MELODY_PIECES[shown[i % shown.length]].color, note: i
        });
      }
      Game.addSparkle(cf.x, cf.y - 30, firstChord ? '#ffb45a' : '#ffe9a6', 16);
    }
    if (s.ch === 1) this.flag('firstChord');
    else this.bump('play', 1);
    return true;
  },

  /** 4장: 마을의 합주 — 연출은 Game.startFinale() (주민 실루엣 · 박수 · 2초 정적) */
  finale() {
    const s = this.state();
    if (s.ch !== 4 || s.ending) return false;
    if (this.pieceCount() < 3) return false;
    if (typeof Game !== 'undefined' && Game.player && typeof Game.startFinale === 'function') {
      Game.startFinale();
    }
    s.chorus = 1;
    this.checkBondEvents();
    this.check();
    return true;
  },

  /** NPC 초상화 표정 — 대화 맥락(장 · 엔딩 · 제6장)에 따라 바뀐다 */
  npcExpression(npcId) {
    const s = this.state();
    if (s.revealed && s.revealed.ch8) return npcId === 'shop' ? 'laugh' : 'happy';
    if (s.ch8Started) return npcId === 'shop' ? 'serious' : 'worry';
    if (s.ch6Complete) return npcId === 'shop' ? 'laugh' : 'happy';
    if (s.ch === 6) return 'base';
    if (s.ch === 3 || s.ch === 5) return npcId === 'shop' ? 'serious' : 'worry';
    if (s.ch === 4 && s['ending']) return npcId === 'shop' ? 'laugh' : 'happy';
    if (s.ending && s.ch5Complete) return npcId === 'shop' ? 'laugh' : 'happy';
    return 'base';
  },

  /** HUD/추적기용 요약 */
  snapshot() {
    const s = this.state();
    const ch = this.chapter();
    return {
      chapter: ch,
      goals: ch ? this.goals(ch, s) : [],
      pieces: this.pieceIds(),
      totalChapters: STORY_CHAPTERS.length,
      cleared: s.cleared.slice(),
      ending: s.ending,
      deadline: this.dday(),
      bonds: this.bondList(),
      bondGauge: this.bondGauge(),
      ch8Complete: !!s.ch8Complete,
      revealed: !!(s.revealed && s.revealed.ch8),
      title: s.title || ''
    };
  }
};

/* ==================================================================================
   4단계 — 확장 맵 현지 NPC · 지역 배경 스토리
     · 별빛 단풍 고원 · 안개 단풍 해안 · 구름 위의 단풍 길 · 잊혀진 시계탑
     · 세이브 v13 의 region 필드에 '이야기를 들은 NPC'가 남는다 (v1~v12 자동 병합)
   ================================================================================== */
const REGION_NPC_STORY = {
  starwatcher: {
    quest: 'highland_starlight',
    role: '별빛 단풍 고원의 별지기',
    color: '#cfe4ff',
    portrait: 'portrait-soha',
    pages: [
      '여기, 별이 잠든 자리예요. 낮에도 발밑에서 별가루가 반짝이죠? 고원의 흙은 한번 머금은 별빛을 오래 놓지 않아요.',
      '아주 먼 옛날, 하늘의 별 하나가 이 고원에 내려앉았어요. 마을 사람들은 그 별을 지키려고 제단을 세웠고요.',
      '그 별을 지키던 수호자가 아르카예요. 별이 잠들자 아르카도 함께 잠들었죠. 누군가 노래로 깨워 주기 전까지는요.',
      '아르카는 싸우는 자가 아니에요. 흐트러지는 별빛을 붙잡아 두는 자죠. 그래서 그 앞에서는 검보다 선율이 먼저였어요.',
      '제가 별빛 조각을 모으는 것도 그래서예요. 아르카가 다시 눈을 뜰 때, 제단에 별을 하나 더 밝혀 주려고요.'
    ],
    repeat: [
      '별빛 조각이 모이면 제단이 조금 더 밝아질 거예요.',
      '아르카는 아직 같은 자리에서 잠들어 있어요. 서두르지 않아도 괜찮아요.'
    ],
    hint: '고원의 별빛 조각과 별빛 정령을 살펴봐 주세요.'
  },
  lighthouse: {
    quest: 'coast_lantern',
    role: '안개 단풍 해안의 등대지기',
    color: '#9bd8df',
    portrait: 'portrait-noeul',
    pages: [
      '이 안개는 바다가 숨 쉬는 소리예요. 아침엔 얇고 밤엔 두껍죠. 그래서 이 등대는 아직 꺼지지 않았어요.',
      '저기 보이는 배가 루카 선장의 배예요. 오래전 안개 속에서 길을 잃고, 그대로 이 해안에 남았죠.',
      '루카는 배를 버리지 못했어요. 선원들은 모두 내려보내고, 자기 혼자 마지막까지 뱃노래를 불렀어요.',
      '그 노래가 아직 안개에 남아 있어요. 파도 소리 사이로 들릴 때면, 저는 등불을 조금 더 밝혀 두곤 해요.',
      '혹시 그 노래에 답할 수 있다면, 루카도 언젠가 닻을 거둘 거예요. 그게 이 해안의 마지막 등불이겠죠.'
    ],
    repeat: [
      '등불은 꺼지지 않아요. 오늘 밤에도 안개가 얇아지길 기다릴 뿐이죠.',
      '바다 유리와 조가비는 파도가 오래 다듬은 것들이에요. 하나씩 주워 보세요.'
    ],
    hint: '등불을 밝힐 바다 유리와 안개 조가비를 모아 주세요.'
  },
  postman: {
    quest: 'cloud_letters',
    role: '구름 길의 하늘 우편배달부',
    color: '#ffe0a8',
    portrait: 'portrait-haram',
    pages: [
      '이 길은 누가 만든 게 아니에요. 구름이 스스로 쌓여 만든 길이죠. 그래서 지도에도 없어요.',
      '옛날 하늘 기사단은 이 길을 따라 마을과 마을 사이를 오가며 편지를 날랐어요. 검으로 그 편지를 지켰고요.',
      '지금은 기사들이 조금 엄해졌어요. 길을 지키느라 지나가는 사람을 먼저 겨누게 됐거든요.',
      '그래도 편지는 끊기지 않았어요. 구름 정령이 길을 밀어 주고, 기사가 길을 지켜 주니까요.',
      '제 가방에 그 마지막 편지가 남아 있어요. 받는 사람이 아직 이 길에 있다면, 꼭 전해 주고 싶네요.'
    ],
    repeat: [
      '오늘도 편지 세 통이 기다리고 있어요. 구름 길은 조금 느리지만, 늦지는 않아요.',
      '하늘 기사에게 길을 비켜 가는 법을 알려 드릴까요? 창을 세우면 돌진해 온다는 것만 기억하세요.'
    ],
    hint: '구름 베일과 하늘 기사의 창을 살펴봐 주세요.'
  },
  /* ---------------- 2단계 — 신규 거점 NPC 4인 ---------------- */
  danbi: {
    quest: 'root_rescue',
    role: '잔뿌리골의 묘목·수로지기',
    color: '#a8e0a0',
    portrait: 'portrait-danbi',
    pages: [
      '여기 물길은 언덕 아래 밭까지 이어져요. 골잠이가 수문을 지키고, 저는 묘목을 지키고요.',
      '새벽에 아래 둑이 터졌어요. 그래도 골잠이가 나쁜 애는 아니에요. 어린 묘목에 물을 몰아주려던 거니까요.',
      '사람부터 높은 둑으로 옮기면, 그다음엔 수문을 번갈아 열 수 있어요. 양쪽 다 조금씩 나눠 가지면 되니까요.',
      '제 밭 몫부터 이웃에 돌려 왔어요. 물은 나누면 줄어드는 게 아니라, 다음 철에 다시 오더라고요.',
      '첫 묘목이 뿌리를 내리면, 그때 오두막에도 한 그루 옮겨 드릴게요.'
    ],
    repeat: [
      '물길은 아직 조금씩 새고 있어요. 그래도 아침보다는 나아졌죠?',
      '갈대 섬유는 물길을 엮는 데 좋아요. 필요하면 가져가세요.'
    ],
    hint: '갈대 섬유를 모아 물길을 엮어 주세요.'
  },
  hyeonbok: {
    quest: 'tide_beacon',
    role: '물때포구의 인양공',
    color: '#c8d8e8',
    portrait: 'portrait-hyeonbok',
    pages: [
      '…손을 멈추고 듣는 편이에요. 바다에서는 그게 제일 빠르거든요.',
      '건진 물건은 주인에게 돌려주는 게 제 일이에요. 삼 년 전에도 배 틈에서 종이 한 장을 건졌습니다.',
      '물에 젖어 글씨는 다 번졌는데, 끝자락에 오선이 보이더군요. 주인을 못 찾아서 여기 두었어요.',
      '오늘 부표 줄이 끊겼어요. 저 고래가 길을 잘못 알아서 배가 암초 쪽으로 들어가고 있습니다.',
      '유도등 세 개만 밝히면, 저 고래도 포구 불빛을 확인할 거예요.'
    ],
    repeat: [
      '…부표 줄은 다시 묶어 두었어요. 아직은 손이 느리네요.',
      '젖은 물건은 천천히 말려야 해요. 종이도, 사람도요.'
    ],
    hint: '육지 유도등 세 개를 밝혀 주세요.'
  },
  isol: {
    quest: 'mail_letters',
    role: '바람우편정거장의 반송 담당',
    color: '#f0d8ff',
    portrait: 'portrait-isol',
    pages: [
      '반송함에 들어온 편지는 발신인에게 돌려보내요. 답장이 올 수 없는 편지도 여기에는 많아요.',
      '어머니에게 쓴 편지들은 제가 첫 반송함에 따로 두었어요. 돌려보내면 다시 쓸 수 없으니까요.',
      '오늘 폭풍이 우편함 뚜껑을 뜯어 냈어요. 한꺼번에 띄운 봉투가 돌풍에 찢기고 있습니다.',
      '젖은 종이는 잘못 펴면 결이 상해요. 아래쪽에서 받아서, 한 통씩 말려 주세요.',
      '편지가 다시 갈 곳을 찾으면, 제일 먼저 유준 님의 새 주소로 써 볼게요.'
    ],
    repeat: [
      '반송함의 뚜껑을 다시 달았어요. 이번엔 바람이 못 열겠죠.',
      '봉투 종이는 말려 두면 다시 쓸 수 있어요. 주소만 남아 있다면요.'
    ],
    hint: '날아간 봉투를 받아 말려 주세요.'
  },
  sundeok: {
    quest: 'tide_whale',
    role: '물때포구의 선착장 관리인',
    color: '#8fcbb8',
    portrait: 'portrait-sundeok',
    pages: [
      '출항은 못 해. 부표가 없으면 다 암초야.',
      '선원들이 다 돌아오기 전엔 나도 물러서지 않아. 그게 내 일이야.',
      '부표 줄이 해진 건 알고 있었어. 조업을 하루 더 내보낸 건 내 판단이었고.',
      '네가 출항을 멈추자고 할 때, 처음엔 화가 났어. 그런데 네 말이 맞았어.',
      '첫겨울 배에 자리를 하나 남겨 둘게. 배가 돌아오면 같이 타자.'
    ],
    repeat: [
      '부표는 다시 묶었어. 오늘은 출항하지 마.',
      '고래가 길을 알려 준다는 말, 아직도 반쯤은 못 믿겠어.'
    ],
    hint: '출항을 멈추고 유도등을 복구해 주세요.'
  },
  clockwright: {
    quest: 'clock_gears',
    role: '잊혀진 시계탑의 태엽장이',
    color: '#ffd06a',
    portrait: 'portrait-dodam',
    pages: [
      '이 시계탑은 마을의 시간을 재던 곳이에요. 지금은 멈췄지만, 톱니는 아직 돌아가고 있죠.',
      '크로노스는 이 탑의 수호자예요. 시간을 지키는 게 아니라, 시간이 흐르지 않게 붙잡고 있는 거죠.',
      '누군가 마지막 초침을 되돌리려 했어요. 그 뒤로 탑의 시간은 같은 자리에서 맴돌고 있어요.',
      '저는 그 톱니를 하나씩 맞춰 보고 있어요. 언젠가 초침이 다시 걸어가면, 크로노스도 놓아줄 거예요.',
      '멈춘 시간 앞에서는 검을 휘두르지 마세요. 대신 선율을 들려주세요. 그게 이 탑의 언어니까요.'
    ],
    repeat: [
      '톱니는 아직 돌아가요. 서두르지 않아도, 시간은 결국 다시 걸어요.',
      '태엽 톱니는 수호병에게서 떨어져요. 무겁게 휘두르니 가까이 서지 마세요.'
    ],
    hint: '태엽 톱니를 모아 멈춘 초침을 맞춰 봐 주세요.'
  }
};

const RegionStory = {
  npc(type) { return REGION_NPC_STORY[type] || null; },

  pages(type) {
    const npc = this.npc(type);
    if (!npc) return [];
    const seen = this.seen(type);
    return seen ? npc.repeat.slice() : npc.pages.slice();
  },

  /** 첫 대화에서 들려줄 대표 대사 (대화창 첫 줄) */
  firstLine(type) {
    const npc = this.npc(type);
    return npc ? npc.pages[0] : '';
  },

  seen(type) {
    const p = (typeof Game !== 'undefined') ? Game.player : null;
    if (!p || !p.region || !p.region.seen) return false;
    return !!p.region.seen[type];
  },

  /** 대화를 열 때 호출 — 처음 들은 이야기면 Novel 로 기록하고 true */
  noteTalk(type) {
    const p = (typeof Game !== 'undefined') ? Game.player : null;
    if (!p) return false;
    p.region = normalizeRegion(p.region);
    const first = !p.region.seen[type];
    p.region.seen[type] = true;
    p.region.talk[type] = Math.min(9999, (p.region.talk[type] || 0) + 1);
    if (typeof Game !== 'undefined' && Game.saveGame) Game.saveGame();
    return first;
  },

  questId(type) {
    const npc = this.npc(type);
    return npc ? npc.quest : null;
  }
};
