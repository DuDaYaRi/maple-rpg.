# 라테일풍 몬스터·보스 스프라이트 파이프라인 (일반 7종 · 보스 3종)

주인공 유준·NPC 마리/덕팔 시트와 같은 라테일풍 화풍으로 만든 몬스터·보스 4프레임
대기(idle) 스프라이트 시트의 제작 과정과 재생성 방법.

## 결과물

| 파일 | 엔티티 | 시트 크기 | 셀 | 게임 0.5배 높이 |
| --- | --- | --- | --- | --- |
| `public/assets/mob-slime-latale-sheet.png` | 초록 슬라임 | 380×63 | 95×63 | 31px |
| `public/assets/mob-mushroom-latale-sheet.png` | 주황버섯 | 392×97 | 98×97 | 48px |
| `public/assets/mob-pig-latale-sheet.png` | 리본돼지 | 412×80 | 103×80 | 40px |
| `public/assets/mob-star_sprite-latale-sheet.png` | 별빛 정령 | 268×100 | 67×100 | 50px(부유 14px 포함) |
| `public/assets/mob-crystal_golem-latale-sheet.png` | 수정 골렘 | 556×125 | 139×125 | 62px |
| `public/assets/mob-mist_crab-latale-sheet.png` | 안개 소라게 | 424×77 | 106×77 | 38px |
| `public/assets/mob-wraith_sailor-latale-sheet.png` | 망령 선원 | 420×132 | 105×132 | 66px(부유 10px 포함) |
| `public/assets/mob-boss-latale-sheet.png` | 킹슬라임 | 808×189 | 202×189 | 94px |
| `public/assets/mob-boss2-latale-sheet.png` | 별빛 수호자 아르카 **(v37 재디자인)** | 880×235 | 220×235 | 225×241(게임, 배율 2.05) |
| `public/assets/mob-boss3-latale-sheet.png` | 유령 선장 루카 | 804×260 | 201×260 | 130px(부유 16px 포함) |
| `public/assets/mob-cloud_spirit-latale-sheet.png` | 구름 정령 | 580×106 | 145×106 | 40px(부유 14px 포함) |
| `public/assets/mob-sky_knight-latale-sheet.png` | 하늘 기사 | 348×102 | 87×102 | 51px |
| `public/assets/mob-clock_doll-latale-sheet.png` | 태엽 인형 | 320×116 | 80×116 | 58px |
| `public/assets/mob-clock_guard-latale-sheet.png` | 시계탑 수호병 | 400×139 | 100×139 | 70px |
| `public/assets/mob-boss4-latale-sheet.png` | 시간의 수호자 크로노스 | 852×254 | 213×254 | 116px(부유 18px 포함) |

- 전부 **1행 × 4열**(대기/이동 느낌 루프), 오른쪽 보기. 왼쪽은 렌더러에서 `scale(-1,1)`.
- 기준점 = **셀 하단 가로 중앙**(`anchor = [cellW/2, cellH - pad]`). 세부 값은 `docs/art/mob-*-sheet.json`.
- 유준(0.5배 93px) 대비: 슬라임·버섯·소라게는 작고 귀엽게, 킹슬라임 94px·아르카 121px·루카 130px로 보스 위압감.
- 정렬 검수: `docs/art/mob-*-alignment-check.png`, 키 비교: `docs/art/mob-scale-compare.png`
- 원본(ChatGPT 생성, 마젠타 배경, 2172×724): `docs/art/mob-*-latale-raw.png`

## 만드는 순서

