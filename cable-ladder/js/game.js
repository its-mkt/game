/* 랜선 사다리의 배선. 추첨 결과(common/draw.js)를 받아 꼬임과 포트를 만든다. DOM 을 쓰지 않는다. */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const { shuffle, randomInt } = isNode ? require('../../common/draw.js') : root.ItsDraw;

  /*
   * rows[r] = 그 줄에서 서로 자리를 바꾸는 왼쪽 칸 번호들. 이웃한 꼬임은 겹치지 않는다.
   * 배선은 무작위로 만들고, 각 선이 실제로 닿은 포트에 추첨 결과를 붙인다.
   * 그래서 화면의 선을 손으로 따라가도 결과와 맞는다.
   */
  function buildLadder(names, result) {
    const n = names.length;
    const rowCount = Math.max(8, Math.min(15, n + 3));
    const rows = [];
    const crossed = new Set();
    for (let r = 0; r < rowCount; r++) {
      const row = [];
      for (let c = randomInt(2); c < n - 1; c++) {
        if (randomInt(100) < 52) { row.push(c); crossed.add(c); c++; }
      }
      rows.push(row);
    }
    /* 한 번도 꼬이지 않은 이웃 사이에는 꼬임을 하나 넣어 준다 (보기용) */
    for (let c = 0; c < n - 1; c++) {
      if (crossed.has(c)) continue;
      const r = randomInt(rowCount);
      rows[r] = rows[r].filter((x) => Math.abs(x - c) > 1).concat(c);
    }

    const track = {};
    names.forEach((name, start) => {
      let at = start;
      track[name] = [at];
      rows.forEach((row) => {
        if (row.includes(at)) at += 1;
        else if (row.includes(at - 1)) at -= 1;
        track[name].push(at);
      });
    });
    return {
      rows,
      track,
      port: (name) => track[name][rowCount],
      early: result.safe.slice(0, -1),
      survivor: result.safe[result.safe.length - 1]
    };
  }

  if (isNode) module.exports = { buildLadder };
  else root.LadderGame = { buildLadder, shuffle };
})(globalThis);
