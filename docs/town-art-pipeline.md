# 단풍마을 건물 원화 파이프라인

단풍마을이 휑해 보이지 않도록, 마리·덕팔·모닥불 위치에 맞춘 라테일풍 건물 3종을 생성해 배경 레이어에 얹습니다.

## 1. 생성 (ChatGPT `6 Luna` · 추론 `Max`)

- 대화: NPC·몬스터·펫 시트를 만든 같은 대화(https://chatgpt.com/local/6b126fe9-0478-83e8-8efa-bf1cf8cbc0b9)에서 화풍을 이어받아 생성.
- 요청: "마을 건물 오브젝트 3개를 한 장에", 2D 횡스크롤 파사드, 라테일풍 SD, 따뜻한 가을 팔레트, `#FF00FF` 단색 배경, 글자·그림자 없음.
- 결과물: 2172×724 RGB, 세 건물이 좌→우로 분리된 한 장.

| 오브젝트 | 설명 | 원본 위치 |
| --- | --- | --- |
| 치유사의 오두막 | 이끼 낀 초록 지붕, 크림 회벽, 둥근 나무 문, 허브 다발·약초 화분 | 왼쪽 |
| 덕팔의 잡화·대장간 | 카운터 창·줄무늬 차양·그림 간판, 자루·통·모루·용광로 | 가운데 |
| 모닥불 광장 아치 | 나무 기둥 두 개, 매달린 단풍 등불, 깃발 | 오른쪽 |

원본은 `docs/art/town-buildings-raw.png`에 보관합니다.

## 2. 후처리 (`tools/slice_town_sheet.py`)

```bash
python3 tools/slice_town_sheet.py docs/art/town-buildings-raw.png \
  --out-dir public/assets \
  --names town-healer-hut,town-shop,town-arch \
  --heights 205,200,190 \
  --preview docs/art/town-buildings-preview.png
```

1. **마젠타 키잉** — `min(R,B) - G`가 90 이상인 픽셀을 투명으로. 25~90 구간은 알파를 깎고 마젠타 기운을 덜어내 경계 번짐을 제거합니다.
2. **빈 열 검출** — 14px 이상 비는 열을 기준으로 개체를 분리하고 bbox로 자릅니다.
3. **리샘플** — 목표 높이(오두막 205 · 가게 200 · 아치 190px)로 LANCZOS 축소.

| 파일 | 크기 | 게임 배치 |
| --- | --- | --- |
| `public/assets/town-healer-hut.png` | 240×205 | 마리(x=470) 뒤, 발밑 y=456 |
| `public/assets/town-shop.png` | 302×200 | 덕팔(x=742) 뒤 |
| `public/assets/town-arch.png` | 201×190 | 모닥불(x=940) 광장 아치 |

검수 이미지: `docs/art/town-buildings-preview.png`(체크무늬 위 3종).

## 3. 인게임 배치 원칙

- 배경 원화(`bg-town.webp`) **앞**, 지형·소품·NPC·캐릭터 **뒤**에 그려 캐릭터 가독성을 해치지 않습니다.
- 건물 발밑을 `groundY + 4`에 맞춰 잔디에 자연스럽게 접지시키고, NPC는 건물 앞에 서게 합니다.
- 시트 로드 전·실패 시에도 마을이 비지 않도록 절차적 폴백(간단한 지붕 실루엣)을 그립니다.
- 마을 업그레이드 단계(1→3)에 따라 건물·광장에 현수막·화분·등불·깃발 장식이 절차적으로 추가됩니다.