1. ChatGPT(`6 Luna` · 추론 `Max`) 이미지 생성으로 1행×4열 시트를 만든다.
   유준·마리·덕팔 시트와 **같은 화풍·선 굵기·채색감**을 명시하고, 프레임별 자세
   (1 기본 / 2 위로 들썩 / 3 기본 / 4 눌림), 가로 중앙·발밑 기준선, 마젠타(#FF00FF)
   단색 배경, 칸당 약 256~320px을 적는다. 같은 대화에서 앞 시트를 참조시켜 화풍을 고정한다.
2. 원본을 `docs/art/mob-{type}-latale-raw.png`로 보관한다.
3. 변환:

```bash
python3 tools/slice_mob_sheet.py docs/art/mob-slime-latale-raw.png \
        public/assets/mob-slime-latale-sheet.png /tmp/slime.gif --body=52 --lift=0
```

| type | `--body` | `--lift` |
| --- | --- | --- |
| slime | 52 | 0 |
| mushroom | 84 | 0 |
| pig | 72 | 0 |
| star_sprite | 80 | 14 |
| crystal_golem | 116 | 0 |
| mist_crab | 68 | 0 |
| wraith_sailor | 116 | 10 |
| boss | 172 | 0 |
| boss2 (v37) | 216 | 0 |
| boss3 | 236 | 16 |
| cloud_spirit | 76 | 26 |
| sky_knight | 98 | 0 |
| clock_doll | 110 | 0 |
| clock_guard | 130 | 0 |
| boss4 | 216 | 36 |

`--body`는 기준(1번) 프레임의 높이(셀 픽셀)이고, `--lift`는 부유형 몬스터의 셀 바닥
여백(=게임에서 땅에서 뜨는 높이의 2배)이다. 게임에서는 모두 **0.5배**로 그린다.

4. `*-alignment-check.png`(2배 격자·기준선)와 `*-preview.gif`를 확인하고,
   `tools/preview_mob_scale.py`로 유준과 나란히 세워 키를 확인한다.
   결과 JSON의 `feetFinal` 분산이 0이어야 한다(세로 떨림 없음).

## 변환 스크립트가 하는 일 (`tools/slice_mob_sheet.py`)

1. 마젠타 키잉 + 프린지 제거. 테두리에 붙은 1px 잡티(모서리 안티에일리어싱)는 제거.
2. 알파 열 투영으로 빈 열을 찾아 프레임(열) 경계를 스스로 잡는다(균등 분할 아님).
3. 프레임별 **면적 기준 배율**(`sqrt(면적비)`)로 시각 크기를 맞춰 스쿼시/스트레치 연출을 살린다.
4. bbox 가로 중앙을 셀 중앙에, bbox 아래를 공통 기준선(셀 바닥 − `--lift`)에 맞춘다.
   리샘플 후 남는 1px 차이까지 정수 시프트로 없애 재생 시 떨림이 0.
5. 균일 셀 PNG + 검수 격자 + GIF + 기준점 JSON.

## v37 변경

- **일반 몬스터 11종 1.5배** — `MOB_SHEET_CONFIG[type].scale = 1.5`(보스 4종 제외). 시트를 다시 굽지 않고 렌더 배율만 키우며, 히트박스(`MONSTER_TYPES.w/h`)도 1.5배로 맞췄다. 발밑 기준점은 그대로.
- **아르카(boss2) 재디자인** — 220×235 셀(기준점 110,199), 배율 2.05. 후드·금장식·별 후광·별 지팡이의 별빛 수호자로 다시 그리고 컷인(`cutin-arka.webp`)도 같은 캐릭터로 교체했다. 원본 `docs/art/mob-boss2-latale-raw.png`, 컷인 원본 `docs/art/cutin-arka-raw.png`.

## 렌더러 연결 방식 (public/js/art.js)

- `MobSheet` 로더가 15종 시트를 미리 받아 두고, 준비되면 `Art.drawMonster`가
  시트 프레임(4프레임 8fps 내외)을 0.5배로 그린다(기준점 = 발밑 중앙, `facing` 반전).
- 시트가 없거나 로드에 실패하면 기존 절차적 도트 렌더러로 자동 폴백하고,
  시트 경로에서는 절차적 그리기 비용을 건너뛴다.
- 피격 깜빡임·사망 스쿼시·보스 격노/진정(`calmReady`/`calmed`) 색·광채 연출은
  `ctx.globalAlpha`·합성으로 얹어 시트 위에서도 유지한다.
