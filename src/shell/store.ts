/* 모든 게임이 같은 명단을 쓴다. pending 은 아직 공개하지 않은 결과 (게임별). 새로고침해도 같은 결과가 나온다 */
import type { LiveRound } from './types';

const KEY = 'its-game';

export interface Player { name: string; on: boolean }
export interface Pending {
  payers: string[];
  round?: LiveRound;
  total: number;
  no: string;
  game: number;
}
export interface SavedState {
  players: Player[];
  payers: number;
  day: string;
  games: number;
  pending: Record<string, Pending>;
}

export function load(): SavedState {
  const state: SavedState = { players: [], payers: 1, day: '', games: 0, pending: {} };
  try {
    const saved = localStorage.getItem(KEY) || localStorage.getItem('coffee-survival'); // 옛 이름으로 저장된 명단도 이어 쓴다
    Object.assign(state, JSON.parse(saved || 'null') || {});
  } catch { /* 저장값이 깨졌으면 새로 시작 */ }
  if (!state.pending || 'payers' in state.pending) state.pending = {};
  return state;
}

export function save(state: SavedState): void {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 저장이 막혀도 게임은 된다 */ }
}
