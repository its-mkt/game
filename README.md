# its-game

커피 내기용 사내 웹게임 모음. 모두 실력과 상관없이 운으로만 정해진다. (HTML 시안, 확정 후 React 전환 예정)

| 번호 | 폴더 | 게임 |
|---|---|---|
| 1 | `ceo-talk` | 대표님 면담 |
| 2 | `warehouse-cctv` | 창고 CCTV (창고에서 사라진 AI 워크스테이션을 가져간 범인 찾기) |
| 3 | `ransomware` | 랜섬웨어 해체 (직접 뽑음, 숨겨 둔 함정 케이블을 뽑은 사람이 물주) |
| 4 | `server-survival` | 서버실 생존기 |
| 5 | `cart-race` | 구르마 레이스 |
| 6 | `phone-relay` | 전화 돌리기 |

- 실행: `start-local.cmd` (http://localhost:8000/) 또는 `index.html` 더블클릭
- 공개 주소: https://its.itket.com/game/ (`main` 에 push 하면 GitHub Pages 가 반영). GitHub 저장소 이름이 `its-mkt/game` 이어야 이 경로로 열린다. 그래서 파일 경로는 모두 상대 경로로 쓴다

## 구조

- `index.html`, `games.js`: 게임 선택 화면과 목록
- `common/draw.js`: 추첨 (`crypto.getRandomValues`, DOM 없음)
- `common/thrill.js`: 심장 박동, 충격, 효과음 (결과에 관여하지 않음)
- `common/shell.js`, `common/common.css`: 위쪽 헤더(게임 목록, 바로 가기, 소리), 명단, 물주 수, 중계 화면, 견적서 결과
- `<게임>/js/game.js`: 결과에 맞춘 진행 순서 (DOM 없음), `<게임>/js/app.js`: 연출

## 게임 추가

1. 폴더를 만들고 `index.html`, `thumb.svg`, `css/style.css`, `js/game.js`, `js/app.js` 를 둔다
2. `app.js` 에서 `ItsShell.init({...})` 을 부른다 (항목 설명은 `common/shell.js` 맨 위)
3. `games.js` 에 한 줄 추가한다

## 지킬 것

- 결과는 시작할 때 `draw()` 로 정하고, 연출이 결과를 바꾸거나 미리 알려 주지 않는다. 직접 고르는 게임(`live`)은 함정 자리를 시작할 때 정하고 바꾸지 않는다
- 공개 주소로 나갈 수 있으니 직원 이름을 코드에 넣지 않는다. 명단은 각자 브라우저(localStorage)에만 저장된다
- 글꼴 Galmuri 는 SIL OFL (`common/fonts/LICENSE.txt`)
