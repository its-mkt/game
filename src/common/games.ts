/* 게임 목록. 새 게임은 src/games 에 폴더를 만들고 여기에 한 줄 추가한다 (빌드 입구도 이 목록으로 만든다). 번호는 이 순서대로 붙는다. */
export interface GameInfo {
  id: string;
  name: string;
  desc: string;
}

export const GAMES: GameInfo[] = [
  { id: 'ceo-talk', name: '대표님 면담', desc: '대표실로 불려 간 사람이 삽니다' },
  { id: 'warehouse-cctv', name: '창고 CCTV', desc: '사라진 AI 워크스테이션을 가져간 범인이 삽니다' },
  { id: 'ransomware', name: '랜섬웨어 해체', desc: '함정 케이블을 뽑은 사람이 삽니다' },
  { id: 'chip-drop', name: '칩 낙하', desc: '타워를 굴러 내려와 가장 늦게 도착한 칩의 주인이 삽니다' },
  { id: 'cart-race', name: '구르마 레이스', desc: '구르마를 밀고 가장 늦게 도착한 사람이 삽니다' },
  { id: 'phone-relay', name: '전화 돌리기', desc: '고객이 폭발할 때 전화를 든 사람이 삽니다' }
];
