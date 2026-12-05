# 라테일풍 플레이어 스프라이트 파이프라인

주인공 유준의 라테일(LaTale)풍 고해상도 SD 스프라이트 시트를 만든 과정과 재생성 방법.

## 결과물

| 파일 | 설명 |
| --- | --- |
| `public/assets/player-latale-sheet.png` | 게임에 실제로 쓰는 시트(전사·초보자). 5열 × 4행(850×744), 셀 170×186, 기준점 (79.83, 173.22) |
| `public/assets/player-latale-archer-sheet.png` | 궁수 시트. 5열 × 4행(850×744), 셀 170×186, 기준점 (72.84, 175.29) |
| `public/assets/player-latale-mage-sheet.png` | 마법사 시트. 5열 × 4행(1070×744), 셀 **214**×186, 기준점 (73.70, 175.22) |
| `docs/art/player-latale-raw.webp` · `player-latale-archer-raw.png` · `player-latale-mage-raw.png` | ChatGPT가 만든 원본(마젠타 배경) |
| `docs/art/player-latale-*-alignment-check.png` | 정렬 검수용 격자·기준선 이미지 |
| `tools/slice_sheet.py` | 원본 → 게임용 시트 변환 스크립트 |

## 시트 사양

- 5열(idle / run / jump / attack 4행) × 4행
- 셀 170×186(마법사만 214×186), 캐릭터 몸 높이 약 168px (게임에서는 0.5배로 그려 약 84px)
- 기준점 — 시트마다 다르다(`PLAYER_SHEET_CONFIG`): 전사 (79.83, 173.22) / 궁수 (72.84, 175.29) / 마법사 (73.70, 175.22)
- 오른쪽을 바라보는 방향으로 제작(왼쪽은 `ctx.scale(-1, 1)`로 반전)
- 마법사 셀 폭을 214로 둔 이유: 공격 행 에너지볼트가 오른쪽으로 길게 뻗어 170으로 압축하면 캐릭터가 가로로 찌그러진다. 세로 배율(186/타일 높이)은 세 시트가 같아 캐릭터 키는 동일하다.

## 만드는 순서

