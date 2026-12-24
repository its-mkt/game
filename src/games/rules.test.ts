/*
 * 결과 검사: 연출용 규칙이 추첨 결과를 바꾸거나 어기지 않는지 인원·물주 수 조합마다 반복해서 확인한다.
 * 확률 분포(누가 얼마나 걸리는지)는 같은 함수로 큰 횟수를 돌려 따로 볼 수 있다.
 */
import { describe, expect, it } from 'vitest';
import { draw } from '../common/draw';
import { buildTour, countEvents, minEvents } from './ceo-talk/logic';
import { buildCase } from './warehouse-cctv/logic';
import * as ransom from './ransomware/logic';
import { buildRace as buildCart } from './cart-race/logic';
import { buildCalls } from './phone-relay/logic';
import { buildRace as buildChips } from './chip-drop/logic';

const ALL = 'ABCDEFGHIJKLMNOP'.split('');
const CASES = [2, 3, 4, 5, 6, 8, 10, 16].flatMap((n) => [1, 2, 3].filter((k) => k < n).map((k) => [n, k] as const));
const RUNS = 200;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

describe.each(CASES)('%i명 중 %i명', (n, k) => {
  const names = ALL.slice(0, n);

  it('추첨: 모두 한 번씩, 물주 수 정확', () => {
    for (let i = 0; i < RUNS; i++) {
      const r = draw(names, k);
      expect(r.payers).toHaveLength(k);
      expect(new Set([...r.safe, ...r.payers]).size).toBe(n);
    }
  });

  it('1 대표님 면담: 마지막에 부른 사람이 곧 물주, 나간 사람은 물주가 아님', () => {
    for (let i = 0; i < RUNS; i++) {
      const r = draw(names, k);
      const t: Any = buildTour(names, r);
      const lasts = t.rounds.map((c: Any) => c.at(-1));
      expect(new Set(lasts.map((c: Any) => c.name))).toEqual(new Set(r.payers));
      lasts.forEach((c: Any) => expect(c.stage).toBe(0));
      t.rounds.forEach((c: Any) => c.slice(0, -1).forEach((x: Any) => expect(x.stage).toBeGreaterThanOrEqual(1)));
      const gone = [...t.leaves.filter((l: Any) => l.gone), ...t.outings.filter((o: Any) => !o.back)].map((x: Any) => x.name);
      if (t.vp) {
        const { name, when, at, round } = t.vp;
        expect(gone).not.toContain(name);
        gone.push(name);
        /* 데려간 뒤에는 말을 걸거나 부르지 않는다 */
        const later = when === 'call' ? [...t.rounds[round].slice(at + 1), ...t.rounds.slice(round + 1).flat()] : t.rounds.flat();
        later.forEach((c: Any) => expect(c.name).not.toBe(name));
        if (when === 'call') expect(at).toBeLessThan(t.rounds[round].length - 1);
        if (when === 'tour') {
          expect(at).toBeGreaterThanOrEqual(1);
          expect(at).toBeLessThanOrEqual(t.visits.length);
          expect(t.visits.slice(at)).not.toContain(name);
          expect(t.outings.map((o: Any) => o.name)).not.toContain(name);
          expect(t.leaves.filter((l: Any) => l.ok).map((l: Any) => l.name)).not.toContain(name);
        }
      }
      gone.forEach((x: string) => expect(r.payers).not.toContain(x));
      expect(n - gone.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('1 대표님 면담: 부사장님은 75%의 판에 오고, 면제될 사람이 한 명뿐이면 오지 않음', () => {
    const runs = 2000;
    let came = 0;
    const times = new Set<string>();
    for (let i = 0; i < runs; i++) {
      const { vp } = buildTour(names, draw(names, k)) as Any;
      if (vp) { came++; times.add(vp.when); }
    }
    if (n - k < 2) expect(came).toBe(0);
    /* 표준편차 1%p 의 다섯 배 넘게 벗어나면 실패 */
    else expect(Math.abs(came / runs - 0.75)).toBeLessThan(0.06);
    if (n - k >= 2) expect([...times].sort()).toEqual(['before', 'call', 'tour']);
  });

  it('1 대표님 면담: 변수가 인원의 절반(올림)만큼은 반드시 나옴', () => {
    expect([2, 3, 4, 5, 6].map(minEvents)).toEqual([1, 2, 2, 3, 3]);
    for (let i = 0; i < 1000; i++) {
      expect(countEvents(buildTour(names, draw(names, k)) as Any)).toBeGreaterThanOrEqual(minEvents(n));
    }
  });

  it('2 창고 CCTV: 물주는 모든 단서와 맞고, 풀려난 사람은 물주가 아님', () => {
    for (let i = 0; i < RUNS; i++) {
      const r = draw(names, k);
      const c: Any = buildCase(names, r);
      const keys = c.clues.map((x: Any) => x.key);
      r.payers.forEach((p) => {
        expect(c.finalists).toContain(p);
        keys.forEach((key: string, j: number) => expect(c.looks[p][key]).toBe(c.clues[j].value));
      });
      c.clues.flatMap((x: Any) => x.out).forEach((o: string) => expect(r.payers).not.toContain(o));
      c.absences.filter((a: Any) => a.ok).forEach((a: Any) => expect(r.payers).not.toContain(a.name));
    }
  });

  it('3 랜섬웨어 해체: 물주 수 정확', () => {
    for (let i = 0; i < RUNS; i++) {
      const round = ransom.start(names, k);
      expect(new Set(ransom.settle(round)).size).toBe(k);
    }
  });

  it('5 구르마 레이스: 결승 전까지 앞으로만 가고, 먼저 들어온 사람은 물주가 아님', () => {
    for (let i = 0; i < RUNS; i++) {
      const r = draw(names, k);
      const c: Any = buildCart(r);
      names.forEach((x) => {
        const tr = c.track[x];
        for (let j = 1; j < tr.length; j++) expect(tr[j]).toBeGreaterThan(tr[j - 1]);
        expect(tr.at(-1)).toBeLessThan(1);
      });
      expect(c.finalists).toHaveLength(k + 1);
      c.early.forEach((x: string) => expect(r.payers).not.toContain(x));
    }
  });

  it('6 전화 돌리기: 마지막에 전화를 든 사람이 물주', () => {
    for (let i = 0; i < RUNS; i++) {
      const r = draw(names, k);
      const calls: Any[] = buildCalls(names, r);
      expect(new Set(calls.map((c) => c.payer))).toEqual(new Set(r.payers));
      calls.forEach((c) => {
        expect(c.path.at(-1)).toBe(c.payer);
        expect(c.crises.at(-1)).toBe(c.path.length - 1);
      });
    }
  });
});

/* 칩 낙하는 경기를 물리로 끝까지 미리 돌리므로 조합을 줄여 확인한다 */
describe.each([[2, 1], [6, 2], [16, 3]] as const)('4 칩 낙하 %i명 중 %i명', (n, k) => {
  it('마지막에 도착한 칩들이 물주, 끝나는 순간은 마지막 면제자 도착', () => {
    const names = ALL.slice(0, n);
    for (let i = 0; i < 3; i++) {
      const r = draw(names, k);
      const race: Any = buildChips(names, r);
      const order = race.arrival.map((idx: number) => race.label[idx]);
      expect(new Set(order.slice(n - k))).toEqual(new Set(r.payers));
      expect(race.end).toBe(race.finish[race.arrival[n - k - 1]]);
    }
  });
});
