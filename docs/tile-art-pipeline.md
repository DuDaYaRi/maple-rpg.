# 바닥·발판·소품 도트 타일 파이프라인 (v39)

캐릭터·배경(라테일풍 2D 애니메이션)과 같은 화풍으로 **바닥·공중 발판·사다리·소품**을
맞추기 위한 제작 규칙과 재생성 방법입니다.

## 규칙

- **굵은 외곽선**: 모든 실루엣에 1~2px 진한 외곽선. 배경 원화의 검은 테두리와 같은 톤.
- **셀 셰이딩 2~3단**: 밝은 면 / 기본 / 그늘. 그라데이션 남용 금지, 경계는 픽셀 단위로.
- **질감 디테일**: 잔디는 얼룩 + 세로 잎가닥, 흙은 자갈·큰 돌·뿌리, 나무는 나뭇결·못,
  석재는 이음매·이끼·별빛, 황동은 리벳·톱니.
- **지면선 고정**: 플레이어 발높이(`groundY`)가 타일의 `GROUND_TOP`(8px)에 오도록 그린다.
  발판은 `PLAT_SY`(8px)가 윗면.
- **가로 반복**: 바닥은 512px, 발판 가운데는 72px 주기로 이어져야 한다. 주기 함수(sin 합)와
  해시 기반 난수만 써서 경계에서 값이 같게 만든다.
- **알파**: 반투명 픽셀은 반드시 알파 블렌딩으로 칠한다(덮어쓰면 구멍이 뚫린다).

## 생성

```bash
python3 tools/gen_tiles.py            # PNG 생성 + 미리보기
python3 tools/gen_tiles.py --no-prev  # 생성만
```

산출물(`public/assets/tiles/`):

| 파일 | 크기 | 설명 |
| --- | --- | --- |
| `ground-<지역>.png` | 512×72 | 바닥 띠. 위 8px가 지면선, 아래로 흙/석재/널판 |
| `plat-<지역>.png` | 132×44 | 발판 3분할 시트 `[좌 30 | 가운데 72 | 우 30]`, 위 8px가 윗면 |
| `ladder-wood.png` | 28×30 | 나무 사다리 세로 반복(발판 2개) |
| `ladder-rope.png` | 22×36 | 밧줄 사다리 세로 반복 |
| `prop-*.png` | 가변 | 가로등·울타리·우편함·표지판·닻·부표·표류목·등대·돛대·구명정·가마솥 |

지역 키 12종: `town` `hill` `boss` `highland` `star_boss` `coast` `shipwreck`
`cloud_road` `clocktower` `sanctum` `my_home` `home_room`.
`art.js`의 `TileArt.styleOf(map)`이 `map.tileSet || map.id`로 고르고, 모르는 맵은 `town`으로 폴백한다.

## 생성 이미지 → 스프라이트

의뢰 게시판·표지판·오두막은 `images` 생성기로 그린 뒤 마젠타 배경을 키잉해 쓴다.

```bash
# 1) images '... isolated on a solid flat magenta background (#ff00ff), no text, no shadow'
# 2) 마젠타 키잉 + 크롭 + 축소
python3 tools/slice_prop.py docs/art/questboard-raw.png public/assets/prop-questboard.png --w=104
```

- 원본은 `docs/art/*-raw.png`에 보관한다.
- 축소 후 알파 가장자리를 정리하고(40 미만 0, 210 초과 255) 약한 언샤프를 준다.
- 표지판 글자는 그림에 굽지 않고 캔버스 글자로 판 위(스프라이트 y+45)에 그린다.

## 렌더

- `TileArt.load()`가 프리로드하고, `Art.drawTiledGround/Platforms/Ladder`가 그린다.
- 이미지가 없으면 `false`를 돌려주고 기존 절차적 그리기로 폴백한다(헤드리스 테스트 안전).
- 발판 가운데는 72×44 오프스크린 캔버스를 `createPattern`으로 만들어 한 번만 생성한다.
- 발판 위에는 풀잎 몇 개를 코드로 흔들어 정지 이미지에 생기를 준다.
- 실내(`home_room`)·시계탑·성소에서는 덤불·잔디 연출을 그리지 않는다.

## 미리보기

`docs/art/tiles-preview-town.png`(배경 위 합성), `docs/art/tiles-zoom-town.png`(3배 확대),
`docs/art/tiles-2x-town.png`(게임 표시 배율 2배)를 생성기가 갱신한다.
