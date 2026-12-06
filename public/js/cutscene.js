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
      { who: '나레이션', text: '버스가 떠나고, 기타 가방에 묶인 빈 상자가 달각거립니다. 삼 년 만에 돌아온 오두막은 문짝부터 처져 있습니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '일주일이면 집을 비울 수 있습니다… 차는 마당까지 들어온다고 합니다.' },
      { who: '나레이션', text: '매수인과 통화를 끊고, 일주일 뒤 날짜에 방문 표시를 남깁니다. 상자를 문 앞에 내려놓자 은동이가 빈 칸 하나를 차지했습니다.' },
      { who: '나레이션', text: '처진 문짝이 문턱을 긁습니다. 사진을 찍으니 문을 받치던 유준의 손까지 함께 찍혔고, 유준은 그 사진을 지워 버립니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '경첩만 갈면 되는데… 사진은 그때 다시 찍지.' },
      { who: '나레이션', text: '식탁 위에 접힌 편지가 놓여 있습니다. 옆에는 성냥 한 개비도 없는 빈 성냥갑이 하나 있습니다.' },
      { who: '할아버지의 편지', text: '"불은 내가 끄고 갔으니, 네가 다시 피워라."' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '쓰레기 봉투요… 아뇨, 이건 제가 챙길게요.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '문밖에 둘 정리 봉투 가져왔어요. …그 편지는 버리지 마세요.' },
      { who: '나레이션', text: '편지는 접힌 자국 그대로 코트 안주머니에 들어갑니다. 매수인이 오기까지, 일주일입니다.' }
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
      { who: '나레이션', text: '단풍마을 모닥불은 삼 년째 꺼져 있습니다. 재는 차갑고, 광장은 숨죽인 채입니다.' },
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'base', side: 'left', text: '코부터 까매졌잖여. 거기 그만 긁고 이리 와.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '방금 그 줄이요… 한 번만 더 쳐 볼게요.' },
      { who: '나레이션', text: '은동이의 코를 닦으려고 손을 낮추었는데, 그 손이 현을 스칩니다. 재 밑은 붉어지는데 장작은 그대로 어두웠습니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '장작은 안 붙는데… 재만 빛이 나요.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '그 소리에만 반응하는 거예요. 이 집은 오래전부터 그랬어요.' },
      { who: '나레이션', text: 'E로 기타를 울려 첫 화음을 재에 닿게 해 보세요. 오두막의 마지막 소절은 아직 비어 있습니다.' }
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
      { who: '나레이션', text: '낚싯대 끈이 오래 접혀 있었습니다. 마리가 그 끈을 유준의 왼손에 걸어 줍니다.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'base', side: 'left', text: '왼손 내밀어 봐요. 거기에 끈 걸면 딱 맞아요.' },
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'base', side: 'left', text: '찌는 달아나는 거 아녀. 내려갈 때까지 기다려.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '…기다리는 건 자신 없는데요.' },
      { who: '나레이션', text: '두 번째에 찌가 잠기고, 줄을 타고 물빛이 올라옵니다. 그런데 언덕 아래에서 둑이 무너지는 소리가 납니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '사람부터요. 짐은 나중에 옮길게요.' },
      { who: '나레이션', text: '언덕 아래 수문이 잠겨 있습니다. 물빛의 낮은 박을 들려주면 하나씩 열릴지도 모릅니다.' }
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
      { who: '나레이션', text: '물빛 음표가 줄을 타고 올라왔습니다. 그런데 언덕 너머 숲은 아직 잠을 못 자고 있습니다.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '나무가 아파하고 있어요. 숲이 잠을 못 자니까요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '자장가가 필요하다는 거군요.' },
      { who: '나레이션', text: '숲에 안개가 낮게 깔립니다. 작은 슬라임들이 한꺼번에 숨고, 은동이가 유준의 발뒤꿈치에 바짝 붙습니다.' },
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
      { who: '나레이션', text: '국자를 솥테두리에 두 번 치니, 소하가 고원에서 내려와 한 그릇을 받아 갑니다. 은동이 몫은 따로 덜어 두었습니다.' },
      { who: '소하', portrait: 'portrait-soha', expr: 'base', side: 'left', text: '여기 한 자리 비었어요. 이쪽으로 조금만 와요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '이 나사 좀 잡아 주세요… 제가 밑을 받칠게요.' },
      { who: '나레이션', text: '악보에 운지 숫자 4를 쓰고, 세로획을 한 번 더 그립니다. 흔들리는 의자 다리 밑에는 남은 경첩 조각을 받쳐 두었습니다.' },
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
      { who: '나레이션', text: '네 번째 병은 조용합니다. 소하가 그 자리에 손을 얹자 별빛이 손등을 타고 흐릅니다.' },
      { who: '소하', portrait: 'portrait-soha', expr: 'base', side: 'left', text: '아르카는 잊고 사는 편안함을 지켜요. 별빛을 모아 가면 물어볼 수 있을 거예요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '잠든 별의 무게… 이번엔 제가 먼저 물어볼게요.' }
    ]
  },

  /* ---------------- 6장 도입 (모닥불) ---------------- */
  ch6: {
    id: 'ch6', chapter: 6, kicker: 'CHAPTER 6', title: '배가 돌아오는 쪽',
    bg: 'bg-coast', tint: 'rgba(40,70,90,0.40)',
    lines: [
      { who: '나레이션', text: '별병을 품고 돌아온 밤, 바다 쪽에서 낮은 뱃노래가 들려옵니다. 안개 너머로 배 한 척이 길을 잃었습니다.' },
      { who: '노을', portrait: 'portrait-noeul', expr: 'base', side: 'left', text: '오늘은 배를 들이지 마시죠. 저 고래가 길을 잘못 알고 있습니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '고래가… 길을 알려준다고요?' },
      { who: '노을', portrait: 'portrait-noeul', expr: 'base', side: 'left', text: '집으로 데려간다고, 저 고래는 믿고 있습니다.' },
      { who: '나레이션', text: '안개 너머로 거대한 등이 지나갑니다. 그 뒤를 따라오는 어선 등불이 하나, 둘입니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '물때포구로 가 볼게요. 배가 돌아올 길을 먼저 만들어 둘게요.' },
      { who: '나레이션', text: '해안에서 포구로, 다시 난파선으로 가는 길이 열립니다.' }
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
      { who: '나레이션', text: '두 사람이 바람 아래쪽으로 내려갑니다. 봉투가 잎처럼 흩날리는데, 은동이가 하나를 물고 옵니다.' },
      { who: '이솔', portrait: 'portrait-isol', expr: 'base', side: 'left', text: '반송함이 터졌습니다. 전부 발신인에게 돌려보내려고 합니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '돌려보내기 전에, 한 통씩 읽어 봐요.' },
      { who: '나레이션', text: '바람우편정거장에서 봉투를 받고, 시계탑의 여섯 번째 박을 들으러 갑니다.' }
    ]
  },

  /* ---------------- 8장 도입 (제7장 직후 · 종루) ---------------- */
  ch8: {
    id: 'ch8', chapter: 8, kicker: 'CHAPTER 8', title: '내가 치지 않은 음',
    bg: 'cutscene-score', tint: 'rgba(255,180,100,0.08)',
    lines: [
      { who: '나레이션', text: '종이 여섯 번 울리고, 일곱 번째는 치지 못한 채 허공에서 떨다 멈춥니다. 아래 광장의 재도 같은 박에 붉어집니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '표지랑… 이 장이 붙어요.' },
      { who: '이솔', portrait: 'portrait-isol', expr: 'base', side: 'left', text: '섬유 결이 같습니다. 원래 한 장이었습니다.' },
      { who: '나레이션', text: '두 장의 종이가 손 안에서 맞물립니다. 가려져 있던 헌정란이 드러났습니다.' },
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
      { who: '나레이션', text: '종루입니다. 두 장의 악보가 마지막으로 맞물리고, 오래된 잉크가 살짝 번져 있었습니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '외할아버지께… 유준. 제 이름입니다.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '그 곡, 할아버지가 받으신 곡이에요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '받으신… 곡이요?' },
      { who: '나레이션', text: '종루 아래, 초침이 눈금 앞에서 멈춰 있습니다. 광장의 재도 같은 박에 붉어집니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '첫날이요? 무슨 첫날이요.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '첫불이요. 집안 사람이 피워야 하는데…' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '아무도 시작을 못 했어요. 첫날이 안 와서요.' },
      { who: '나레이션', text: '제단 앞에서 소하가 별병을 내밀고, 유준이 스스로 마개를 엽니다.' },
      { who: '소하', portrait: 'portrait-soha', expr: 'base', side: 'left', text: '지금 열면 전부 돌아와요. 각오는 하셨어요?' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '…네. 이번엔, 도망 안 갈게요.' },
      { who: '나레이션', text: '별병 안의 빛이 잠깐 잠들었다가, 삼 년 전 오후로 되감깁니다.' },
      { who: '나레이션', text: '마지막 가을입니다. 할아버지가 흔들리는 의자 다리에 나뭇조각을 받치고 앉아 있고, 은동이는 의자 밑에 누워 있었습니다.' },
      { who: '나레이션', text: '유준이 초안을 끝까지 칩니다. 아직 정하지 못한 끝음 자리에서 한 박 쉬었습니다.' },
      { who: '나레이션', text: '할아버지는 그 박까지 듣고 물잔을 내려놓습니다. 그리고 악보의 빈 자리를 손가락으로 짚습니다.' },
      { who: '할아버지(기억)', text: '마지막 소절은 네가 끝내라. 나는 듣기만 할란다.' },
      { who: '나레이션', text: '같은 저녁, 같은 의자에는 겉옷만 남아 있었습니다. 마을의 불이 하나씩 꺼졌습니다.' },
      { who: '나레이션', text: '유준은 오두막 연습판에서 완성한 음과 박을 짚어 봅니다. 그 소절을 끝까지 듣는 이는 은동이뿐입니다.' },
      { who: '나레이션', text: '단풍나무 앞에서, 유준이 끝음 직전에 현을 손바닥으로 누릅니다. 빈 의자 옆 첫불용 장작은 묶인 채였습니다.' },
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
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '됐습니다… 차 먼저 보내세요. 집은 안 팔겠습니다.' },
      { who: '나레이션', text: '유준이 현관에 내놨던 상자를 하나씩 안으로 당깁니다. 매수인은 고개를 갸웃하다가 차를 돌렸습니다.' },
      { who: '나레이션', text: '은동이가 상자 위에 올라가 앉습니다. 마당 끝에는 덕팔이 장부를 안고 서 있었습니다.' },
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'serious', side: 'left', text: '우리는 그날 밤을 다 봤어. 문 앞에서.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '…왜, 말하지 않았어요?' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '먼저 말하면, 또 도망갈까 봐요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '삼 년을, 여기서 기다린 거예요?' },
      { who: '마리', portrait: 'portrait-mari', expr: 'happy', side: 'left', text: '네. 그런데 우리, 그렇게 사는 것도 나쁘지 않았어요.' },
      { who: '나레이션', text: '덕팔이 장부를 폅니다. 마지막 장에는 유준의 이름이 적혀 있고, 옆 칸은 비어 있습니다. 「첫불」이라고 쓸 자리입니다.' }
    ]
  },

  /* ---------------- 8장 클리어 (다음 장 예고) ---------------- */
  ch8end: {
    id: 'ch8end', chapter: 8, kicker: 'CHAPTER 8 · 클리어', title: '빈 소절 하나',
    bg: 'cutscene-ensemble', tint: 'rgba(255,214,150,0.10)',
    lines: [
      { who: '나레이션', text: '집은 팔지 않았습니다. 마당의 상자는 다시 안으로 들어왔고, 재는 아직 붉습니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '곡은… 아직 안 끝났어요. 마지막 소절이 비어 있어요.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'base', side: 'left', text: '그 소절을 아는 건 이제 한 명뿐이에요.' },
      { who: '나레이션', text: '은동이가 고개를 들어 연습판 쪽을 봅니다. 꼬리를 아주 천천히 흔듭니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '…네가 기억하고 있었구나. 같이 들어 볼까, 은동아.' },
      { who: '나레이션', text: '다음 장 「빈 소절」에서 이어집니다.' }
    ]
  },

  /* ============================================================
     3단계 — 제9장~제12장 · 에필로그
     ============================================================ */
  ch9: {
    id: 'ch9', chapter: 9, kicker: 'CHAPTER 9', title: '빈 소절',
    bg: 'cutscene-cabin', tint: 'rgba(255,200,140,0.10)',
    lines: [
      { who: '나레이션', text: '오두막 연습판 앞에서 은동이가 앞발로 건반 하나를 누릅니다. 유준이 연필을 들었습니다.' },
      { who: '은동이', portrait: 'portrait-eundong', expr: 'base', side: 'left', text: '(건반 네 개를 차례로 밟습니다) 멍.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '이거… 네가 기억하고 있었구나.' },
      { who: '나레이션', text: '유준이 음과 박을 악보에 옮깁니다. 손이 떨려서 두 번 지웠는데, 은동이가 같은 건반을 다시 밟습니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '마지막 쉼에서 네가 멈춘 거구나. 나는 그 박을 몰랐어.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '그 소절을 아는 건, 이제 은동이뿐이래요.' },
      { who: '나레이션', text: '네 건반이 종이 위에 남습니다. 마지막 소절 「빈 소절」이 천천히 채워집니다.' }
    ]
  },

  ch9end: {
    id: 'ch9end', chapter: 9, kicker: 'CHAPTER 9 · 클리어', title: '빈 의자',
    bg: 'cutscene-ensemble', tint: 'rgba(255,214,150,0.12)',
    lines: [
      { who: '나레이션', text: '수호 단풍나무 아래에 유준이 낡은 의자를 놓고, 옆에 걸상을 하나 더 놓습니다.' },
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'serious', side: 'left', text: '비워 두는 거랑, 놓치는 거랑은 다르다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '알아요. 그래서, 비워 둘게요.' },
      { who: '나레이션', text: '은동이가 의자 밑에 눕고, 마리가 천을 걸어 둡니다. 바람이 등받이를 한 번 울렸습니다.' },
      { who: '나레이션', text: '성소 아래에서는, 기다리던 악기장이 아직 자기 곡의 끝을 붙잡고 있습니다.' }
    ]
  },

  ch10duet: {
    id: 'ch10duet', chapter: 10, kicker: 'CHAPTER 10', title: '이중주',
    bg: 'bg-echo_village', tint: 'rgba(40,90,120,0.42)',
    lines: [
      { who: '나레이션', text: '공방 한가운데에서 조율사가 먼저 한 마디를 칩니다. 유준이 그 끝에 자기 마디를 얹었습니다.' },
      { who: '조율사', portrait: 'portrait-tuner', expr: 'base', side: 'left', text: '제 소절을 받아 주시겠습니까.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '…네. 대신, 제 소절도 받아 주세요.' },
      { who: '나레이션', text: '두 번째에는 순서가 바뀝니다. 낮은 음과 높은 음이 같은 박에서 겹칩니다.' },
      { who: '조율사', portrait: 'portrait-tuner', expr: 'base', side: 'left', text: '이 소리, 저만 들었습니다 — 이제는, 둘이 듣는군요.' },
      { who: '나레이션', text: '공명판 세 개가 차례로 밝아집니다. 기타 몸통에 심긴 한 음이 처음으로 밖에 울렸습니다.' }
    ]
  },

  ch10end: {
    id: 'ch10end', chapter: 10, kicker: 'CHAPTER 10 · 클리어', title: '조율사의 소절',
    bg: 'bg-echo_village', tint: 'rgba(40,80,110,0.40)',
    lines: [
      { who: '나레이션', text: '조율사가 기타 안쪽의 칼자국을 손끝으로 더듬습니다.' },
      { who: '조율사', portrait: 'portrait-tuner', expr: 'base', side: 'left', text: '백 년 전에 만든 게 아닙니다. 백 년 동안 고친 겁니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '그 끝을, 제가 받아도 될까요.' },
      { who: '조율사', portrait: 'portrait-tuner', expr: 'base', side: 'left', text: '…그 말을, 백 년 만에 듣는군요.' },
      { who: '나레이션', text: '공방 벽에 걸린 기타들이 낮게 울립니다. 이제 성소로 올라갈 차례입니다.' }
    ]
  },

  ch11: {
    id: 'ch11', chapter: 11, kicker: 'CHAPTER 11', title: '울리지 않은 끝음',
    bg: 'bg-sanctum', tint: 'rgba(30,20,60,0.46)',
    lines: [
      { who: '나레이션', text: '성소 제단입니다. 초침이 공중에 멈춰 있고, 크로노스가 내려옵니다.' },
      { who: '크로노스', side: 'left', text: '오래 기다렸다, 조율자여.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '기다리셨어요?' },
      { who: '크로노스', side: 'left', text: '네가 울리지 않은 끝음을, 내가 붙잡고 있었다.' },
      { who: '나레이션', text: '공명관이 하나씩 켜집니다. 이곳에서는 기타 선율이 닿지 않습니다.' },
      { who: '나레이션', text: '바닥에 드러나는 빈 박 위에서 초침을 흘려보내고, 마지막에는 끝음을 올려보내세요.' }
    ]
  },

  ch11end: {
    id: 'ch11end', chapter: 11, kicker: 'CHAPTER 11 · 클리어', title: '끝음',
    bg: 'bg-sanctum', tint: 'rgba(255,240,200,0.18)',
    lines: [
      { who: '나레이션', text: '마지막 음이 공명관을 타고 위로 올라갑니다. 화면이 하얗게 번집니다.' },
      { who: '크로노스', side: 'left', text: '…울렸구나.' },
      { who: '조율사', portrait: 'portrait-tuner', expr: 'base', side: 'left', text: '제 곡의 끝을, 이 아이가 냈습니다.' },
      { who: '나레이션', text: '성소의 초침이 천천히 눈금을 넘습니다. 삼 년 만에 계절이 닫혔습니다.' },
      { who: '나레이션', text: '끝음이 지상으로 올라와 빈 의자와 나무에 닿습니다. 나무가 마지막 잎을 떨어뜨렸습니다.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'happy', side: 'left', text: '…끝났네요. 이제, 첫불을 피우면 돼요.' }
    ]
  },

  ch12fire: {
    id: 'ch12fire', chapter: 12, kicker: 'CHAPTER 12', title: '첫불',
    bg: 'bg-town', tint: 'rgba(40,30,50,0.38)',
    lines: [
      { who: '나레이션', text: '새벽입니다. 광장 모닥불 앞에 장작이 묶인 채 놓여 있습니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '불은… 제가 끈 거였네요.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'base', side: 'left', text: '이제, 피우시면 돼요.' },
      { who: '나레이션', text: '유준이 장작을 얹고, 코트 주머니에서 그 빈 성냥갑을 꺼냅니다.' },
      { who: '나레이션', text: '성냥 한 개비. 긁는 소리. 불이 붙습니다.' },
      { who: '나레이션', text: '마을의 불빛이 한꺼번에 따뜻해집니다. 주민들이 하나둘 광장으로 모여들었습니다.' },
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'laugh', side: 'left', text: '허허, 삼 년 만에 손이 따뜻하구먼.' },
      { who: '소하', portrait: 'portrait-soha', expr: 'base', side: 'left', text: '별보다 밝아요, 지금.' }
    ]
  },

  ch12letter: {
    id: 'ch12letter', chapter: 12, kicker: 'EPILOGUE', title: '편지',
    bg: 'bg-home', tint: 'rgba(255,220,170,0.14)',
    lines: [
      { who: '나레이션', text: '오두막 우편함 앞에 이솔이 새 봉투를 들고 서 있습니다.' },
      { who: '이솔', portrait: 'portrait-isol', expr: 'base', side: 'left', text: '새 주소로 보냈습니다. 받는 사람은 임유준 님입니다.' },
      { who: '나레이션', text: '봉투 안에는 마른 단풍잎이 한 장 들어 있습니다.' },
      { who: '나레이션', text: '뒤집으면 연필로 아주 작게 적혀 있습니다. 「다음 소절도, 네가 써라.」' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '…다음 소절, 써 볼까.' },
      { who: '나레이션', text: '유준이 연습판 앞에 앉습니다. 은동이가 건반 옆에 앉아 꼬리를 쳤습니다.' }
    ]
  },

  ending_small: {
    id: 'ending_small', chapter: 12, kicker: 'ENDING · 작은 엔딩', title: '첫불을 피운 사람',
    bg: 'bg-town', tint: 'rgba(255,190,120,0.14)',
    lines: [
      { who: '나레이션', text: '첫불을 피우고 오두막 문을 엽니다. 기타와 기본 합주가 마당까지 울립니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '여기서, 조금 더 살아 볼게요.' },
      { who: '은동이', portrait: 'portrait-eundong', expr: 'base', side: 'left', text: '(문턱에 앉아 꼬리를 흔듭니다) 멍.' },
      { who: '나레이션', text: '작은 엔딩 — 첫불은 피었고, 유준은 단풍마을에 남았습니다.' }
    ]
  },

  ending_chair: {
    id: 'ending_chair', chapter: 12, kicker: 'ENDING · 두 번째 의자', title: '첫불을 피운 사람',
    bg: 'cutscene-ensemble', tint: 'rgba(255,200,140,0.16)',
    lines: [
      { who: '나레이션', text: '첫불 옆에 의자가 둘 놓였습니다. 하나는 유준 자리, 하나는 손님 자리입니다.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'happy', side: 'left', text: '오늘은 이 자리 비워 둘게요. 앉으세요.' },
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'laugh', side: 'left', text: '장부에 칸이 하나 늘었어. 「첫불」이라고 적어 놨어.' },
      { who: '나레이션', text: '깊어진 인연 둘의 뒷이야기가 불꽃 위로 이어집니다. 오두막에 첫 손님이 왔습니다.' },
      { who: '나레이션', text: '두 번째 의자 — 첫불은 피었고, 이제 기다리던 사람이 곁에 앉습니다.' }
    ]
  },

  ending_paths: {
    id: 'ending_paths', chapter: 12, kicker: 'ENDING · 세 길의 첫날', title: '첫불을 피운 사람',
    bg: 'bg-tide_port', tint: 'rgba(200,230,240,0.16)',
    lines: [
      { who: '나레이션', text: '잔뿌리골의 첫 묘목이 뿌리를 내리고, 물때포구의 첫 배가 안개를 밀고 나갑니다.' },
      { who: '단비', portrait: 'portrait-danbi', expr: 'base', side: 'left', text: '묘목이 뿌리 내렸어요. 물이 와도 안 무너뜨려요.' },
      { who: '순덕', portrait: 'portrait-sundeok', expr: 'base', side: 'left', text: '배가 돌아왔어. 이름값 하더라.' },
      { who: '이솔', portrait: 'portrait-isol', expr: 'base', side: 'left', text: '반송함이 비었습니다. 처음입니다.' },
      { who: '나레이션', text: '골잠이도, 등불등도, 호롱도 각자 자리에서 새 계절을 맞습니다.' },
      { who: '나레이션', text: '세 길의 첫날 — 첫불은 피었고, 세 거점의 계절도 함께 열렸습니다.' }
    ]
  },

  ending_full: {
    id: 'ending_full', chapter: 12, kicker: 'ENDING · 한 박 너머', title: '첫불을 피운 사람',
    bg: 'cutscene-ensemble', tint: 'rgba(255,214,150,0.18)',
    lines: [
      { who: '나레이션', text: '첫불 위로 아홉 사람의 화음이 겹칩니다. 인연의 소리가 하나의 편곡으로 돌아왔습니다.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'happy', side: 'left', text: '이제, 우리가 다음 마디를 시작해도 될까요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'happy', side: 'right', text: '네. 이번엔, 같이 써요.' },
      { who: '나레이션', text: '덕팔이 장구를 세우고, 소하가 별지도를 펴고, 은동이가 첫 박을 짚습니다.' },
      { who: '나레이션', text: '주민들이 다음 합주의 첫 마디를 시작합니다. 끝난 노래가 다음 소절이 되었습니다.' },
      { who: '나레이션', text: '완전 엔딩 · 한 박 너머 — 첫불은 피었고, 기다림은 합주가 되었습니다.' }
    ]
  }
};

/* 다시보기 목록 순서 */
const CUTSCENE_ORDER = ['prologue', 'ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7', 'ch8', 'ch8reveal', 'ch8refuse', 'ch8end',
  'ch9', 'ch9end', 'ch10duet', 'ch10end', 'ch11', 'ch11end', 'ch12fire', 'ch12letter',
  'ending_small', 'ending_chair', 'ending_paths', 'ending_full'];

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
  ch8end: { name: '제8장 · 클리어', sub: '빈 소절 하나' },
  ch9: { name: '제9장', sub: '빈 소절' },
  ch9end: { name: '제9장 · 클리어', sub: '빈 의자' },
  ch10duet: { name: '제10장', sub: '이중주' },
  ch10end: { name: '제10장 · 클리어', sub: '조율사의 소절' },
  ch11: { name: '제11장', sub: '울리지 않은 끝음' },
  ch11end: { name: '제11장 · 클리어', sub: '끝음' },
  ch12fire: { name: '제12장', sub: '첫불' },
  ch12letter: { name: '에필로그', sub: '편지' },
  ending_small: { name: '엔딩', sub: '작은 엔딩' },
  ending_chair: { name: '엔딩', sub: '두 번째 의자' },
  ending_paths: { name: '엔딩', sub: '세 길의 첫날' },
  ending_full: { name: '엔딩', sub: '한 박 너머' }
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
  '매수인': '#d8c8b0',
  '조율사': '#c8b8ff'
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
    if (id === 'ch8end') {
      return () => { if (typeof Story !== 'undefined') Story.startCh9(); };
    }
    if (id === 'ch9end') {
      return () => { if (typeof Story !== 'undefined') Story.startCh10(); };
    }
    if (id === 'ch11end') {
      return () => { if (typeof Story !== 'undefined') Story.startCh12(); };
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
    if (id === 'ch9') return !!s.ch8Complete;
    if (id === 'ch9end') return !!s.ch9Complete;
    if (id === 'ch10duet') return !!s.duet || !!s.ch10Complete;
    if (id === 'ch10end') return !!s.ch10Complete;
    if (id === 'ch11') return !!s.ch10Complete;
    if (id === 'ch11end') return !!s.ch11Complete;
    if (id === 'ch12fire') return !!s.firstFire;
    if (id === 'ch12letter') return !!s.firstLetter;
    if (String(id).indexOf('ending_') === 0) return !!s.ch12Complete;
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
