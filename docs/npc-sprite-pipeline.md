# 라테일풍 NPC 스프라이트 파이프라인 (힐러 마리 · 상인 덕팔)

주인공 유준 시트(`player-latale-sheet.png`)와 같은 라테일풍 3~3.5등신 화풍으로 만든
NPC 대기(idle) 스프라이트 시트의 제작 과정과 재생성 방법.

## 결과물

| 파일 | 설명 |
| --- | --- |
| `public/assets/npc-healer-latale-sheet.png` | 힐러 마리. 1행 × 5열(470×173), 셀 94×173 |
| `public/assets/npc-shop-latale-sheet.png` | 상인 덕팔. 1행 × 5열(525×169), 셀 105×169 |
| `docs/art/npc-healer-latale-raw.png` | 마리 원본(ChatGPT 생성, 마젠타 배경, 2172×724) |
| `docs/art/npc-shop-latale-raw.png` | 덕팔 원본(ChatGPT 생성, 마젠타 배경, 2172×724) |
| `docs/art/npc-healer-alignment-check.png` | 마리 정렬 검수용 격자·발바닥 기준선 이미지 |
| `docs/art/npc-shop-alignment-check.png` | 덕팔 정렬 검수용 격자·발바닥 기준선 이미지 |
| `docs/art/npc-scale-compare.png` | 유준·마리·덕팔을 게임과 같은 0.5배로 나란히 세운 키 검수 이미지 |
| `tools/slice_npc_sheet.py` | 원본 → 게임용 시트 변환 스크립트 |
| `tools/preview_npc_scale.py` | 유준·마리·덕팔을 실제 0.5배로 나란히 붙이는 키 검수 스크립트 |

## 시트 사양

- 1행 × 5열(idle 전용), 셀 94×173(마리) / 105×169(덕팔)
- 캐릭터 키: 마리 170px, 덕팔 166px (게임에서는 0.5배 → 약 85px·83px, 유준 84px와 같은 키)
- 기준점(셀 좌표, 발밑 중앙):
  - 마리 `anchor = (40.10, 169.00)`
  - 덕팔 `anchor = (45.70, 166.00)`
- 오른쪽을 바라보는 방향으로 제작(왼쪽이 필요하면 `ctx.scale(-1, 1)`로 반전)

## 만드는 순서

1. ChatGPT(`6 Luna · Max`) 이미지 생성으로 1행 × 5열 대기 시트를 만든다.
   프롬프트에 유준 시트와 **같은 화풍·선 굵기·채색감·해상도**를 명시하고,
   캐릭터 특징(마리: 밤갈색 웨이브 머리·옆 묶음·초록 리본, 크림 로브, 세이지 그린 숲,
   허브 주머니, 나뭇가지 지팡이 / 덕팔: 새까만 곱슬머리·콧수염, 크림 셔츠, 갈색 가죽 조끼,
   금화 주머니, 손랜턴)과 칸별 정렬(발바닥 기준선·가로 중앙)을 적는다.
   배경은 마젠타(#FF00FF) 단색.
2. 받은 원본을 `docs/art/npc-*-latale-raw.png`로 보관한다.
3. 변환:

```bash
python3 tools/slice_npc_sheet.py docs/art/npc-healer-latale-raw.png \
        public/assets/npc-healer-latale-sheet.png /tmp/healer-preview.gif --body=170
python3 tools/slice_npc_sheet.py docs/art/npc-shop-latale-raw.png \
        public/assets/npc-shop-latale-sheet.png /tmp/shop-preview.gif --body=166
```

4. `*-grid.png`(정렬 검수)와 `*-preview.gif`를 확인하고, `tools/preview_npc_scale.py`로
   유준과 나란히 세워 키·화풍을 확인한다. 결과 JSON의 `feetFinal` 분산이 0이어야 한다.

## 변환 스크립트가 하는 일

1. 마젠타 키잉: G 채널이 R·B보다 낮은 정도로 알파를 만들고, 반투명 가장자리는 마젠타
   성분을 빼서 색 번짐(프린지)을 없앤다.
2. 연결요소 분석으로 큰 덩어리를 열(프레임) 단위로 묶고, 같은 프레임 근처의 작은 조각
   (지팡이 끝 빛·랜턴 불빛)을 붙인다.
3. 머리 실루엣 멀티스케일 템플릿 매칭으로 프레임마다 머리 크기·위치를 통일한다.
4. 발바닥(가장 아래 알파 행)을 공통 기준선에 맞춘다. 리샘플 후 남는 1px 차이까지
   정수 시프트로 없애 재생 시 세로 떨림이 0이 된다.
5. 균일 셀 PNG + 검수 격자 + GIF 미리보기 + 기준점 JSON을 만든다.

## 렌더러 연결 방식 (public/js/art.js)

- `NpcSheet` 로더가 두 시트를 미리 받아 두고, 준비되면 `Art.drawNpc`가 시트 프레임을
  0.5배로 그린다(기준점 = 발밑 중앙).
- 시트가 없거나 로드에 실패하면 기존 절차적 SD 도트(`sd_npc`)로 자동 폴백한다.
- 시트 경로에서는 절차적 NPC 도트 생성·캐시를 아예 건너뛴다.
- 지팡이/랜턴 빛무리와 이름표·`Space / 클릭` 상호작용 힌트 위치는 시트의 실제 키에 맞춰 보정한다.
  - 마리 지팡이 구슬 `(sx + 15, npc.y - 53)`, 덕팔 손랜턴 `(sx + 19, npc.y - 39)`
  - 이름표 `Art.npcTagLift()` = 8px, 상호작용 힌트 `Art.npcHintLift()` = 24px
    (머리 꼭대기가 `npc.y - 84` 근처라 이름표는 8px, 힌트는 이름표 위로 24px 올려 겹치지 않게 한다)
