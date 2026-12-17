/* 전화 돌리기의 통화 경로. 누가 마지막에 받는지는 추첨(common/draw.js)에서 이미 정해졌다. */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const { shuffle, randomInt } = isNode ? require('../../common/draw.js') : root.ItsDraw;

  /* 물주 한 명마다 전화 한 통. path 는 전화를 받은 순서, crises 는 고비가 오는 자리(마지막 고비에서 터진다) */
  function buildCalls(names, result) {
    let active = names.slice();
    return shuffle(result.payers).map((payer) => {
      const parts = 1 + randomInt(3);
      const crises = [];
      let length = 0;
      for (let i = 0; i < parts; i++) {
        length += 4 + randomInt(4);
        crises.push(length - 1);
      }
      /* 터지는 사람부터 거꾸로 무작위로 걸어간다. 앞부분만 보고는 누가 걸릴지 알 수 없다 */
      const path = [payer];
      while (path.length < length) path.unshift(shuffle(active.filter((n) => n !== path[0]))[0]);
      active = active.filter((n) => n !== payer);
      return { payer, path, crises };
    });
  }

  if (isNode) module.exports = { buildCalls };
  else root.PhoneGame = { buildCalls };
})(globalThis);
