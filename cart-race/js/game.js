/* 구르마 레이스의 주행 계획. 추첨 결과(common/draw.js)를 받아 구르마별 위치를 만든다. DOM 을 쓰지 않는다. */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const { shuffle, randomInt } = isNode ? require('../../common/draw.js') : root.ItsDraw;

  const LAPS = 7;          // 중간 지점 수
  const LAP_SEC = 2.5;     // 중간 지점 사이 시간
  const REACH = 0.8;       // 마지막 중간 지점의 평균 위치 (1 = 도착)
  const SWING = 0.075;     // 앞뒤로 벌어지는 폭
  const SLOW = ['jam', 'navi', 'parts'];
  const FAST = ['hipass', 'shortcut', 'green'];

  /*
   * 중간 순위는 결과와 무관하게 무작위다 (초반 순위가 힌트가 되지 않게).
   * 마지막 중간 지점을 지난 뒤에만 정해진 순서대로 도착한다.
   */
  function buildRace(result) {
    const names = result.safe.concat(result.payers);
    const n = names.length;
    const track = {};
    names.forEach((name) => { track[name] = [0]; });
    for (let lap = 1; lap <= LAPS; lap++) {
      const mid = (REACH * lap) / LAPS;
      const swing = Math.min(SWING, mid * 0.45);
      shuffle(names).forEach((name, i) => {
        const spread = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
        const prev = track[name][lap - 1];
        track[name].push(Math.max(prev + 0.012, mid + spread * swing + (randomInt(100) - 50) / 10000));
      });
    }

    /* 이벤트는 실제로 많이 밀리거나 앞선 트럭에 붙는다 */
    const types = shuffle([...SLOW, ...FAST]);
    const events = types.map((type, i) => {
      const lap = i + 2;
      const fast = FAST.includes(type);
      const gain = (name) => track[name][lap] - track[name][lap - 1];
      const sorted = names.slice().sort((a, b) => (fast ? gain(b) - gain(a) : gain(a) - gain(b)));
      return { type, fast, lap, hit: sorted.slice(0, Math.max(1, Math.round(n / 4))) };
    });

    return {
      lapSec: LAP_SEC,
      laps: LAPS,
      track,
      events,
      early: result.safe.slice(0, -1),
      survivor: result.safe[result.safe.length - 1],
      finalists: shuffle([result.safe[result.safe.length - 1], ...result.payers])
    };
  }

  if (isNode) module.exports = { buildRace };
  else root.RaceGame = { buildRace };
})(globalThis);
