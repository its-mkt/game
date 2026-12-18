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
    const chain = [{ name: payer, stage: 0, phone: ring() }];
    while (chain.length <= fakes) {
      const name = shuffle(active.filter((n) => n !== chain[0].name))[0];
      const phone = ring();
      /* 전화가 온 가짜는 절반쯤 통화가 길어져 대표님이 포기한다. 진짜는 통화가 끝나면 그대로 들어간다 */
      chain.unshift({ name, stage: phone && randomInt(2) ? 1 : 1 + randomInt(4), phone });
    }
    return chain;
  }

  /* 부른 순간 그 사람에게 고객 전화가 올 확률 25%. 진짜든 가짜든 같은 확률이라 힌트가 되지 않는다 */
  const ring = () => randomInt(4) === 0;

  /* 번복 횟수. 절반은 번복 없이 바로 확정된다: 0번 50%, 1번 25%, 2번 15%, 3번 10% */
  function pickFakes() {
    const r = randomInt(20);
    if (r < 10) return 0;
    if (r < 15) return 1;
    return r < 18 ? 2 : 3;
  }

  /*
   * 반차: 대표님이 나오자마자 신청서를 내는 사람. 매 판 참가자의 30%(올림)에서 40%(내림) 사이가 낸다.
   * 한 명만 냈으면 50% 확률로 반려된다. 두 명 이상 냈으면 승인과 반려가 적어도 한 명씩 나온다(두 명이면 한 명만 반려).
   * 승인(퇴근)은 면담자가 아닌 사람 중에서만 고르고(적어도 한 명은 남긴다), 반려는 누구나 될 수 있다.
   * 그래서 가방을 챙겼다는 것만으로는 힌트가 되지 않는다
   */
  /*
   * 외근: 자리를 비우는 사람. 나가는 때는 판마다 다르다(대표님이 나오기 전, 순회 도중, 순회가 끝난 직후). 참가자의 20%(내림, 최소 1명)이고 많아도 2명.
   * 대표님이 나오기 전에 나간 사람은 50% 확률로 면담 직전에 복귀한다. 복귀하는 사람은 누구나 될 수 있고(면담자일 수도 있다),
   * 끝까지 안 돌아오는 사람은 면담자가 아닌 사람 중에서만 고른다. 면담자가 아닌 사람을 적어도 한 명은 남긴다
   */
  function pickOutings(names, result) {
    const want = Math.min(2, Math.max(1, Math.floor(names.length * 0.2)));
    const used = new Set();
    const list = [];
    for (let k = 0; k < want; k++) {
      const early = randomInt(3) === 0;
      const back = early && randomInt(2) === 0;
      const pool = back ? names.filter((n) => !used.has(n)) : result.safe.filter((n) => !used.has(n));
      const keep = result.safe.filter((n) => !used.has(n)).length;
      if (!back && keep < 2) continue;
      if (back && names.length - used.size < 3) continue;
      const name = shuffle(pool)[0];
      used.add(name);
      list.push({ name, early, back });
    }
    return list;
  }

  function pickLeaves(names, result) {
    const least = Math.ceil(names.length * 0.3);
    const size = least + randomInt(Math.max(least, Math.floor(names.length * 0.4)) - least + 1);
    const oks = Array.from({ length: size }, () => randomInt(2) === 0);
    if (size > 1 && oks.every(Boolean)) oks[randomInt(size)] = false;
    if (size > 1 && !oks.some(Boolean)) oks[randomInt(size)] = true;
    const used = new Set();
    const leaves = [];
    oks.forEach((want) => {
      const pool = result.safe.filter((n) => !used.has(n));
      const ok = want && pool.length > 1;
      const name = shuffle(ok ? pool : names.filter((n) => !used.has(n)))[0];
      if (!name) return;
      used.add(name);
      leaves.push({ name, ok });
    });
    return leaves;
  }

  /* 말 거는 사람과 부르는 순서는 무작위다. 중간까지만 보고는 누가 면담자인지 알 수 없다 */
  function buildTour(names, result) {
    const plan = pickOutings(names, result);
    const away = plan.map((o) => o.name);
    const back = plan.filter((o) => o.back).map((o) => o.name);
    const here = names.filter((n) => !away.includes(n));
    const leaves = pickLeaves(here, { ...result, safe: result.safe.filter((n) => !away.includes(n)) });
    const stay = [...here, ...back].filter((n) => !leaves.some((x) => x.ok && x.name === n));
    /* 자리에 있는 사람의 절반(올림)에서 전원 사이. 몇 명에게 말을 걸지도 매번 다르다 */
    /* 반차로 퇴근한 사람은 대표님이 돌기 전에 이미 나갔으므로 말을 걸 수 없다 */
    const seated = here.filter((n) => !leaves.some((l) => l.ok && l.name === n));
    const least = Math.ceil(seated.length / 2);
    const size = least + randomInt(seated.length - least + 1);
    const visits = shuffle(seated).slice(0, size);
    return {
      visits,
      /* when: 0 은 대표님이 나오기 전, k 는 k번째로 말을 건 직후 */
      outings: plan.map(({ name, early, back }) => ({ name, back, when: early ? 0 : 1 + randomInt(visits.length) })),
      leaves,
      rounds: shuffle(result.payers).map((payer, i, all) =>
        buildCalls(stay.filter((n) => !all.slice(0, i).includes(n)), payer, i ? Math.min(1, pickFakes()) : pickFakes()))
    };
  }

  if (isNode) module.exports = { buildTour };
  else root.TalkGame = { buildTour };
})(globalThis);
