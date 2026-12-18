/* 모든 게임이 함께 쓰는 추첨. 화면(DOM)을 쓰지 않는다. */

export const MAX_PLAYERS = 16;

export interface DrawResult {
  /* 커피를 안 사는 사람 */
  safe: string[];
  /* 커피를 사는 사람 */
  payers: string[];
}

/* 0 이상 max 미만의 정수. 나머지 연산의 치우침이 없도록 범위를 넘는 값은 버리고 다시 뽑는다. */
export function randomInt(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do { globalThis.crypto.getRandomValues(buf); } while (buf[0] >= limit);
  return buf[0] % max;
}

export function shuffle<T>(list: readonly T[]): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* 결과는 여기서 한 번에 정해진다. 게임 연출은 이 순서를 바꾸지 못한다. */
export function draw(players: readonly string[], payerCount: number): DrawResult {
  if (players.length < 2) throw new Error('2명 이상 필요');
  if (payerCount < 1 || payerCount >= players.length) throw new Error('물주 수가 올바르지 않음');
  const order = shuffle(players);
  const cut = order.length - payerCount;
  return { safe: order.slice(0, cut), payers: order.slice(cut) };
}