1. ChatGPT(`6 Luna · Max`) 이미지 생성으로 마젠타(#FF00FF) 단색 배경의 4행 × 5열
   스프라이트 시트를 만든다. 프롬프트에 캐릭터 특징(청록 모험가 모자 + 빨간 단풍잎,
   초록 튜닉, 크림 칼라, 남색 바지, 갈색 부츠)과 행별 동작을 적는다. 무기는 직업별로
   은색 롱소드 / 나무 장궁 / 별빛 수정 스태프.
   궁수·마법사 시트는 기존 시트에서 잘라 낸 idle 프레임을 기준 이미지로 첨부하면
   같은 캐릭터로 나온다(공격 행에 시위 당김→화살 발사 / 볼트 생성→발사).
2. 받은 원본을 `docs/art/player-latale-raw.webp`로 보관한다.
3. 변환:

```bash
pip install pillow numpy opencv-python-headless   # 최초 1회
python3 tools/slice_sheet.py docs/art/player-latale-raw.webp \
        /tmp/sheet.png /tmp/preview.gif 170 186
```

4. `/tmp/sheet.png`와 `-grid.png`(정렬 검수 이미지)를 확인하고 `public/assets/`에 넣는다.
   스크립트가 출력하는 행별 `scale` 값이 1.00±0.05 안에 들어오면 머리 크기가 균일하다는 뜻이다.

## 변환 스크립트가 하는 일

1. 마젠타 키잉: G 채널이 R·B보다 낮은 정도로 알파를 만들고, 반투명 가장자리는
   마젠타 성분을 빼서 색 번짐(프린지)을 없앤다.
2. 연결요소 분석으로 20프레임을 분리한다(칸 경계에 걸친 검·이펙트가 옆 프레임으로
   새지 않게, 작은 잡음은 버린다).
3. 모자/머리 실루엣을 멀티스케일 템플릿 매칭해 프레임마다 머리 크기와 위치를 통일한다.
   → 재생할 때 캐릭터가 덜덜 떨리지 않는다.
4. 균일 셀로 합성하고, 검수용 격자 이미지와 GIF 미리보기, 발밑 기준점을 만든다.

## 프레임 매핑

| 행 | 상태 | 비고 |
| --- | --- | --- |
| 0 idle | 정지 | 5프레임, 초당 약 7프레임 순환 |
| 1 run | 이동 | 5프레임, `walkPhase`로 순환 |
| 2 jump | 공중 | 1=상승, 2=정점, 3=하강, 4=급강하 (0=도약 웅크리기, 착지 연출용 예약) |
| 3 attack | 공격 | 5프레임, 공격 진행도에 매핑 |

사다리(등반)는 **전용 등반 시트**(`assets/player-climb*-sheet.png`, 1행×4열 뒷모습)를 쓴다. 아래 「등반 시트」 참고.

## 다음에 할 일

- 장비(모자·무기) 외형을 시트에 반영하거나 장비별 시트를 만든다.
- 사다리 등반·기타 연주 전용 프레임 추가.
- 2차 시안에서 그림자·발밑 접지 연출 다듬기.

## 등반(로프/사다리) 시트 — v37

| 파일 | 직업 | 셀 |
| --- | --- | --- |
| `assets/player-climb-sheet.png` | 전사(초보자·나이트·팔라딘) | 190×210 ×4프레임 |
| `assets/player-climb-archer-sheet.png` | 궁수(레인저·보우마스터) | 190×210 ×4프레임 |
| `assets/player-climb-mage-sheet.png` | 마법사(위자드·아크메이지) | 190×210 ×4프레임 |

- 뒷모습에서 손이 로프를 번갈아 잡고 발이 사다리를 딛는 4프레임. 기준점 `(95, 202)` = 발밑.
- 원본: `docs/art/player-climb-raw.png` · `player-climb-archer-raw.png` · `player-climb-mage-raw.png` (마젠타 배경 1행×4열, 기존 시트를 참조 이미지로 첨부해 같은 캐릭터로 생성).
- 변환: `python3 tools/slice_climb_sheet.py docs/art/player-climb-raw.png public/assets/player-climb-sheet.png --cell-w 190 --cell-h 210 --anchor-y 202 --body 172 --preview /tmp/climb.gif`
  - 마젠타 키잉 → 알파 열 투영으로 4프레임 분리 → 프레임별 **머리(모자) 무게중심**을 셀 가로 중앙에, **발밑**을 공통 기준선에 정렬. 세 프레임 배율이 같아 재생할 때 키가 변하지 않는다.
- 재생: `Art.climbFrame(p)`가 `walkPhase`로 프레임을 고르고(0→1→2→3), `ClimbSheet`가 준비되지 않았으면 기존 절차적 등반 렌더러로 폴백한다.

## 현재 구현 상태와 알려진 한계

- 렌더러: `Art.drawPlayer`가 직업에 맞는 시트(`PlayerSheet.forJob`)를 쓰고, 없으면 기본 시트,
  그것도 없으면(로딩 전·실패) 기존 절차적 도트를 그린다. 시트 경로에서는 `sd_player()`를
  아예 호출하지 않는다(매 프레임 비용 절감).
- idle 행은 발바닥(부츠 바닥)을 같은 선에 맞춰 흔들림을 없앴고, 나머지 행은 머리(모자) 기준으로
  맞춰 크기·위치가 프레임마다 튀지 않게 했다.
- 이름표는 시트일 때 12px 위로 올린다(`Art.playerTagLift()`).
- 강화 +5 이상 무기 광채는 프레임별 검날 위치 표(`PLAYER_SHEET_BLADE`)를 따라간다.
- 아직 반영 안 된 것: 장비(모자·무기) 외형, 기타 연주 포즈(기타만 오버레이로 겹침),
  스킬 전용 포즈(공격 3행 재사용). 사다리 등반은 v37에서 전용 뒷모습 시트로 교체됨.
