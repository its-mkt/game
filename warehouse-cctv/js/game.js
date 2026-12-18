/* 창고 CCTV 의 수사 순서. 추첨 결과(common/draw.js)를 받아 생김새와 단서를 만든다. DOM 을 쓰지 않는다. */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const { shuffle, randomInt } = isNode ? require('../../common/draw.js') : root.ItsDraw;

  /* 생김새 항목과 종류 수. 어떤 항목이 단서가 될지는 판마다 다르다 */
  const TRAITS = { hair: 4, top: 5, glasses: 2, badge: 2, cup: 2 };

  /* 얼굴이 나오기 직전에 화면이 끊겼다가 다시 뒷모습으로 돌아가는 횟수: 0번 50%, 1번 35%, 2번 15% */
  function pickCuts() {
    const r = randomInt(20);
    return r < 10 ? 0 : r < 17 ? 1 : 2;
  }

  /*
   * 범인은 이미 정해져 있고 단서는 거기에 맞춰 만든다.
   * 마지막까지 남는 사람(finalists)은 모든 단서에 똑같이 맞으므로 얼굴이 나오기 전에는 구분할 수 없다
   */
  function buildCase(names, result) {
    const decoys = shuffle(result.safe).slice(0, 1 + randomInt(2));
    const finalists = shuffle([...result.payers, ...decoys]);
    const rest = shuffle(names.filter((n) => !finalists.includes(n)));
    const size = names.length <= 3 ? 2 : names.length < 10 ? 3 : 4;
    const keys = shuffle(Object.keys(TRAITS)).slice(0, size);
    const culprit = Object.fromEntries(keys.map((k) => [k, randomInt(TRAITS[k])]));

    /* 풀려나는 차례를 고르게 나눈다 */
    const order = shuffle(keys.map((_, i) => i));
    const outAt = new Map(rest.map((name, i) => [name, order[i % size]]));
    const looks = {};
    names.forEach((name) => {
      const look = { tint: randomInt(4) };
      Object.keys(TRAITS).forEach((k) => { look[k] = randomInt(TRAITS[k]); });
      const out = outAt.has(name) ? outAt.get(name) : size;
      keys.forEach((k, i) => {
        if (i < out) look[k] = culprit[k];
        else if (i === out) look[k] = (culprit[k] + 1 + randomInt(TRAITS[k] - 1)) % TRAITS[k];
      });
      looks[name] = look;
    });
    const clues = keys.map((key, i) => ({ key, value: culprit[key], out: rest.filter((n) => outAt.get(n) === i) }));

    /*
     * 가끔 알리바이로 풀려난 사람이 마지막 단서 직전에 다시 불려 온다.
     * 그때까지 단서에 맞는 사람 중에서 고르므로 범인일 수도 아닐 수도 있다
     */
    const matching = names.filter((n) => !outAt.has(n) || outAt.get(n) === size - 1);
    const alibi = size > 2 && matching.length > 2 && randomInt(5) < 2 ? shuffle(matching)[0] : null;

    /*
     * 근태 확인: 연차·출장 등으로 자리에 없었다는 사람. 매 판 최소 1명(참가자의 20%, 올림)에서 최대 40%(내림) 사이.
     * 기록이 맞아 풀려나는 사람은 어차피 단서로 풀려날 사람 중에서만 고르고,
     * 기록이 틀린 사람은 누구나 될 수 있다. 그래서 주장했다는 것만으로는 힌트가 되지 않는다
     */
    const used = new Set(alibi ? [alibi] : []);
    const absences = [];
    const least = Math.max(1, Math.ceil(names.length * 0.2));
    const most = Math.max(least, Math.floor(names.length * 0.4));
    for (let k = least + randomInt(most - least + 1); k > 0; k--) {
      const pool = rest.filter((n) => !used.has(n));
      const ok = pool.length > 0 && randomInt(5) < 3;
      const name = shuffle(ok ? pool : names.filter((n) => !used.has(n)))[0];
      if (!name) break;
      used.add(name);
      absences.push({ name, ok, kind: randomInt(4) });
    }
    absences.filter((a) => a.ok).forEach((a) => clues.forEach((c) => { c.out = c.out.filter((n) => n !== a.name); }));

    return {
      looks, clues, finalists, alibi, absences,
      passerby: randomInt(5) < 2, // 워크스테이션 앞에 멈췄다가 그냥 가는 사람
      rounds: shuffle(result.payers).map((name, i) => ({ name, cuts: i ? Math.min(1, pickCuts()) : pickCuts() }))
    };
  }

  if (isNode) module.exports = { buildCase, TRAITS };
  else root.SnackGame = { buildCase };
})(globalThis);
