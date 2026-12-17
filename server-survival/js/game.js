/* 서버실 생존기의 진행 순서. 추첨 결과(common/draw.js)를 받아 장애 목록을 만든다. DOM 을 쓰지 않는다. */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const { shuffle } = isNode ? require('../../common/draw.js') : root.ItsDraw;
  const EVENT_TYPES = ['ransomware', 'blackout', 'failover', 'overheat', 'cable', 'update'];

  /* 마지막 생존자 1명은 결승에서 빠져나간다. */
  function buildScript(result) {
    const early = result.safe.slice(0, -1);
    const survivor = result.safe[result.safe.length - 1];
    const releasing = Math.min(early.length, 6);
    const count = Math.max(releasing, 3);
    const types = shuffle(EVENT_TYPES);
    const steps = [];
    let alive = result.safe.concat(result.payers);
    let used = 0;

    for (let i = 0; i < count; i++) {
      const turn = i - (count - releasing);
      let release = [];
      if (turn >= 0) {
        const end = Math.round(((turn + 1) * early.length) / releasing);
        release = early.slice(used, end);
        used = end;
      }
      const type = types[i];
      const all = type === 'blackout' || type === 'ransomware';
      /* 장애를 맞는 서버는 결과와 무관하게 고른다 (연출이 힌트가 되지 않게) */
      const hit = all ? alive.slice() : shuffle(alive).slice(0, type === 'failover' ? 1 : Math.ceil(alive.length / 2));
      steps.push({ type, hit, release });
      alive = alive.filter((p) => !release.includes(p));
    }
    return { steps, finalists: shuffle(alive), survivor };
  }

  if (isNode) module.exports = { buildScript };
  else root.SurvivalGame = { buildScript };
})(globalThis);
