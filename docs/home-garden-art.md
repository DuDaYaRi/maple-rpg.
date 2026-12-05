# 내 집 배경 · 가구/텃밭 아트 노트 (3번, v12)

## 마당 배경 원화

- 생성: `images` 생성기(영문 프롬프트) — 라테일·스타듀밸리풍 따뜻한 가을 마당, 중앙 왼쪽에 오두막이 놓일 빈 풀밭, 지평선은 화면 아래 1/3.
- 원본: `docs/art/bg-home-raw.png` (1672×941 RGB)
- 변환: 1600×900 LANCZOS → `public/assets/bg-home.webp` (품질 88)
- 게임 배치: `MAPS.my_home.bgArt = 'home'`. 원화는 `Art.drawArtBackground`가 96px 파랙스로 그리고, 오두막(`Art.house`)·텃밭·우편함·울타리는 그 앞에 절차적으로 그린다.

## 집 안

원화 없이 `Art.drawHomeRoomBackground` / `drawHomeFloor`가 벽지·천장 들보·걸레받이·창문(바깥 가을 풍경 + 빛줄기)·문·마루 널을 그립니다. 가구는 `Art.drawFurniture`, 트로피 선반은 `Art.drawTrophyShelf`.

- 슬롯 좌표: `MAPS.home_room.homeRoom.slots = { wall_left: 300, wall_right: 1080, floor_left: 470, floor_right: 800 }` (발밑 y=452 기준)
- 트로피 선반: `{ x: 940, y: 250 }` · 창문: `{ x: 660, y: 300 }` · 러그: `{ x: 620, y: 452 }`
- 가구 8종은 모두 캔버스 도형으로 그려 원화 톤(따뜻한 갈색·주황)에 맞췄고, 패널 카드에는 이모지 + 색 스와치를 씁니다.

## 텃밭

`MAPS.my_home.home.plots` 6칸(x=880~1430, 110px 간격). `Art.drawHomeGarden`이 흙·줄기·잎·열매·성장 막대·물 준 표시를 그리고, 성장률은 `Home.progress(plot, Date.now())`로 계산합니다.

## 아이콘

`public/js/ui.js`의 `ICON_SVG`에 작물 4 · 씨앗 4 · 희귀 어종 3 · 요리 5를 추가했습니다(32×32 뷰박스, 기존 아이콘과 같은 평면 도트 스타일).
