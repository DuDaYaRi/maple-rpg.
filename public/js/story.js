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
  tide: { name: '조류의 뱃노래', short: '뱃노래', color: '#9bd8df' },
  finale: { name: '남은 악보의 선율', short: '남은 악보', color: '#ff9e6a' }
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
      { name: '쓰러진 이를 깨우는 손', effect: '도전당 1회 HP 25% 부활', cond: '8장 · 그날 밤의 고백 (2단계)' }
    ]
  },
  {
    id: 'deokpal', name: '덕팔', role: '마을 상인', portrait: 'portrait-deokpal', color: '#ffcf8a', open: true,
    tiers: [
      { name: '첫 외상', effect: '상점 할인 5%', cond: '1장 · 매각 사진과 저녁 자리' },
      { name: '수리 재료를 나눈 사이', effect: '상점 할인 15%', cond: '4장 · 보면대 다리' },
      { name: '장부의 마지막 장', effect: '일반 몬스터 재료 +15% 추첨', cond: '8장 · 장부 (2단계)' }
    ]
  },
  {
    id: 'soha', name: '소하', role: '별지기', portrait: 'portrait-soha', color: '#cfe4ff', open: true,
    tiers: [
      { name: '첫 합주', effect: '치명타 확률 +5%p', cond: '4장 · 은동이의 한 박' },
      { name: '별병을 건넨 사이', effect: '치명타 피해 +30%p', cond: '5장 · 별병 (2단계)' },
      { name: '별지도', effect: '유효타 4회 뒤 확정 치명', cond: '9장 · 별지도 (2단계)' }
    ]
  },
  {
    id: 'eundongi', name: '은동이', role: '펫 · 마을의 첫 청중', portrait: null, color: '#ffe0b0', open: true,
    tiers: [
      { name: '새 이름표', effect: '처치 시 HP +8', cond: '1장 · 재 아래의 첫 화음' },
      { name: '문턱에서 기다리는 사이', effect: '최대 HP +120', cond: '9장 · 연습판 (2단계)' },
      { name: '마지막 쉼', effect: '도전당 1회 HP 40% 부활', cond: '9장 · 빈 소절 (2단계)' }
    ]
  },
  {
    id: 'noeul', name: '노을', role: '등대지기', portrait: 'portrait-noeul', color: '#9bd8df', open: false,
    tiers: [
      { name: '발밑의 돌', effect: '시야 +2m', cond: '6장 · 유도등 (2단계)' },
      { name: '귀항등 아래', effect: '받는 피해 8% 감소', cond: '6장 · 첫 출항 (2단계)' },
      { name: '불빛을 놓쳐도', effect: '안개 속 첫 피격 50% 감소', cond: '9장 · 귀항 (2단계)' }
    ]
  },
  {
    id: 'haram', name: '하람', role: '하늘 우편배달부', portrait: 'portrait-haram', color: '#ffe0a8', open: false,
    tiers: [
      { name: '능선을 넘는 발', effect: '이동 +8%', cond: '7장 · 폭풍 (2단계)' },
      { name: '지름길', effect: '경험치 +15%', cond: '9장 · 마지막 배달 (2단계)' },
      { name: '함께 적은 이름', effect: '마을을 나선 뒤 이동 +20', cond: '12장 · 새 주소 (2단계)' }
    ]
  },
  {
    id: 'dodam', name: '도담', role: '태엽장이', portrait: 'portrait-dodam', color: '#ffd06a', open: false,
    tiers: [
      { name: '작은 태엽', effect: '쿨타임 +5%p', cond: '7장 · 종 (2단계)' },
      { name: '손을 떼고 지켜보기', effect: '쿨타임 +10%p', cond: '9장 · 초침 (2단계)' },
      { name: '저절로 풀리는 박', effect: '보스 공명 시 쿨타임 3초 감소', cond: '11장 · 빈 박 (2단계)' }
    ]
  },
  {
    id: 'danbi', name: '단비', role: '묘목·수로지기', portrait: null, color: '#a8e0a0', open: false,
    tiers: [
      { name: '발 디딜 곳', effect: '최대 HP +5%', cond: '2장 · 대피 (2단계)' },
      { name: '물길을 나눈 사이', effect: '최대 HP +15%', cond: '2장 · 수문 (2단계)' },
      { name: '첫 묘목', effect: '최대 HP +30% · 12% 보호막', cond: '9장 · 첫 묘목 (2단계)' }
    ]
  },
  {
    id: 'isol', name: '이솔', role: '반송 담당', portrait: null, color: '#f0d8ff', open: false,
    tiers: [
      { name: '반송함의 뚜껑', effect: '최대 MP +20', cond: '7장 · 봉투 (2단계)' },
      { name: '젖은 편지를 말린 사이', effect: 'MP 회복 +0.3/초', cond: '7장 · 반송 (2단계)' },
      { name: '편지가 갈 곳', effect: '스킬 쿨타임 -15% (8초)', cond: '12장 · 첫 편지 (2단계)' }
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
    title: '안개 너머의 뱃노래',
    ribbon: '안개 너머의 뱃노래',
    where: '안개 단풍 해안 · 난파된 해적선',
    campfire: '바다에서 오래된 악보가 돌아왔습니다. 조가비와 표류물을 모아, 안개 속 선장에게 노래를 들려주어야 합니다.',
    campfireRepeat: '안개 너머에서 뱃노래가 들립니다. 조가비가 모이면 다시 바닷길을 함께 살펴봅시다. 은동이도 곁에서 귀를 기울입니다.',
    afterword: '모닥불 곁에 악보를 펴자, 마리와 덕팔이 조용히 자리를 잡았습니다. 은동이는 무릎 사이에 얼굴을 묻었습니다.',
    hint: '해안에 도착해 안개 조가비와 표류 악보를 모아 보세요.',
    goals: [
      { id: 'coastVisit', text: '안개 단풍 해안에 도착하기', need: 1, get: (s) => s.coastVisited ? 1 : 0 },
      { id: 'coastClues', text: '안개 조가비와 표류 악보 단서 3개 모으기', need: 3, get: (s) => s.coastClues || 0 },
      { id: 'boss3', text: '유령 선장 루카 진정시키기', need: 1, get: (s) => s.boss3 || 0 },
      { id: 'tidePlayed', text: '모닥불에서 조류의 뱃노래 연주하기', need: 1, get: (s) => s.tidePlayed || 0 }
    ],
    npc: {
      healer: '바다 쪽에서 오래된 노래가 들려요. 조가비와 악보를 찾으면 무슨 일인지 알 수 있을 거예요.',
      shop: '파도가 밀어 올린 물건은 제 주인을 기억한다네. 표류 악보도 그 선장을 찾고 있을지 몰라.'
    },
    piece: 'tide',
    clearTitle: '제5장 클리어',
    clearLine1: '모닥불 곁에서 뱃노래가 천천히 이어집니다.',
    clearLine2: '안개 너머의 기억도 마을의 노래가 되었습니다.'
  },
  {
    n: 6,
    title: '단풍나무 아래 남은 악보',
    ribbon: '남은 악보',
    where: '수호 단풍나무 아래',
    /* 6-1 · 72자 */
    campfire: '단풍나무 아래에서 찾은 악보가 모닥불 곁에 펼쳐져 있습니다. 마지막 소절이 비어 있어요. 할아버지의 기억을 모아 채워 봅시다.',
    hint: '수호 단풍나무 아래에서 오래된 악보를 찾아보세요.',
    goals: [
      { id: 'scoreFound', text: '수호 단풍나무 아래에서 악보 찾기', need: 1, get: (s) => s.scoreFound ? 1 : 0 },
      { id: 'memory', text: '할아버지의 기억 세 조각 모으기', need: 3, get: (s) => Object.keys(s.memorySrc || {}).length },
      { id: 'finalPlay', text: '모닥불에서 마지막 선율 완성하기', need: 1, get: (s) => s.finalPlay || 0 }
    ],
    npc: {
      healer: '단풍나무 아래에서 뭔가 찾으셨나요? 할아버지가 마지막까지 아끼던 자리예요.',
      shop: '수호 단풍나무 아래는 함부로 밟지 말게. 오래된 것이 잠들어 있으니 말이야.'
    },
    piece: 'finale',
    clearTitle: '제6장 클리어',
    clearLine1: '빈 소절이 채워지고, 마을의 노래가 완성되었습니다.',
    clearLine2: '칭호 「단풍나무 아래의 연주자」를 얻었습니다.'
  },
  {
    n: 7,
    title: '구름 너머의 시계탑',
    ribbon: '구름 너머의 시계탑',
    where: '구름 위의 단풍 길 · 잊혀진 시계탑 · 성소 제단',
    campfire: '마지막 소절을 채운 밤, 고원 너머에서 낮은 초침 소리가 들려옵니다. 구름 위의 단풍 길 끝에 잊혀진 시계탑이 서 있고, 그 위의 시간이 멈춰 있습니다.',
    campfireRepeat: '구름 너머의 초침 소리는 아직 멈춰 있습니다. 시계탑 꼭대기의 성소 제단에서 누군가 기다리고 있습니다. 은동이가 귀를 세우고 있습니다.',
    hint: '고원 오른쪽 구름 길로 올라가 시계탑을 지나 성소 제단에 닿으세요.',
    goals: [
      { id: 'cloudVisit', text: '구름 위의 단풍 길에 도착하기', need: 1, get: (s) => s.cloudVisited ? 1 : 0 },
      { id: 'clockVisit', text: '잊혀진 시계탑 꼭대기에 닿기', need: 1, get: (s) => s.clockVisited ? 1 : 0 },
      { id: 'boss4', text: '시간의 수호자 크로노스와 공명하기', need: 1, get: (s) => s.ch7Boss || 0 }
    ],
    npc: {
      healer: '고원 너머에서 초침 소리가 들려요. 마을의 시계는 오래전에 멈췄는데, 저 소리는 아직 살아 있네요.',
      shop: '구름 길은 발밑이 흔들린다네. 포션은 넉넉히, 그리고 돌아올 길도 잊지 말게.'
    },
    piece: null,
    clearTitle: '제7장 클리어',
    clearLine1: '멈춰 있던 초침이 다시 움직입니다.',
    clearLine2: '시간의 수호자 세트를 손에 넣을 길이 열렸습니다.'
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
    coastVisited: false, coastClues: 0, tidePlayed: 0, ch5IntroSeen: false, coastIntroSeen: false, ch5Complete: false, ch5AfterwordSeen: false,
    /* 2단계 — 컷신 · 표정 · 제6장 */
    ch1IntroSeen: false, ch6IntroSeen: false, ch6Started: false, ch6Complete: false,
    scoreFound: false, memorySrc: {}, finalPlay: 0, title: '',
    /* 3차 — 제7장 「구름 너머의 시계탑」 */
    ch7Started: false, ch7Complete: false, ch7IntroSeen: false, ch7HintSeen: false,
    cloudVisited: false, clockVisited: false, ch7Boss: 0
  };
}

