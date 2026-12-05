# 배경 원화 파이프라인 (v38 — 라테일풍 2D 애니메이션 화풍 통일)

v38에서 실사·반실사 판타지 일러스트였던 배경을 **캐릭터·NPC(라테일풍 SD 스프라이트)와 어울리는 2D 애니메이션 화풍**으로 다시 그렸습니다.
`images` 생성기(English prompt) → 정렬 크롭 → 1600×900 WebP 순서입니다.

## 1. 화풍 프롬프트 (공통 접미사)

모든 배경에 같은 문장을 붙여 톤을 맞춥니다.

```
crisp 2D anime side-scrolling game background, Latale and MapleStory inspired art style,
bold clean outlines, flat saturated colors with simple two-tone cel shading, minimal texture,
wide panoramic 16:9 landscape, no characters, no people, no text, no UI, no watermark,
bright airy sky in the upper half,
calm muted ground band along the bottom edge slightly darker at the very bottom
so foreground sprites stay readable
```

- **캐릭터가 묻히지 않게**: 위쪽 하늘은 밝게(이름표·HUD가 읽히게), 아래 지면 띠는 한 단계 어둡게.
  `Art.drawArtBackground`가 한 번 더 따뜻한 톤 + 지면 그라데이션 + 비네트를 덮습니다.
- **텍스처 최소화**: 사진 같은 노이즈·작은 디테일이 없어야 2px 도트 캐릭터의 외곽선이 살아납니다.
- **외곽선**: 굵고 어두운 선. 마을 건물(`town-*.png`)·SD 스프라이트와 같은 규칙입니다.

## 2. 맵별 소재

| 키 | 맵 | 프롬프트 요지 |
| --- | --- | --- |
| `bg-town` | 단풍마을 | 초가·목조 집이 중경에 늘어선 가을 마을, 단풍나무, 흙길, 따뜻한 크림색 하늘 |
| `bg-hill` | 초록버섯의 언덕 | 완만한 초록 언덕, 주황 갓 버섯, 파란 하늘과 뭉게구름 |
| `bg-highland` | 별빛 단풍 고원 | 밤, 오로라·초승달·별, 뾰족한 산맥, 오른쪽 석조 제단과 룬 |
| `bg-coast` | 안개 단풍 해안 | 잔잔한 회청색 바다, 안개 띠, 멀리 등대, 젖은 모래사장 |
| `bg-cloud_road` | 구름 위의 단풍 길 | 구름 바다 위 석조 길, 섬 위 정자, 노을 |
| `bg-clocktower` | 잊혀진 시계탑 | 거대한 황동 시계판·톱니·진자, 아치 창 너머 달빛 마을, 나무 마루 |
| `bg-sanctum` | 성소 제단 | 남보라 밤하늘, 금빛 기둥과 난간, 반투명 시계·별자리 |
| `bg-home` | 유준의 오두막 | 가을 초원, 좌우 목책, 멀리 단풍 숲, 오후 햇빛 (가운데에 건물 없음) |

## 3. 지면선 정렬 (중요)

`Art.drawArtBackground`는 원화를 **폭 1056px**(화면 960 + 96 팬 여유)로 깔고, **아래 끝을 `VIEW_BOTTOM+6`(=480)** 에 붙입니다.
그래서 원화 안의 "땅이 시작되는 선"이 화면의 지면(`groundY` 452, 잔디 띠는 443부터)과 맞아야 합니다.

- 목표: **원화의 지면선이 최종 이미지 아래에서 56px** (= 화면 37px, 지면 443과 일치)
- 방법: 생성 원본(1672×941)에서 지면선 `y_g`를 눈으로 잡고 `y_g + 58`까지 잘라낸 뒤,
  높이가 941보다 짧으면 **맨 윗줄(하늘)을 늘려 위쪽을 채우고** 1600×900으로 리사이즈합니다.
  (하늘은 단색에 가까워 위쪽을 늘려도 티가 나지 않습니다.)

| 배경 | 원본 지면선 `y_g` | 처리 |
| --- | --- | --- |
| town | 845 | 903까지 크롭 |
| hill | 828 | 886까지 크롭 |
| coast | 800 | 858까지 크롭 |
| highland | 843 | 901까지 크롭 |
| cloud_road | — | **크롭 없음** (석조 길이 바닥까지 이어져 캐릭터가 길 위에 섬) |
| clocktower | — | **크롭 없음** (나무 마루가 바닥까지) |
| sanctum | — | **크롭 없음** (대리석 마루가 바닥까지) |
| home | 760 | 818까지 크롭 |

## 4. 변환

```bash
python3 - <<'PY'
from PIL import Image
im = Image.open('docs/art/bg-town-raw.png').convert('RGB')     # 1672×941 생성 원본
im = im.crop((0, 0, im.width, 845 + 58))                       # 지면선 + 58
# (짧아지면 맨 윗줄을 늘려 941 높이로 채운 뒤)
im.resize((1600, 900), Image.LANCZOS).save('public/assets/bg-town.webp', 'WEBP', quality=86, method=6)
PY
```

- 결과물: `public/assets/bg-*.webp` 8종, 1600×900, 110~235KB (모바일에서도 1MB 이하).
- 원본: `docs/art/bg-*-raw.png` (1672×941).
- 검증: `test/smoke.js`의 `[37] v38 — 배경 화풍 통일` 블록이 WebP 헤더에서 **실제 1600×900**인지, 파일이 60~420KB인지, 맵 8곳의 `bgArt` 매핑과 `docs/art` 원본 존재까지 확인합니다.

## 5. 해안(`bg-coast`) 신규

`MAPS.coast`에는 `bgArt: 'coast'`가 있었지만 원화가 없어 절차적 바다(`drawCoastBackground`)로 그려지고 있었습니다.
v38에서 `bg-coast.webp`를 추가해 **해안도 같은 화풍**으로 통일했습니다. `drawGround`의 `drawCoastGround`는 그대로 남아 지면 띠(모래·자갈)를 그립니다.
`shipwreck`(난파선)은 밤 전용 보스 맵이라 절차적 바다를 유지합니다.
