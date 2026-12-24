// @ts-nocheck -- 옮겨 온 규칙 코드. 타입은 단계적으로 붙인다
/* 대표님 면담의 동선. 추첨 결과(common/draw.ts)를 받아 순회 순서를 만든다. DOM 을 쓰지 않는다. */
import { shuffle, randomInt } from '../../common/draw';

/*
 * 면담자 한 명을 정하기까지 부르는 순서. 마지막만 진짜이고 앞은 불렀다가 돌려보낸다.
 * stage 는 돌려보내는 시점: 1 부른 직후, 2 걸어오는 중, 3 문 앞. 진짜는 0. 문 안에 들어간 사람은 다시 나오지 않는다(들어가면 당첨)
 * 그 시점까지는 진짜와 똑같이 보이고, 돌려보낸 사람이 다시 불릴 수도 있다
 * door 는 문 앞에서 생기는 일: 0 없음, 1 대표님과 대화. 진짜와 가짜에 같은 확률로 생긴다
 * 전화(phone)는 자리에 앉아 있을 때, 부른 순간에만 온다
 */
function buildCalls(active, payer, fakes) {
  const chain = [{ name: payer, stage: 0, phone: ring(), door: randomInt(2) }];
  while (chain.length <= fakes) {
    const name = shuffle(active.filter((n) => n !== chain[0].name))[0];
    const phone = ring();
    /* 전화가 온 가짜는 절반쯤 통화가 길어져 대표님이 포기한다. 진짜는 통화가 끝나면 그대로 들어간다 */
    chain.unshift({ name, stage: phone && randomInt(2) ? 1 : 1 + randomInt(3), phone, door: randomInt(2) });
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

/*
 * 반차: 대표님이 나오자마자 신청서를 내는 사람. 매 판 한 명.
 * 50% 확률로 반려된다. 승인되면 바로 나가지 않고 면담 직전에 퇴근하는데, 그때 25% 확률로 대표님에게 붙잡힌다.
 * 끝내 퇴근하는 사람은 면담자가 아닌 사람 중에서만 고르고(적어도 한 명은 남긴다),
 * 반려되거나 붙잡히는 사람은 누구나 될 수 있다. 그래서 반차를 냈다는 것만으로는 힌트가 되지 않는다
 */
function pickLeaves(names, result) {
  if (!names.length) return [];
  const ok = randomInt(2) === 0;
  let caught = ok && randomInt(4) === 0;
  const pool = result.safe;
  if (ok && !caught && pool.length < 2) caught = true;
  const name = shuffle(ok && !caught ? pool : names)[0];
  return [{ name, ok, caught, gone: ok && !caught }];
}

/*
 * 부사장님 호출: 75% 확률로 와서 한 명을 데려간다(많아도 한 명). 데려간 사람은 면담에서 빠지므로 면담자가 아닌 사람 중에서 고른다.
 * 면담자가 아닌 사람이 한 명뿐이면 데려가는 순간 결과가 드러나므로 오지 않는다
 */
function pickVp(result) {
  if (result.safe.length < 2 || randomInt(4) === 0) return null;
  return shuffle(result.safe)[0];
}

/*
 * 부사장님이 오는 때는 판마다 다르다: 순회 도중(tour, at번째로 말을 건 직후), 면담 직전(before),
 * 불렀다가 돌려보낸 직후(call, round 번째 면담의 at번째 호출 뒤). 데려간 뒤에는 그 사람이 다시 나오지 않는 때만 고른다
 */
function pickVpTime(name, visits, plan, leaves, rounds) {
  const calls = rounds.flatMap((chain, round) => chain.map((c, at) => ({ name: c.name, round, at, fake: at < chain.length - 1 })));
  const lastCall = calls.map((c) => c.name).lastIndexOf(name);
  const kinds = [];
  /* 면담자가 아니므로, 불린 적이 있다면 그 뒤에 돌려보낸 순간이 반드시 있다. 불린 적이 없으면 면담 직전도 된다 */
  const after = calls.filter((c, i) => c.fake && i >= lastCall).map(({ round, at }) => ({ when: 'call', round, at }));
  if (after.length) kinds.push(after);
  if (lastCall < 0) {
    kinds.push([{ when: 'before' }]);
    const busy = plan.some((o) => o.name === name) || leaves.some((l) => l.ok && l.name === name);
    if (!busy) kinds.push(visits.map((_, i) => ({ when: 'tour', at: i + 1 })).filter((s) => s.at > visits.indexOf(name)));
  }
  return { name, ...shuffle(shuffle(kinds)[0])[0] };
}

/* 말 거는 사람과 부르는 순서는 무작위다. 중간까지만 보고는 누가 면담자인지 알 수 없다 */
function arrange(names, result, vp) {
  /* 부사장님이 데려갈 사람은 정해져 있으므로, 외근·반차로 아주 나가는 사람은 나머지에서 고른다 */
  const free = { ...result, safe: result.safe.filter((n) => n !== vp) };
  const plan = pickOutings(names, free);
  const away = plan.map((o) => o.name);
  const back = plan.filter((o) => o.back).map((o) => o.name);
  const here = names.filter((n) => !away.includes(n));
  const leaves = pickLeaves(here, { ...free, safe: free.safe.filter((n) => !away.includes(n)) });
  const stay = [...here, ...back].filter((n) => !leaves.some((x) => x.gone && x.name === n));
  /* 자리에 있는 사람의 절반(올림)에서 전원 사이. 몇 명에게 말을 걸지도 매번 다르다 */
  const seated = here;
  const least = Math.ceil(seated.length / 2);
  const size = least + randomInt(seated.length - least + 1);
  const visits = shuffle(seated).slice(0, size);
  const rounds = shuffle(result.payers).map((payer, i, all) =>
    buildCalls(stay.filter((n) => !all.slice(0, i).includes(n)), payer, i ? Math.min(1, pickFakes()) : pickFakes()));
  return {
    visits,
    /* when: 0 은 대표님이 나오기 전, k 는 k번째로 말을 건 직후 */
    outings: plan.map(({ name, early, back }) => ({ name, back, when: early ? 0 : 1 + randomInt(visits.length) })),
    leaves,
    vp: vp && pickVpTime(vp, visits, plan, leaves, rounds),
    rounds
  };
}

/* 한 판에 나온 변수의 수: 외근·외근 복귀·반차 신청·반차 붙잡힘·부사장님 호출·고객 전화·불렀다 돌려보냄·문 앞 대화 */
function countEvents({ outings, leaves, vp, rounds }) {
  const calls = rounds.flat();
  const count = (list, test) => list.filter(test).length;
  return outings.length + count(outings, (o) => o.back)
    + leaves.length + count(leaves, (l) => l.caught)
    + (vp ? 1 : 0)
    + count(calls, (c) => c.phone) + count(calls, (c) => c.stage)
    /* 문 앞 대화는 문 앞까지 간 사람에게만 보인다 */
    + count(calls, (c) => c.door && (c.stage === 0 || c.stage === 3));
}

/* 한 판에 꼭 나와야 하는 변수의 수. 인원의 절반(올림): 2명 1번, 3~4명 2번, 5~6명 3번 */
const minEvents = (n) => Math.ceil(n / 2);

/*
 * 변수가 모자라면 동선만 다시 짠다. 추첨 결과(result)는 건드리지 않으므로 당첨 확률은 그대로다.
 * 부사장님이 올지는 한 번만 정한다(다시 뽑으면 75% 가 달라진다)
 */
function buildTour(names, result) {
  const vp = pickVp(result);
  let best = arrange(names, result, vp);
  for (let i = 0; i < 2000 && countEvents(best) < minEvents(names.length); i++) {
    const next = arrange(names, result, vp);
    if (countEvents(next) > countEvents(best)) best = next;
  }
  return best;
}

export { buildTour, countEvents, minEvents };
