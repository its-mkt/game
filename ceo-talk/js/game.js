/* 대표님 면담의 동선. 추첨 결과(common/draw.js)를 받아 순회 순서를 만든다. DOM 을 쓰지 않는다. */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const { shuffle, randomInt } = isNode ? require('../../common/draw.js') : root.ItsDraw;

  /* 순회 순서와 "부르는 척"하는 상대는 결과와 무관하게 무작위다. 면담자도 똑같이 걸릴 수 있다 */
  function buildTour(names, result) {
    return {
      visits: shuffle(names),
      decoy: names[randomInt(names.length)],
      calls: shuffle(result.payers)
    };
  }

  if (isNode) module.exports = { buildTour };
  else root.TalkGame = { buildTour };
})(globalThis);
