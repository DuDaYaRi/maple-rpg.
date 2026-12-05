'use strict';

/* ============================================================
   단풍 RPG — 2단계: 전용 컷신 · 타자기 대사창 시스템
     · 일러스트 배경 + 표정 초상화 + 화자 이름 + 타자기 효과
     · Space/클릭 다음 대사 · 건너뛰기 버튼 · ESC
     · '이야기 다시보기'에서 프롤로그~제6장 다시 감상
   ============================================================ */

const CUTSCENE_SCENES = {
  /* ---------------- 프롤로그 · 일주일 ---------------- */
  prologue: {
    id: 'prologue',
    chapter: 0,
    kicker: 'PROLOGUE',
    title: '일주일',
    bg: 'cutscene-cabin',
    tint: 'rgba(10,16,30,0.55)',
    lines: [
      { who: '나레이션', text: '버스가 멀어지고, 기타 가방에 묶인 빈 상자가 달각거립니다. 삼 년 만에 돌아온 오두막은 문짝부터 처져 있습니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '집은 일주일이면 비워요… 차는 마당까지 들어와요.' },
      { who: '나레이션', text: '매수인과 통화를 끊고 일주일 뒤 날짜에 방문 표시를 남깁니다. 상자를 문 앞에 내려놓자 은동이가 빈 칸 하나를 차지합니다.' },
      { who: '나레이션', text: '처진 문짝이 문턱을 긁고, 사진을 찍자 문을 받치던 유준의 손이 함께 찍힙니다. 유준은 그 사진을 지웁니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '경첩만 갈면 됩니다… 사진은 그때 다시 찍을게요.' },
      { who: '나레이션', text: '식탁 위에 접힌 편지가 놓여 있습니다. 옆에는 성냥 한 개비도 들지 않는 빈 성냥갑이 있습니다.' },
      { who: '할아버지의 편지', text: '"불은 내가 끄고 갔으니, 네가 다시 피워라."' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '쓰레기 봉투요… 아뇨, 이건 제가 가져갈게요.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '문밖 정리 봉투 가져왔어요. …그 편지는 버리지 마세요.' },
      { who: '나레이션', text: '편지는 접힌 자국 그대로 코트 안주머니에 들어갑니다. 매수인이 오기까지, 일주일.' }
    ]
  },

  /* ---------------- 1장 도입 (모닥불) ---------------- */
  ch1: {
    id: 'ch1',
    chapter: 1,
    kicker: 'CHAPTER 1',
    title: '팔 집',
    bg: 'bg-town',
    tint: 'rgba(30,46,70,0.42)',
    lines: [
      { who: '나레이션', text: '단풍마을의 모닥불은 삼 년째 꺼져 있습니다. 재는 차갑고, 광장은 숨을 죽인 채입니다.' },
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'base', side: 'left', text: '코부터 까매졌잖여. 거기 그만 긁고 이리 와.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '방금 그 줄이요… 한 번만 더 쳐 볼게요.' },
      { who: '나레이션', text: '은동이 코를 닦으려 낮춘 손이 현을 스칩니다. 재 아래가 붉어지는데, 장작은 그대로 어둡습니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '장작은 안 붙는데… 재만 빛이 나요.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '그 소리에만 반응하는 거예요. 이 집은 오래 그랬어요.' },
      { who: '나레이션', text: 'E로 기타를 울려 첫 화음을 재에 닿게 하세요. 오두막의 마지막 소절은 아직 비어 있습니다.' }
    ]
  },

  /* ---------------- 2장 ---------------- */
  ch2: {
    id: 'ch2',
    chapter: 2,
    kicker: 'CHAPTER 2',
    title: '아래 밭부터',
    bg: 'bg-town',
    tint: 'rgba(70,140,180,0.28)',
    lines: [
      { who: '나레이션', text: '낚싯대 끈이 오래 접혀 있습니다. 마리가 그 끈을 유준의 왼손에 걸어 줍니다.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'base', side: 'left', text: '왼손 내밀어 봐요. 거기에 끈 걸면 딱 맞아요.' },
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'base', side: 'left', text: '찌는 달아나는 거 아녀. 내려갈 때까지 기다려.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '…기다리는 건 자신 없는데요.' },
      { who: '나레이션', text: '두 번째에 찌가 잠기고, 줄을 타고 물빛이 올라옵니다. 그런데 언덕 아래에서 둑 무너지는 소리가 납니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '사람부터요. 짐은 나중에 옮길게요.' },
      { who: '나레이션', text: '언덕 아래 수문이 잠겨 있습니다. 물빛의 낮은 박을 들려주면, 하나씩 열릴지도 모릅니다.' }
    ]
  },

  /* ---------------- 3장 ---------------- */
  ch3: {
    id: 'ch3',
    chapter: 3,
    kicker: 'CHAPTER 3',
    title: '눈을 감는 박자',
    bg: 'bg-hill',
    tint: 'rgba(44,26,70,0.45)',
    lines: [
      { who: '나레이션', text: '물빛 음표가 줄을 타고 올라왔습니다. 그러나 언덕 너머 숲은 아직 잠들지 못하고 있습니다.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '나무가 아파하고 있어요. 숲이 잠을 못 자면요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '자장가가 필요하다는 거군요.' },
      { who: '나레이션', text: '숲의 안개가 낮게 깔립니다. 작은 슬라임들이 한꺼번에 숨고, 은동이가 유준의 발뒤꿈치에 붙습니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '눈이 안 감겨 있어요. 계속.' }
    ]
  },

  /* ---------------- 4장 ---------------- */
  ch4: {
    id: 'ch4',
    chapter: 4,
    kicker: 'CHAPTER 4',
    title: '한 박 먼저',
    bg: 'bg-town',
    tint: 'rgba(255,170,80,0.10)',
    lines: [
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'laugh', side: 'left', text: '온천물로 데우면 국이 더 고소해. 한 번 먹어 봐.' },
      { who: '나레이션', text: '국자를 테두리에 두 번 치자 소하가 고원에서 내려와 한 그릇을 받습니다. 은동이 몫은 따로 덜어 둡니다.' },
      { who: '소하', portrait: 'portrait-soha', expr: 'base', side: 'left', text: '여기 한 자리 비었어요. 이쪽으로 조금만 와요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '이 나사 좀 잡아 주세요… 제가 밑을 받칠게요.' },
      { who: '나레이션', text: '악보에 운지 숫자 4를 쓰고, 세로획을 한 번 더 긋습니다. 흔들리는 의자 다리 밑에는 남은 경첩 조각을 받칩니다.' },
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'base', side: 'left', text: '내가 빠르면 한 박 쉬어. 나도 시방 세고 있응께.' },
      { who: '소하', portrait: 'portrait-soha', expr: 'base', side: 'left', text: '들었어요? 은동이 방금 그 음에 딱 들어왔어요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '방금 줄 막았는데요… 이 소리, 저만 들었어요?' }
    ]
  },

  /* ---------------- 5장 도입 (모닥불) ---------------- */
  ch5: {
    id: 'ch5', chapter: 5, kicker: 'CHAPTER 5', title: '잠든 별의 무게',
    bg: 'bg-highland', tint: 'rgba(40,44,90,0.40)',
    lines: [
      { who: '나레이션', text: '합주가 끝난 밤, 고원의 별가루가 마을까지 내려왔습니다. 소하가 별병 세 개를 나란히 세웁니다.' },
      { who: '소하', portrait: 'portrait-soha', expr: 'base', side: 'left', text: '별은 세는 게 아니라, 들어 보는 거예요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '들으면… 뭐가 달라져요?' },
      { who: '소하', portrait: 'portrait-soha', expr: 'base', side: 'left', text: '지금은 하나가 비어 있어요. 소리가 안 나요.' },
      { who: '나레이션', text: '네 번째 병은 조용합니다. 소하가 그 자리에 손을 얹자, 별빛이 손등을 타고 흐릅니다.' },
      { who: '소하', portrait: 'portrait-soha', expr: 'base', side: 'left', text: '아르카는 잊는 것의 편함을 지켜요. 별빛을 모아 가면, 물어볼 수 있을 거예요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '제5장 · 잠든 별의 무게. 이번엔 제가 먼저 물어볼게요.' }
    ]
  },

  /* ---------------- 6장 도입 (모닥불) ---------------- */
  ch6: {
    id: 'ch6', chapter: 6, kicker: 'CHAPTER 6', title: '배가 돌아오는 쪽',
    bg: 'bg-coast', tint: 'rgba(40,70,90,0.40)',
    lines: [
      { who: '나레이션', text: '별병을 품고 돌아온 밤, 바다에서 낮은 뱃노래가 들려옵니다. 안개 너머로 배 한 척이 길을 잃었습니다.' },
      { who: '노을', portrait: 'portrait-noeul', expr: 'base', side: 'left', text: '오늘은 배를 들이지 마세요. 저 고래가 길을 잘못 알아요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '고래가… 길을 알려준다고요?' },
      { who: '노을', portrait: 'portrait-noeul', expr: 'base', side: 'left', text: '집으로 데려간다고, 믿고 있어요.' },
      { who: '나레이션', text: '안개 너머로 거대한 등이 지나갑니다. 그 뒤를 따라오는 어선의 등불이 하나, 둘.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '물때포구로 가 볼게요. 배가 돌아올 길을 먼저 만들고요.' },
      { who: '나레이션', text: '제6장 · 배가 돌아오는 쪽 — 해안에서 포구로, 그리고 난파선으로 가는 길이 열립니다.' }
    ]
  },

  /* ---------------- 7장 도입 (모닥불) ---------------- */
  ch7: {
    id: 'ch7', chapter: 7, kicker: 'CHAPTER 7', title: '돌아온 종이',
    bg: 'bg-cloud_road', tint: 'rgba(255,190,120,0.10)',
    lines: [
      { who: '나레이션', text: '젖은 악보를 말린 밤, 구름 길 위에서 우편함이 열렸습니다. 봉투가 전부 바람에 날리고 있습니다.' },
      { who: '하람', portrait: 'portrait-haram', expr: 'base', side: 'left', text: '우편함이 열렸어요! 봉투가 전부 날아가요!' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '아래쪽에서 받을게요. 뛰어 내려가요!' },
      { who: '나레이션', text: '두 사람이 바람 아래쪽으로 내려갑니다. 봉투가 잎처럼 흩날리고, 은동이가 하나를 물고 옵니다.' },
      { who: '이솔', portrait: 'portrait-isol', expr: 'base', side: 'left', text: '반송함이 터졌어요. 전부 발신인에게 돌려보내려고요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '돌려보내기 전에, 한 통씩 읽어 봐요.' },
      { who: '나레이션', text: '제7장 · 돌아온 종이 — 구름 정거장에서 봉투를 받고, 시계탑의 여섯 번째 박을 들으러 갑니다.' }
    ]
  },

  /* ---------------- 8장 도입 (제7장 직후 · 종루) ---------------- */
  ch8: {
    id: 'ch8', chapter: 8, kicker: 'CHAPTER 8', title: '내가 치지 않은 음',
    bg: 'cutscene-score', tint: 'rgba(255,180,100,0.08)',
    lines: [
      { who: '나레이션', text: '종이 여섯 번 울리고, 일곱 번째 자리에서 추가 허공에 떨다가 멈춥니다. 아래 광장의 재도 같은 박에 붉어집니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '표지랑… 이 장이, 붙어요.' },
      { who: '이솔', portrait: 'portrait-isol', expr: 'base', side: 'left', text: '섬유 결이 같아요. 원래 한 장이었어요.' },
      { who: '나레이션', text: '두 장의 종이가 손 안에서 맞물립니다. 가려져 있던 헌정란이 드러납니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '「외할아버지께 — 유준」… 제가 쓴 거예요?' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '그 곡, 할아버지가 받으신 곡이에요.' },
      { who: '나레이션', text: '유준이 운지 숫자 4를 손끝으로 짚습니다. 자기 습관대로 세로획이 두 번 그어져 있습니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '…오늘, 매수인이 온다고 했죠. 종루에서 내려갈게요.' }
    ]
  },

  /* ---------------- 8장 반전 · 빈 박 (3단계 공개 + 90초 플래시백) ---------------- */
  ch8reveal: {
    id: 'ch8reveal', chapter: 8, kicker: 'CHAPTER 8 · 진실', title: '빈 박',
    bg: 'cutscene-score', tint: 'rgba(255,160,90,0.10)',
    lines: [
      { who: '나레이션', text: '종루. 두 장의 악보가 마지막으로 맞물리고, 오래된 잉크가 조금 번져 있습니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '외할아버지께… 유준. 제 이름이에요.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '그 곡, 할아버지가 받으신 곡이에요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '받으신… 곡이요?' },
      { who: '나레이션', text: '종루 아래. 초침이 눈금 앞에서 멈춰 있습니다. 광장의 재도 같은 박에 붉어집니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '첫날이요? 무슨 첫날이요.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '첫불이요. 집안 사람이 피워야 하는데…' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '아무도 시작을 못 했어요. 첫날이 안 와서요.' },
      { who: '나레이션', text: '제단 앞. 소하가 별병을 내밀고, 유준이 스스로 마개를 엽니다.' },
      { who: '소하', portrait: 'portrait-soha', expr: 'base', side: 'left', text: '지금 열면, 전부 돌아와요. 각오는 하셨어요?' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '…네. 이번엔, 도망 안 갈게요.' },
      { who: '나레이션', text: '별병 안의 빛이 잠깐 잠들었다가, 삼 년 전의 오후로 되감깁니다.' },
      { who: '나레이션', text: '마지막 가을. 할아버지가 흔들리는 의자 다리에 나뭇조각을 받치고 앉습니다. 은동이가 의자 밑에 눕습니다.' },
      { who: '나레이션', text: '유준이 초안을 끝까지 칩니다. 아직 정하지 못한 끝음 자리에서, 한 박 쉽니다.' },
      { who: '나레이션', text: '할아버지는 그 박까지 듣고 물잔을 미룹니다. 그리고 악보의 빈 자리를 손가락으로 폅니다.' },
      { who: '할아버지(기억)', text: '마지막 소절은 네가 끝내라. 나는 듣기만 할게.' },
      { who: '나레이션', text: '같은 저녁, 같은 의자에 겉옷만 남아 있습니다. 마을의 불이 하나씩 꺼집니다.' },
      { who: '나레이션', text: '유준은 오두막 연습판에서 완성한 음과 박을 짚어 봅니다. 그 소절을 끝까지 듣는 건 은동이뿐입니다.' },
      { who: '나레이션', text: '단풍나무 앞. 유준이 끝음 직전 현을 손바닥으로 누릅니다. 빈 의자 옆 첫불용 장작은 묶인 채입니다.' },
      { who: '나레이션', text: '절벽에서 악보가 손을 떠나고, 별병 안의 빛이 잠듭니다. 종에는 마지막 타격음이 없습니다.' },
      { who: '나레이션', text: '기억이 돌아옵니다. 오늘, 매수인의 차가 오두막 마당으로 들어옵니다.' }
    ]
  },

  /* ---------------- 8장 · 매수인을 돌려보내다 ---------------- */
  ch8refuse: {
    id: 'ch8refuse', chapter: 8, kicker: 'CHAPTER 8 · 오두막', title: '차 먼저 보내세요',
    bg: 'cutscene-cabin', tint: 'rgba(255,190,120,0.10)',
    lines: [
      { who: '매수인', text: '사진이랑 다르게, 문이 고쳐져 있네요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '됐습니다… 차 먼저 보내세요. 집은 안 팔게요.' },
      { who: '나레이션', text: '유준이 현관에 내놓았던 상자를 하나씩 안으로 당깁니다. 매수인이 고개를 갸웃하고 차를 돌립니다.' },
      { who: '나레이션', text: '은동이가 상자 위에 올라가 앉습니다. 마당 끝에서 덕팔이 장부를 안고 서 있습니다.' },
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'serious', side: 'left', text: '우리는 그날 밤을 다 봤어. 문 앞에서.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '…왜, 말하지 않았어요?' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '먼저 말하면, 또 도망갈까 봐요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '삼 년을, 여기서 기다린 거예요?' },
      { who: '마리', portrait: 'portrait-mari', expr: 'happy', side: 'left', text: '네. 그런데 우리, 그게 나쁘지 않았어요.' },
      { who: '나레이션', text: '덕팔이 장부를 폅니다. 마지막 장에 유준의 이름이 적혀 있고, 옆 칸은 비어 있습니다 — 「첫불」이라고 쓰일 자리.' }
    ]
  },

  /* ---------------- 8장 클리어 (다음 장 예고) ---------------- */
  ch8end: {
    id: 'ch8end', chapter: 8, kicker: 'CHAPTER 8 · 클리어', title: '빈 소절 하나',
    bg: 'cutscene-ensemble', tint: 'rgba(255,214,150,0.10)',
    lines: [
      { who: '나레이션', text: '집은 팔리지 않았습니다. 마당의 상자는 다시 안으로 들어왔고, 재는 아직 붉습니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '곡은… 아직 안 끝났어요. 마지막 소절이 비어 있어요.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'base', side: 'left', text: '그 소절을 아는 건, 이제 한 명뿐이에요.' },
      { who: '나레이션', text: '은동이가 고개를 들고, 연습판 쪽을 봅니다. 꼬리가 아주 천천히 흔들립니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '…네가 기억하고 있었구나. 같이 들어 볼까, 은동아.' },
      { who: '나레이션', text: '제8장 · 내가 치지 않은 음 — 다음 장 「빈 소절」에서 이어집니다.' }
    ]
  }
};

/* 다시보기 목록 순서 */
const CUTSCENE_ORDER = ['prologue', 'ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8', 'ch8reveal', 'ch8refuse', 'ch8end'];

/* 다시보기 카드 문구 */
const CUTSCENE_LABELS = {
  prologue: { name: '프롤로그', sub: '일주일' },
  ch1: { name: '제1장', sub: '팔 집' },
  ch2: { name: '제2장', sub: '아래 밭부터' },
  ch3: { name: '제3장', sub: '눈을 감는 박자' },
  ch4: { name: '제4장', sub: '한 박 먼저' },
  ch5: { name: '제5장', sub: '잠든 별의 무게' },
  ch6: { name: '제6장', sub: '배가 돌아오는 쪽' },
  ch7: { name: '제7장', sub: '돌아온 종이' },
  ch8: { name: '제8장', sub: '내가 치지 않은 음' },
  ch8reveal: { name: '제8장 · 진실', sub: '빈 박·삼 년 전' },
  ch8refuse: { name: '제8장 · 오두막', sub: '차 먼저 보내세요' },
  ch8end: { name: '제8장 · 클리어', sub: '빈 소절 하나' }
};

const CUTSCENE_SPEAKER = {
  '나레이션': '#cfe4ff',
  '유준': '#ffe2a8',
  '마리': '#b8f0b0',
  '덕팔': '#ffc98a',
  '은동이': '#ffd9a0',
  '크로노스': '#ffe6a0',
  '소하': '#cfe4ff',
  '노을': '#9bd8df',
  '하람': '#ffe0a8',
  '도담': '#ffd06a',
  '단비': '#a8e0a0',
  '현복': '#c8d8e8',
  '순덕': '#8fcbb8',
  '이솔': '#f0d8ff',
  '할아버지(기억)': '#ffd6a0',
  '매수인': '#d8c8b0'
};

const Cutscene = {
  active: null,
  queue: [],
  autoStart: false,
  skipRect: null,
  lastTick: 0,
  fontFamily: '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif',

  scene(id) { return CUTSCENE_SCENES[id] || null; },
  isActive() { return !!this.active; },

  /* ---------------- 큐 ---------------- */
  queueScene(id) {
    if (!CUTSCENE_SCENES[id]) return false;
    if (this.active && this.active.id === id) return false;
    if (this.queue.indexOf(id) >= 0) return false;
    this.queue.push(id);
    return true;
  },
  clearQueue() { this.queue.length = 0; },
  takeQueued(game) {
    if (!this.queue.length) return null;
    if (!this.canAutoStart(game)) return null;
    return this.queue.shift();
  },
  canAutoStart(game) {
    if (!this.autoStart || !game) return false;
    if (game.transition || game.cutin) return false;
    if (game.storyBanner || game.storyBannerNext) return false;
    if (game.player && game.player.dead) return false;
    if (typeof UI !== 'undefined' && UI.panel) return false;
    if (game.fish && game.fish.state !== 'idle') return false;
    return true;
  },
  /** 큐에 있는 컷신을 실제로 재생 — Game.update가 매 프레임 호출 */
  pump(game) {
    if (this.active) return false;
    const id = this.takeQueued(game);
    if (!id) return false;
    return this.play(id);
  },

  /* ---------------- 재생 상태 ---------------- */
  play(id, opts) {
    const scene = CUTSCENE_SCENES[id];
    if (!scene || !scene.lines || !scene.lines.length) return false;
    this.queue = this.queue.filter(q => q !== id);
    this.active = {
      id, scene, idx: 0, charT: 0, t: 0, lineT: 0,
      fadeIn: 0, skipped: false,
      after: (opts && opts.after) || this.defaultAfter(id)
    };
    this.skipRect = null;
    this.lastTick = 0;
    /* 컷신을 연 입력이 첫 대사를 즉시 넘기지 않도록 소비 */
    for (const k of ['jump', 'attack', 'interact', 'close']) Input.justDown.delete(k);
    if (typeof Sound !== 'undefined') Sound.play('story');
    return true;
  },

  /** 컷신 고유 후처리 — 6장 도입은 어떤 경로로 재생해도 6장을 연다 */
  defaultAfter(id) {
    if (id === 'ch5') {
      return () => { if (typeof Story !== 'undefined') Story.startCh5(); };
    }
    if (id === 'ch6') {
      return () => { if (typeof Story !== 'undefined') Story.startCh6(); };
    }
    if (id === 'ch7') {
      return () => { if (typeof Story !== 'undefined') Story.startCh7(); };
    }
    if (id === 'ch8') {
      return () => { if (typeof Story !== 'undefined') Story.startCh8(); };
    }
    return null;
  },

  line() {
    const a = this.active;
    return a ? a.scene.lines[a.idx] : null;
  },
  lineCount() { return this.active ? this.active.scene.lines.length : 0; },
  isTyping() {
    const a = this.active, l = this.line();
    return !!a && !!l && a.charT < l.text.length;
  },
  completeLine() {
    const l = this.line();
    if (this.active && l) this.active.charT = l.text.length;
  },
  advance() {
    const a = this.active;
    if (!a) return false;
    if (this.isTyping()) { this.completeLine(); if (typeof Sound !== 'undefined') Sound.play('select'); return true; }
    if (a.idx < a.scene.lines.length - 1) {
      a.idx++; a.charT = 0; a.lineT = 0;
      if (typeof Sound !== 'undefined') Sound.play('select');
      return true;
    }
    this.finish(false);
    return true;
  },
  skip() {
    if (!this.active) return false;
    this.finish(true);
    return true;
  },
  finish(skipped) {
    const a = this.active;
    if (!a) return false;
    this.active = null;
    this.skipRect = null;
    if (typeof Sound !== 'undefined') Sound.play('story');
    if (a.after) {
      try { a.after(!!skipped); } catch (e) { /* 콜백 실패가 게임을 멈추지 않게 */ }
    }
    return true;
  },

  /* ---------------- 진행 ---------------- */
  update(dt, game) {
    const a = this.active;
    if (!a) return false;
    a.t += dt;
    a.lineT += dt;
    if (a.fadeIn < 1) a.fadeIn = Math.min(1, a.fadeIn + dt / 0.28);
    const l = this.line();
    if (l && a.charT < l.text.length) {
      const speed = l.speed || 52;
      const before = Math.floor(a.charT);
      a.charT = Math.min(l.text.length, a.charT + dt * speed);
      const after = Math.floor(a.charT);
      if (after !== before && after - this.lastTick >= 3 && typeof Sound !== 'undefined') {
        this.lastTick = after;
        Sound.play('tick');
      }
    }
    if (Input.pressed('close')) { this.skip(); return true; }
    if (Input.pressed('jump') || Input.pressed('attack') || Input.pressed('interact')) {
      for (const k of ['jump', 'attack', 'interact']) {
        Input.justDown.delete(k);
        Input.down.delete(k);
      }
      this.advance();
    }
    return true;
  },

  onClick(mx, my) {
    if (!this.active) return false;
    const r = this.skipRect;
    if (r && mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
      this.skip();
      return true;
    }
    this.advance();
    return true;
  },

  /* ---------------- 다시보기 목록 ---------------- */
  /** 저장 진행 상태로 열 수 있는 컷신인가 */
  unlocked(id, story) {
    const s = story || (typeof Story !== 'undefined' ? Story.state() : null);
    if (!s) return id === 'prologue' || id === 'ch1';
    const cleared = Array.isArray(s.cleared) ? s.cleared : [];
    const max = cleared.length ? Math.max.apply(null, cleared) : 0;
    if (id === 'prologue') return true;
    if (id === 'ch1') return true;
    if (id === 'discover') return !!s.ch6Started || max >= 6;
    if (id === 'finale') return !!s.ch6Complete;
    if (id === 'ch8reveal') return !!s.ch8Complete;
    if (id === 'ch8refuse') return !!s.ch8Complete;
    if (id === 'ch8end') return !!s.ch8Complete;
    const n = Number(String(id).replace('ch', ''));
    if (!n) return false;
    /* 현재 진행 중인 장까지 열어 둔다 (5장 완료 세이브는 6장 도입까지) */
    return n <= max + 1 || n <= (s.ch || 1) || (s.ch5Complete && n === 6);
  },

  replayList(story) {
    return CUTSCENE_ORDER.map(id => ({
      id,
      label: CUTSCENE_LABELS[id] || { name: id, sub: '' },
      unlocked: this.unlocked(id, story)
    }));
  },

  /* ---------------- 렌더 ---------------- */
  portraitKey(l) {
    if (!l || !l.portrait) return null;
    const expr = l.expr || 'base';
    return expr === 'base' ? l.portrait : l.portrait + '-' + expr;
  },

  wrap(ctx, text, maxW) {
    const out = [];
    const paras = String(text).split('\n');
    for (const para of paras) {
      const words = para.split(' ');
      let cur = '';
      for (const w of words) {
        const test = cur ? cur + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW) { cur = test; continue; }
        if (cur) { out.push(cur); cur = ''; }
        /* 한 단어가 한 줄보다 길면 글자 단위로 나눈다 */
        let piece = w;
        while (ctx.measureText(piece).width > maxW && piece.length > 1) {
          let i = piece.length - 1;
          while (i > 1 && ctx.measureText(piece.slice(0, i)).width > maxW) i--;
          out.push(piece.slice(0, i));
          piece = piece.slice(i);
        }
        cur = piece;
      }
      out.push(cur);
    }
    return out.length ? out : [''];
  },

  roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  },

  drawBackground(ctx, key, time) {
    const img = (key && typeof Art !== 'undefined' && Art.image) ? Art.image(key) : null;
    if (img) {
      const iw = img.naturalWidth || img.width || GAME_W;
      const ih = img.naturalHeight || img.height || GAME_H;
      const sc = Math.max(GAME_W / iw, GAME_H / ih);
      const dw = iw * sc, dh = ih * sc;
      ctx.drawImage(img, (GAME_W - dw) / 2, (GAME_H - dh) / 2, dw, dh);
      return;
    }
    /* 일러스트가 없을 때의 폴백 — 밤하늘 그라데이션 + 흩날리는 단풍잎 */
    const g = ctx.createLinearGradient(0, 0, 0, GAME_H);
    g.addColorStop(0, '#101a2c');
    g.addColorStop(0.55, '#2b2333');
    g.addColorStop(1, '#4a2b22');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, GAME_W, GAME_H);
    ctx.save();
    for (let i = 0; i < 26; i++) {
      const x = ((i * 157 + time * 14 * (1 + (i % 3) * 0.3)) % (GAME_W + 60)) - 30;
      const y = ((i * 83 + time * 22 * (1 + (i % 4) * 0.2)) % (GAME_H + 80)) - 40;
      ctx.globalAlpha = 0.10 + (i % 4) * 0.03;
      ctx.fillStyle = i % 3 === 0 ? '#ff9a5a' : '#ffcf8a';
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 4, time * 0.6 + i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  draw(ctx, game) {
    const a = this.active;
    if (!a) return;
    const l = this.line();
    if (!l) return;
    const sc = a.scene;
    const bgKey = l.bg !== undefined ? l.bg : sc.bg;
    const tint = l.tint || sc.tint;

    ctx.save();
    ctx.globalAlpha = Math.min(1, a.fadeIn);

    this.drawBackground(ctx, bgKey, a.t);
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, GAME_W, GAME_H);
    }
    /* 시네마틱 레터박스 */
    ctx.fillStyle = 'rgba(6,8,12,0.72)';
    ctx.fillRect(0, 0, GAME_W, 18);
    ctx.fillRect(0, GAME_H - 18, GAME_W, 18);
    /* 비네트 */
    const vg = ctx.createRadialGradient(GAME_W / 2, 250, 160, GAME_W / 2, 250, 640);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(4,6,12,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    /* 장 표시 (좌상단) */
    ctx.textAlign = 'left';
    ctx.font = `bold 11px ${NUM_FONT}`;
    ctx.fillStyle = 'rgba(255,220,150,0.82)';
    ctx.fillText(sc.kicker || '', 34, 46);
    ctx.font = `bold 20px ${this.wrapFont()}`;
    ctx.fillStyle = '#fff2d6';
    ctx.fillText(sc.title || '', 34, 72);

    /* 건너뛰기 버튼 */
    const sr = { x: GAME_W - 148, y: 30, w: 112, h: 30 };
    this.skipRect = sr;
    ctx.fillStyle = 'rgba(8,12,18,0.62)';
    this.roundRect(ctx, sr.x, sr.y, sr.w, sr.h, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,170,0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.font = `bold 12px ${this.wrapFont()}`;
    ctx.fillStyle = '#ffe9c4';
    ctx.textAlign = 'center';
    ctx.fillText('건너뛰기 »', sr.x + sr.w / 2, sr.y + 20);
    ctx.font = `9px ${NUM_FONT}`;
    ctx.fillStyle = 'rgba(255,233,196,0.55)';
    ctx.fillText('ESC', sr.x + sr.w / 2, sr.y + sr.h + 12);

    /* 표정 초상화 */
    const pKey = this.portraitKey(l);
    const img = (pKey && typeof Art !== 'undefined' && Art.image) ? Art.image(pKey) : null;
    const side = l.side || 'right';
    const pw = 252, ph = 252;
    const px = side === 'left' ? 30 : GAME_W - pw - 34;
    const py = 86;
    if (img) {
      ctx.save();
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = '#000';
      this.roundRect(ctx, px + 6, py + 8, pw, ph, 14);
      ctx.fill();
      ctx.restore();
      ctx.save();
      this.roundRect(ctx, px, py, pw, ph, 14);
      ctx.clip();
      ctx.drawImage(img, px, py, pw, ph);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,228,176,0.75)';
      ctx.lineWidth = 2;
      this.roundRect(ctx, px, py, pw, ph, 14);
      ctx.stroke();
    }

    /* 대사창 */
    const bx = 46, by = 392, bw = GAME_W - 92, bh = 126;
    const grad = ctx.createLinearGradient(0, by, 0, by + bh);
    grad.addColorStop(0, 'rgba(14,12,10,0.90)');
    grad.addColorStop(1, 'rgba(8,9,13,0.94)');
    ctx.fillStyle = grad;
    this.roundRect(ctx, bx, by, bw, bh, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(236,196,116,0.72)';
    ctx.lineWidth = 1.6;
    this.roundRect(ctx, bx, by, bw, bh, 12);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(236,196,116,0.22)';
    ctx.lineWidth = 1;
    this.roundRect(ctx, bx + 5, by + 5, bw - 10, bh - 10, 9);
    ctx.stroke();

    /* 화자 이름표 */
    const who = l.who || '나레이션';
    ctx.font = `bold 14px ${this.wrapFont()}`;
    const nameW = Math.max(92, ctx.measureText(who).width + 34);
    const nx = bx + 22, ny = by - 17;
    ctx.fillStyle = 'rgba(28,20,12,0.96)';
    this.roundRect(ctx, nx, ny, nameW, 28, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(236,196,116,0.85)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = CUTSCENE_SPEAKER[who] || '#ffe9c4';
    ctx.fillText(who, nx + nameW / 2, ny + 19);

    /* 타자기 본문 */
    const tx = bx + 28, ty = by + 34, tw = bw - 56;
    ctx.font = `17px ${this.wrapFont()}`;
    ctx.textAlign = 'left';
    const lines = this.wrap(ctx, l.text || '', tw);
    const visible = Math.max(0, Math.floor(a.charT));
    let left = visible;
    const lineH = 27;
    for (let i = 0; i < lines.length && i < 4; i++) {
      const full = lines[i];
      const part = left >= full.length ? full : full.slice(0, Math.max(0, left));
      left -= full.length;
      if (!part && visible <= 0) break;
      ctx.fillStyle = who === '나레이션' ? '#e2ecf4' : '#fdf3df';
      ctx.fillText(part, tx, ty + i * lineH);
    }

    /* 다음 안내 · 진행도 */
    const isLast = a.idx >= a.scene.lines.length - 1;
    const blink = (Math.sin(a.t * 4.5) + 1) / 2;
    if (!this.isTyping()) {
      ctx.globalAlpha = 0.55 + blink * 0.45;
      ctx.font = `bold 12px ${this.wrapFont()}`;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffe9c4';
      ctx.fillText(isLast ? 'Space · 닫기 ▼' : 'Space · 다음 ▼', bx + bw - 22, by + bh - 16);
      ctx.globalAlpha = Math.min(1, a.fadeIn);
    }
    ctx.font = `11px ${NUM_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,236,204,0.58)';
    ctx.fillText(`${a.idx + 1} / ${a.scene.lines.length}`, bx + 24, by + bh - 15);

    /* 좌하단 안내는 생략 — Space 안내와 건너뛰기 버튼으로 충분하다 */

    ctx.restore();
  },

  wrapFont() { return this.fontFamily; }
};
