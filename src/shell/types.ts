import type { ComponentType, ReactNode } from 'react';

/* 게임 연출(play)이 쓰는 도구 */
export interface Ui {
  calm: boolean;
  unitOf: (name: string) => HTMLElement;
  heart: (rate: number) => void;
  hit: (strong?: boolean) => void;
  tick: () => void;
  ring: () => void;
  pop: () => void;
  /* live 게임이 진행 상황을 바꿀 때마다 부른다 */
  save: () => void;
  /* 지금 남은 사람이 걸릴 확률. 실제 확률 그대로다 */
  odds: (payers: number, left: number) => string;
  count: (text: string) => void;
  say: (title: string | null, line: string) => void;
  done: () => void;
}

/* gsap 타임라인 또는 kill() 이 있는 객체 */
export interface Running {
  kill: () => unknown;
}

export interface LiveRound {
  payers?: string[];
  [key: string]: unknown;
}

/*
 * 게임 하나의 설정. 공통 틀(명단·중계·결과)은 Shell 이 맡고, 게임은 무대(Room)·목록 한 줄(makeUnit)·연출(play)만 만든다.
 * live: 직접 고른 것이 결과가 되는 게임만 쓴다. play 는 result 대신 round 를 받아 바꾸고 ui.save() 로 저장한다.
 */
export interface GameConfig {
  id: string;
  title: string;
  lead: string;
  startLabel: string;
  emptyHint: string;
  crash: { face: string; main: string; cause: string; who: string };
  /* [data-controls] 안에 참가·삭제 버튼이 들어간다 */
  makeUnit: (name: string) => HTMLElement;
  /* 무대가 처음 그려진 뒤 한 번 부른다 (명단 화면에서도 보이는 장면을 그릴 때) */
  mount?: () => void;
  live?: { start: (names: string[], payerCount: number) => LiveRound; settle: (round: LiveRound) => string[] };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  play: (names: string[], result: any, ui: Ui) => Running;
  /* 무대. units 자리에 참가자 목록(<ol id="units">)이 들어간다 */
  Room: ComponentType<{ units: ReactNode }>;
}
