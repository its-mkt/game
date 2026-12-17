/* 대표님 면담의 동선. 추첨 결과(common/draw.js)를 받아 순회 순서를 만든다. DOM 을 쓰지 않는다. */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const { shuffle, randomInt } = isNode ? require('../../common/draw.js') : root.ItsDraw;

  /*
   * 면담자 한 명을 정하기까지 부르는 순서. 마지막만 진짜이고 앞은 불렀다가 돌려보낸다.
   * stage 는 돌려보내는 시점: 1 부른 직후, 2 걸어오는 중, 3 문 앞, 4 대표실에 들어간 뒤. 진짜는 0
   * 그 시점까지는 진짜와 똑같이 보이고, 돌려보낸 사람이 다시 불릴 수도 있다
   */
  function buildCalls(active, payer, fakes) {
    const chain = [{ name: payer, stage: 0 }];
    while (chain.length <= fakes) {
      const name = shuffle(active.filter((n) => n !== chain[0].name))[0];
      chain.unshift({ name, stage: 1 + randomInt(4) });
    }
    return chain;
  }

  /* 번복 횟수. 절반은 번복 없이 바로 확정된다: 0번 50%, 1번 25%, 2번 15%, 3번 10% */
  function pickFakes() {
    const r = randomInt(20);
    if (r < 10) return 0;
    if (r < 15) return 1;
    return r < 18 ? 2 : 3;
  }

  /* 말 거는 사람과 부르는 순서는 무작위다. 중간까지만 보고는 누가 면담자인지 알 수 없다 */
  function buildTour(names, result) {
    /* 절반(올림)에서 전원 사이. 몇 명에게 말을 걸지도 매번 다르다 */
    const least = Math.ceil(names.length / 2);
    const size = least + randomInt(names.length - least + 1);
    return {
      visits: shuffle(names).slice(0, size),
      rounds: shuffle(result.payers).map((payer, i, all) =>
        buildCalls(names.filter((n) => !all.slice(0, i).includes(n)), payer, i ? Math.min(1, pickFakes()) : pickFakes()))
    };
  }

  if (isNode) module.exports = { buildTour };
  else root.TalkGame = { buildTour };
})(globalThis);