function normalizeStory(raw) {
  const out = defaultStory();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const ch = Math.floor(Number(raw.ch));
  const maxCh = (raw.ch6Started || raw.ch6Complete) ? 6 : 5;
  if (ch >= 1 && ch <= maxCh) out.ch = ch;
  if (raw.greet && typeof raw.greet === 'object' && !Array.isArray(raw.greet)) {
    for (const k of Object.keys(raw.greet)) if (raw.greet[k]) out.greet[k] = true;
  }
  for (const k of ['hunt', 'deliver', 'fish', 'play', 'boss', 'boss3', 'chorus', 'rest', 'played', 'coastClues', 'tidePlayed', 'finalPlay']) {
    const n = Math.floor(Number(raw[k]));
    if (n > 0) out[k] = n;
  }
  if (raw.pieces && typeof raw.pieces === 'object' && !Array.isArray(raw.pieces)) {
    for (const k of Object.keys(MELODY_PIECES)) if (raw.pieces[k]) out.pieces[k] = true;
  }
  if (Array.isArray(raw.cleared)) {
    out.cleared = raw.cleared.map(n => Math.floor(Number(n)))
      .filter(n => n >= 1 && n <= 6)
      .filter((n, i, a) => a.indexOf(n) === i)
      .sort((a, b) => a - b);
  }
  const fireRead = Math.floor(Number(raw.fireRead));
  if (fireRead >= 1 && fireRead <= 5) out.fireRead = fireRead;
  if (raw.npcSeen && typeof raw.npcSeen === 'object' && !Array.isArray(raw.npcSeen)) {
    for (const k of ['healer', 'shop']) {
      const n = Math.floor(Number(raw.npcSeen[k]));
      if (n > 0) out.npcSeen[k] = n;
    }
  }
  out.highland = !!raw.highland;
  out.coastVisited = !!raw.coastVisited;
  out.ch5IntroSeen = !!raw.ch5IntroSeen;
  out.coastIntroSeen = !!raw.coastIntroSeen;
  out.ch5Complete = !!raw.ch5Complete || out.cleared.includes(5);
  out.ch5AfterwordSeen = !!raw.ch5AfterwordSeen;
  out.guitar = Number(raw.guitar) >= 3 ? 3 : Number(raw.guitar) >= 2 ? 2 : 1;
  out.bloom = Number(raw.bloom) >= 2 ? 2 : 1;
  /* 제6장 — 5장 이후 에필로그 심화 (없던 세이브는 기본값) */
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
  if (out.ch6Complete) out.title = out.title || '단풍나무 아래의 연주자';
  out.bloomSeen = !!raw.bloomSeen || out.bloom >= 2;
  /* v15 — 매각 D-day · 오두막 사건 · 인연(부록 B-2) 기본값 병합 */
  for (const k of ['hinge', 'salePhoto', 'scoreCover', 'firstChord', 'practice', 'sluice']) {
    const n = Math.floor(Number(raw[k]));
    out[k] = n > 0 ? 1 : 0;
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
  /* 제7장 — 6장 이후 구름 너머 시계탑 (없던 세이브는 기본값) */
  out.ch7Complete = !!raw.ch7Complete;
  out.ch7Started = !!raw.ch7Started || out.ch7Complete;
  out.ch7IntroSeen = !!raw.ch7IntroSeen || out.ch7Complete;
  out.ch7HintSeen = !!raw.ch7HintSeen || out.ch7Started;
  out.cloudVisited = !!raw.cloudVisited || out.ch7Complete;
  out.clockVisited = !!raw.clockVisited || out.ch7Complete;
  out.ch7Boss = out.ch7Complete ? 1 : (Math.floor(Number(raw.ch7Boss)) > 0 ? 1 : 0);
  out.ending = !!raw.ending || out.cleared.includes(4) || out.ch5Complete;
  const maxCleared = out.cleared.length ? out.cleared[out.cleared.length - 1] : 0;
  const limit = out.ch7Started ? 7 : out.ch6Started ? 6 : 5;
  out.ch = Math.min(limit, Math.max(out.ch, maxCleared + 1));
  /* v5 엔딩 세이브는 4장까지 완료한 뒤 5장을 시작하도록 연다. */
  if (out.ending && !out.ch5Complete) out.ch = 5;
  /* 5장까지 마친 세이브는 모닥불에서 제6장 컷신을 본 뒤에 6장이 열린다. */
  if (out.ch5Complete && !out.ch6Started) out.ch = 5;
  if (out.ch7Started) out.ch = 7;
  else if (out.ch6Started) out.ch = 6;
  /* 매각 D-day — 메인 장을 넘길 때만 하루씩 줄어든다 (생활 플레이로는 흐르지 않음) */
  out.deadline = (out.ch >= 1 && out.ch <= 4) ? Math.max(1, 8 - out.ch) : 0;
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
    if (kind === 'hp') return t('eundongi') >= 2 ? 120 : 0;
    if (kind === 'killHp') return t('eundongi') >= 1 ? 8 : 0;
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
      if (s.ch !== ev.ch) continue;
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

  /** 매수인 방문까지 남은 날 (0 = 이미 지났거나 5장 이후) */
  dday() {
    const s = this.state();
    return (s.ch >= 1 && s.ch <= 4) ? Math.max(1, 8 - s.ch) : 0;
  },

  bossCalm(bossType) { return BOSS_CALM[bossType] || BOSS_CALM.boss; },

  goals(chapter, s) {
    const st = s || this.state();
    return (chapter || this.chapter()).goals.map(g => {
      let prog = 0;
      try { prog = Number(g.get(st)) || 0; } catch (e) { prog = 0; }
      const ch = chapter || this.chapter();
      const done = (st.ending && ch.n < 5) || (ch.n === 5 && st.ch5Complete) ||
        (ch.n === 6 && st.ch6Complete) || (ch.n === 7 && st.ch7Complete) || prog >= g.need;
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
    if (bossType === 'boss3' && s.ch === 5 && !s.ch5Complete) {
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
    /* 제7장 — 고원에서 구름 길로 가는 안내 (6장 완료 후 1회) */
    if (mapId === 'highland' && s.ch6Complete && !s.ch7Started && !s.ch7HintSeen) {
      s.ch7HintSeen = true;
      const banner = {
        t: 5.2, max: 5.2, style: 'start', title: '구름 너머의 초침 소리',
        lines: ['고원 오른쪽 끝에 구름 위로 이어지는 길이 열렸습니다. 길 끝의 잊혀진 시계탑에서 낮은 종소리가 들려옵니다.']
      };
      if (typeof Game !== 'undefined') {
        if (Game.storyBanner) Game.storyBannerNext = banner; else Game.storyBanner = banner;
        Game.saveGame();
      }
      return true;
    }
    /* 제7장 — 구름 길·시계탑 도착. 6장을 마친 세이브는 여기서 7장 컷신을 연다 */
    if ((mapId === 'cloud_road' || mapId === 'clocktower') && s.ch6Complete && !s.ch7Started) {
      if (typeof Cutscene !== 'undefined') Cutscene.queueScene('ch7');
      else this.startCh7();
      return true;
    }
    if (s.ch === 7 && !s.ch7Complete) {
      if (mapId === 'cloud_road' && !s.cloudVisited) {
        s.cloudVisited = true;
        const banner = {
          t: 5.0, max: 5.0, style: 'start', title: '구름 위의 단풍 길',
          lines: ['구름이 발밑에서 천천히 흐릅니다. 길 끝에서 멈춘 초침 소리가 들려옵니다.']
        };
        if (typeof Game !== 'undefined') {
          if (Game.storyBanner) Game.storyBannerNext = banner; else Game.storyBanner = banner;
        }
        this.check();
        return true;
      }
      if (mapId === 'clocktower' && !s.clockVisited) {
        s.clockVisited = true;
        const banner = {
          t: 5.0, max: 5.0, style: 'start', title: '잊혀진 시계탑',
          lines: ['쉬지 않는 톱니 소리 위로, 꼭대기에서 아주 낮은 종이 울립니다. 성소 제단이 가깝습니다.']
        };
        if (typeof Game !== 'undefined') {
          if (Game.storyBanner) Game.storyBannerNext = banner; else Game.storyBanner = banner;
        }
        this.check();
        return true;
      }
    }
    if (s.ch === 5 && mapId === 'coast' && !s.ch5Complete) {
      s.coastVisited = true;
      if (!s.coastIntroSeen) {
        s.coastIntroSeen = true;
        const banner = {
          t: 5.2, max: 5.2, style: 'start', title: '안개 단풍 해안',
          lines: ['안개가 바다와 마을 사이에 낮게 내려앉았습니다. 조가비 곁에서 오래된 악보 한 장이 파도에 흔들립니다.']
        };
        if (typeof Game !== 'undefined') {
          if (Game.storyBanner) Game.storyBannerNext = banner;
          else Game.storyBanner = banner;
        }
      }
      this.check();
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
    if (s.ch !== 5 || s.ch5Complete || (kind !== 'fog_shell' && kind !== 'drift_score')) return false;
    s.coastClues = (s.coastClues || 0) + 1;
    this.check();
    return true;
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
    if (s.ch7Complete) return false;
    if (s.ch6Complete && !s.ch7Started) return false;
    if (s.ending && s.ch < 5) return false;
    const ch = this.chapter();
    if (!ch) return false;
    const gs = this.goals(ch, s);
    if (gs.length && gs.every(g => g.done)) {
      if (ch.n === 6) { this.complete6(); return true; }
      this.complete(ch);
      return true;
    }
    return false;
  },

  complete(ch) {
    const s = this.state();
    if (s.cleared.includes(ch.n) || (ch.n === 5 && s.ch5Complete)) return false;
    s.cleared.push(ch.n);
    if (ch.piece && MELODY_PIECES[ch.piece]) s.pieces[ch.piece] = true;
    if (ch.n === 2) s.guitar = 2;
    if (ch.n === 3) { s.bloom = 2; s.bloomSeen = false; }
    if (ch.n === 4) { s.ending = true; s.ch = 5; s.ch5IntroSeen = true; }
    else if (ch.n === 5) { s.ending = true; s.ch5Complete = true; s.ch5AfterwordSeen = false; s.ch6IntroSeen = true; s.ch = 5; }
    else if (ch.n === 6) { /* 제6장은 complete6()이 전담 */ }
    else if (ch.n === 7) { s.ch7Complete = true; s.ch = 7; s.ch7Boss = 1; s.cloudVisited = true; s.clockVisited = true; }
    else s.ch = ch.n + 1;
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
      /* 2단계 — 다음 장 안내는 단순 리본 대신 전용 컷신 대사창으로 이어 간다.
         클리어 배너가 끝난 뒤 자동으로 큐에서 재생된다. */
      if (ch.n === 7) {
        if (typeof Cutscene !== 'undefined') Cutscene.queueScene('ch7end');
      } else {
        const nextId = ch.n < 6 ? 'ch' + (ch.n + 1) : null;
        if (nextId && typeof Cutscene !== 'undefined') Cutscene.queueScene(nextId);
      }
      Sound.play('story');
      Game.saveGame();
    }
    return true;
  },

  /* ---------------- 2단계: 제6장 · 에필로그 심화 ---------------- */
  /** 5장 완료 뒤 모닥불에서 제6장 컷신을 본 다음 호출 */
  startCh6() {
    const s = this.state();
    if (s.ch6Complete) { s.ch = 6; return false; }
    if (!s.ch5Complete) return false;
    s.ch6Started = true;
    s.ch6IntroSeen = true;
    s.ch = 6;
    this.save();
    return true;
  },

  /** 모닥불 상호작용 때 재생할 컷신이 있는가 (1장 도입 · 5장 이후 6장 도입) */
  beginCampfireCutscene() {
    const s = this.state();
    if (s.ch === 1 && !s.ch1IntroSeen) {
      s.ch1IntroSeen = true;
      this.save();
      return 'ch1';
    }
    if (s.ch5Complete && !s.ch6Started && !s.ch6IntroSeen) {
      s.ch6IntroSeen = true;
      this.save();
      return 'ch6';
    }
    /* 제6장을 마친 뒤 모닥불 — 구름 너머 시계탑 이야기를 연다 */
    if (s.ch6Complete && !s.ch7Started && !s.ch7IntroSeen) {
      s.ch7IntroSeen = true;
      this.save();
      return 'ch7';
    }
    return null;
  },

  /* ---------------- 3차: 제7장 — 구름 너머의 시계탑 ---------------- */
  /** 6장 이후 모닥불/구름 길에서 호출 — 제7장을 열고 목표를 시작한다 */
  startCh7() {
    const s = this.state();
    if (s.ch7Started) { s.ch = 7; return false; }
    if (!s.ch6Complete) return false;
    s.ch7Started = true;
    s.ch7IntroSeen = true;
    s.ch = 7;
    const banner = {
      t: 5.4, max: 5.4, style: 'start', title: '제7장 · 구름 너머의 시계탑',
      lines: ['고원 너머 구름 길 끝에 잊혀진 시계탑이 서 있습니다. 그 위에서 멈춘 시간이 낮게 울리고 있어요.']
    };
    if (typeof Game !== 'undefined') {
      if (Game.storyBanner) Game.storyBannerNext = banner; else Game.storyBanner = banner;
      Game.saveGame();
    }
    this.save();
    return true;
  },

  canFindScore() {
    const s = this.state();
    return s.ch === 6 && !s.ch6Complete && !s.scoreFound;
  },

  /** 수호 단풍나무 아래 상호작용 — 악보 발견 컷신 */
  findScore() {
    const s = this.state();
    if (!this.canFindScore()) return false;
    if (typeof Cutscene !== 'undefined') {
      Cutscene.play('discover', { after: () => this.onScoreFoundCh6() });
    } else {
      this.onScoreFoundCh6();
    }
    this.save();
    return true;
  },

  onScoreFoundCh6() {
    const s = this.state();
    if (s.scoreFound || s.ch !== 6) return false;
    s.scoreFound = true;
    if (typeof Game !== 'undefined' && Game.player) {
      const gd = MAPS.town.guardian || { x: Game.player.x, y: Game.player.y };
      Game.addSparkle(gd.x, gd.y - 60, '#ffb45a', 26);
      Game.addEffect({ type: 'pillar', x: gd.x, y: gd.y, life: 1.2, maxLife: 1.2, color: '#ffd06a' });
      Game.addFloat(gd.x, gd.y - 120, '오래된 악보', '#ffe9a6', 16);
    }
    if (typeof UI !== 'undefined') UI.toast('단풍나무 아래에서 오래된 악보를 찾았습니다', '#ffe9a6');
    this.check();
    this.save();
    return true;
  },

  /** 제6장 — 마리 · 덕팔 · 모닥불에서 할아버지의 기억을 하나씩 회수 */
  ch6Memory(source) {
    const s = this.state();
    if (s.ch !== 6 || s.ch6Complete || !s.scoreFound) return '';
    const line = CH6_MEMORIES[source];
    if (!line) return '';
    s.memorySrc = s.memorySrc || {};
    if (s.memorySrc[source]) return '';
    s.memorySrc[source] = true;
    const n = Object.keys(s.memorySrc).length;
    if (typeof UI !== 'undefined') UI.toast(`할아버지의 기억 ${n}/3`, '#ffe9a6');
    if (typeof Game !== 'undefined' && Game.player) {
      Game.addSparkle(Game.player.x, Game.player.y - 46, '#ffe9a6', 14);
    }
    this.check();
    this.save();
    return line;
  },

  memoryCount() {
    const s = this.state();
    return Math.min(3, Object.keys(s.memorySrc || {}).length);
  },

  canFinale6() {
    const s = this.state();
    return s.ch === 6 && !s.ch6Complete && !!s.scoreFound && this.memoryCount() >= 3;
  },

  /** 모닥불에서 마지막 선율을 완성 — 엔딩 컷신 뒤 complete6() */
  finale6() {
    const s = this.state();
    if (!this.canFinale6()) return false;
    if (typeof Cutscene !== 'undefined') Cutscene.play('finale', { after: () => this.complete6() });
    else this.complete6();
    return true;
  },

  complete6() {
    const s = this.state();
    if (s.ch6Complete) return false;
    s.ch6Started = true;
    s.ch6Complete = true;
    s.ch = 6;
    s.scoreFound = true;
    s.finalPlay = 1;
    s.memorySrc = s.memorySrc || {};
    s.pieces.finale = true;
    s.guitar = 3;
    s.title = s.title || '단풍나무 아래의 연주자';
    if (!s.cleared.includes(6)) s.cleared.push(6);
    if (typeof Game !== 'undefined' && Game.player) {
      Game.chapterFlash = 1.4;
      Game.shake(4);
      Game.addSparkle(Game.player.x, Game.player.y - 60, '#ffe06a', 34);
      Game.addFloat(Game.player.x, Game.player.y - 110, '칭호 · 단풍나무 아래의 연주자', '#ffe06a', 18);
      for (let i = 0; i < 18; i++) {
        Game.addEffect({
          type: 'confetti', x: Game.player.x + rand(-160, 160), y: rand(40, 160),
          life: rand(2.0, 3.2), maxLife: 3.2,
          vx: rand(-18, 18), vy: rand(28, 64), spin: rand(0.4, 1.2),
          color: pick(['#ffb45a', '#ffe06a', '#ff8a6a', '#c8a8ff'])
        });
      }
      Sound.play('ending');
      Game.saveGame();
    }
    if (typeof UI !== 'undefined') UI.toast('칭호 획득 · 단풍나무 아래의 연주자', '#ffe06a');
    return true;
  },

  /* ---------------- 모닥불 · NPC 대사 ---------------- */
  /** 모닥불 창을 열 때마다 호출 — 첫 방문/반복 문구를 가른다 */
  markCampfireRead() {
    const s = this.state();
    s.fireRead = this.chapter().n;
    if (s.ch5Complete) s.ch5AfterwordSeen = true;
    return s.fireRead;
  },

  /** 모닥불 내레이션 — 장 진행 · 엔딩 후 시간대/고원 분기 4종 */
  campfireLine(opts) {
    const o = opts || {};
    const s = this.state();
    if (s.ch === 7 && s.ch7Complete) {
      return '멈춰 있던 시계가 다시 걷기 시작했습니다. 은동이가 초침 소리에 고개를 갸웃하고, 모닥불은 천천히 타오릅니다.';
    }
    if (s.ch === 7) return this.chapter().campfire;
    if (s.ch6Complete && !s.ch7Started) {
      return '악보의 마지막 소절이 채워졌습니다. 그런데 고원 너머, 구름 길 끝에서 아주 낮은 초침 소리가 들려옵니다. 아직 채우지 못한 이야기가 남아 있는 듯합니다.';
    }
    if (s.ch === 6 && s.ch6Complete) {
      return '악보의 마지막 소절이 채워졌습니다. 은동이가 불 곁에 누워 꼬리를 흔들고, 마을은 오늘도 조용히 노래합니다.';
    }
    if (s.ch === 6) {
      return this.chapter().campfire;
    }
    if (s.ch === 5 && !s.ch5Complete) {
      const ch = this.chapter();
      if (ch.campfireRepeat && s.fireRead === ch.n) return ch.campfireRepeat;
      return ch.campfire;
    }
    if (s.ch === 5 && s.ch5Complete && !s.ch5AfterwordSeen) return this.chapter().afterword || '';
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
    if (s.ch === 6 || s.ch === 7) return (ch.npc && ch.npc[npcId]) || '';
    if (s.ch === 5 && !s.ch5Complete) return (ch.npc && ch.npc[npcId]) || '';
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
    if (s.ch === 5 && !s.ch5Complete && !s.pieces.tide) {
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
    if (s.ch === 5 && !s.ch5Complete) this.bump('tidePlayed', 1);
    else if (s.ch === 1) this.flag('firstChord');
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
      ch6Complete: !!s.ch6Complete,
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
