/*
 * 랜섬웨어 해체의 규칙. 다른 게임과 달리 사람이 아니라 함정 케이블을 먼저 숨겨 두고, 그걸 뽑은 사람이 물주가 된다.
 * 함정 자리와 차례가 모두 무작위라서 누구나 확률이 같다. round 는 그대로 저장할 수 있는 값이다.
 */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const { shuffle } = isNode ? require('../../common/draw.js') : root.ItsDraw;

  function start(names, payerCount) {
    if (names.length < 2) throw new Error('2명 이상 필요');
    if (payerCount < 1 || payerCount >= names.length) throw new Error('물주 수가 올바르지 않음');
    return { order: shuffle(names), traps: shuffle(names.map((_, i) => i)).slice(0, payerCount), pulled: [] };
  }

  const free = (round) => round.order.map((_, i) => i).filter((i) => !round.pulled.includes(i));
  const now = (round) => round.order[round.pulled.length];
  /* 아직 안 뽑힌 함정 수 */
  const left = (round) => round.traps.filter((i) => !round.pulled.includes(i)).length;

  function pull(round, cable) {
    if (!left(round) || !free(round).includes(cable)) return null;
    const name = now(round);
    round.pulled.push(cable);
    return { name, trapped: round.traps.includes(cable), finished: left(round) === 0 };
  }

  /* 건너뛰거나 새로고침하면 남은 사람이 무작위로 뽑은 것으로 마무리한다 */
  function settle(round) {
    while (left(round)) pull(round, shuffle(free(round))[0]);
    return round.order.filter((_, i) => round.traps.includes(round.pulled[i]));
  }

  const api = { start, free, now, left, pull, settle };
  if (isNode) module.exports = api;
  else root.RansomGame = api;
})(globalThis);
