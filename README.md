# its-game

커피 내기용 사내 웹게임 모음. 모두 실력과 상관없이 운으로만 정해진다. React + TypeScript + SCSS, Vite 빌드, yarn.

| 번호 | 폴더 | 게임 |
|---|---|---|
| 1 | `ceo-talk` | 대표님 면담 |
| 2 | `warehouse-cctv` | 창고 CCTV (창고에서 사라진 AI 워크스테이션을 가져간 범인 찾기) |
| 3 | `ransomware` | 랜섬웨어 해체 (직접 뽑음, 숨겨 둔 함정 케이블을 뽑은 사람이 물주) |
| 4 | `chip-drop` | 칩 낙하 |
| 5 | `cart-race` | 구르마 레이스 |
| 6 | `phone-relay` | 전화 돌리기 |

- 실행: `yarn` 후 `yarn dev` (http://localhost:8000/) 또는 `start-local.cmd`
- 검사: `yarn test` (게임 규칙이 추첨 결과를 지키는지 인원·물주 수 조합마다 반복 확인), `yarn typecheck`
- 빌드: `yarn build` → `dist/`
- 공개 주소: https://its.itket.com/game/ (`main` 에 push 하면 `.github/workflows/deploy.yml` 이 검사·빌드 후 GitHub Pages 에 올린다). 저장소 이름이 `its-mkt/game` 이어야 이 경로로 열리므로 빌드는 상대 경로(`base: './'`)로 한다

## 구조

- `index.html`, `<게임>/index.html`: 페이지 입구 (Vite). 주소를 예전과 같게 유지한다
- `src/home`: 게임 선택 화면
- `src/common/games.ts` 게임 목록, `draw.ts` 추첨, `thrill.ts` 심장 박동·충격·효과음, `bgm.ts` 배경음악 (음원 파일 없이 `ui.heart()` 박동 수에 맞춰 빨라지고 악기가 늘어남. 둘 다 결과에 관여하지 않음)
- `src/shell`: 공통 틀 — 헤더(`Bar`), 명단·물주 수·중계 화면·견적서(`Shell`), 저장(`store`)
- `src/games/<게임>/`: `logic.ts` 결과에 맞춘 진행 순서(DOM 없음), `scene.ts` 연출(GSAP), `Room.tsx` 무대, `style.scss`, `main.tsx` 입구
- `public/`: 썸네일, 옛 주소 넘김(`server-survival` → `chip-drop`)

연출(`scene.ts`)과 규칙(`logic.ts`)은 HTML 시안에서 그대로 옮겨 와 화면 요소를 직접 다룬다. 맨 위 `// @ts-nocheck` 를 지우며 하나씩 타입을 붙여 나간다.

## 게임 추가

1. `src/games/<id>/` 에 `logic.ts`, `scene.ts`(설정 항목은 `src/shell/types.ts`), `Room.tsx`, `style.scss`, `main.tsx` 를 둔다
2. `<id>/index.html` 입구와 `public/<id>/thumb.svg` 를 둔다
3. `src/common/games.ts` 와 `vite.config.ts` 의 `GAME_IDS` 에 한 줄씩 추가한다

## 지킬 것

- 결과는 시작할 때 `draw()` 로 정하고, 연출이 결과를 바꾸거나 미리 알려 주지 않는다. 직접 고르는 게임(`live`)은 함정 자리를 시작할 때 정하고 바꾸지 않는다
- 공개 주소로 나갈 수 있으니 직원 이름을 코드에 넣지 않는다. 명단은 각자 브라우저(localStorage)에만 저장된다
- 글꼴 Galmuri 는 SIL OFL (`src/assets/fonts/LICENSE.txt`)
