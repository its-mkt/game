/* 구르마 레이스 화면. 명단·결과 화면은 common/shell.js 가 맡는다. */
(function () {
  'use strict';
  const { init, el } = window.ItsShell;
  const { buildRace } = window.RaceGame;
  const { shuffle } = window.ItsDraw;

  const EVENTS = {
    jam: { title: '엘리베이터 대기', line: (who) => `${who}, 엘리베이터가 층마다 섭니다.` },
    navi: { title: '길을 잃음', line: (who) => `${who}, 지하 주차장을 한 바퀴 더 돕니다.` },
    parts: { title: '랙 레일 두고 옴', line: (who) => `${who}, 사무실에 전화하는 중입니다.` },
    hipass: { title: '보안 게이트 통과', line: (who) => `${who}, 사원증을 찍고 그대로 지나갑니다.` },
    shortcut: { title: '지름길 발견', line: (who) => `${who}, 화물 엘리베이터를 잡았습니다.` },
    green: { title: '내리막길', line: (who) => `${who}, 구르마가 저절로 굴러갑니다.` }
  };
  const who = (list) => (list.length > 2 ? `${list[0]} 외 ${list.length - 1}대` : list.join(', '));

  /* 구르마 뒤에 올라탄 직원 (도트) */
  const RIDER = '<svg viewBox="0 0 12 20" shape-rendering="crispEdges" aria-hidden="true"><path fill="#2b2320" d="M3 0h6v2H3zM2 1h1v3H2z"/><path fill="#f0c39a" d="M3 2h6v5H3zM9 9h3v2H9z"/><path fill="#1b1b1b" d="M7 4h1v1H7z"/><path fill="#2e78b7" d="M3 7h6v7H3zM8 9h2v2H8z"/><path fill="#30343b" d="M3 14h2v6H3zM7 14h2v6H7z"/></svg>';

  function makeUnit(name) {
    const li = el('li', 'lane');
    const free = el('span', 'free', '납품 완료, 커피 면제');
    free.setAttribute('aria-hidden', 'true');
    const truck = el('div', 'truck');
    const body = el('div', 'truck-body');
    const rider = el('span', 'cab');
    rider.innerHTML = RIDER;
    body.append(rider, el('span', 'cargo', name));
    truck.append(body, el('i', 'wheel'), el('i', 'wheel'), el('i', 'wheel'));
    const controls = el('div', 'controls');
    controls.dataset.controls = '';
    li.append(free, truck, controls);
    return li;
  }

  function play(names, result, ui) {
    const race = buildRace(result);
    const { calm, unitOf, say } = ui;
    const truckOf = (name) => unitOf(name).querySelector('.truck');
    /* p: 0 = 출발선, 1 = 도착. left 와 자기 폭 비율을 함께 옮겨 화면 폭이 바뀌어도 맞는다 */
    const at = (p) => ({ left: `${p * 100}%`, xPercent: -p * 100 });
    let arrived = 0;
    const count = () => ui.count(arrived ? `도착 ${arrived}대, 남은 구르마 ${names.length - arrived}대${ui.odds(result.payers.length, names.length - arrived)}` : `납품 구르마 ${names.length}대`);
    const arrive = (name) => {
      arrived++;
      ui.tick();
      count();
      const lane = unitOf(name);
      lane.classList.add('done');
      lane.querySelector('.free').removeAttribute('aria-hidden');
      say(`${arrived}등 도착`, `${name} 커피 면제!`);
    };

    count();
    say('아이티스정보통신 출발 준비', '서버를 구르마에 실었습니다. 꼴찌가 커피를 삽니다.');
    const tl = gsap.timeline();
    gsap.set(names.map(truckOf), at(0));
    let t = 2.2;
    tl.call(() => {
      document.body.dataset.run = '1';
      say('출발', '납기는 오늘까지입니다.');
    }, null, t);

    names.forEach((name) => {
      for (let lap = 1; lap <= race.laps; lap++) {
        tl.to(truckOf(name), { ...at(race.track[name][lap]), duration: race.lapSec, ease: 'sine.inOut' }, t + (lap - 1) * race.lapSec);
      }
    });
    race.events.forEach((ev) => {
      const from = t + (ev.lap - 1) * race.lapSec;
      const lanes = ev.hit.map(unitOf);
      const cls = ev.fast ? 'fast' : 'slow';
      tl.call(() => {
        ui.heart(60 + ev.lap * 6);
        lanes.forEach((l) => l.classList.add(cls));
        say(EVENTS[ev.type].title, EVENTS[ev.type].line(who(ev.hit)));
      }, null, from + 0.05);
      tl.call(() => lanes.forEach((l) => l.classList.remove(cls)), null, from + race.lapSec);
    });
    t += race.laps * race.lapSec;

    /* 마지막 구간: 먼저 빠져나갈 차들이 차례로 도착하고, 남은 차들은 문 앞에서 엉킨다 */
    const gap = race.early.length ? Math.min(1.1, 6 / race.early.length) : 0;
    race.early.forEach((name, i) => {
      const when = 1.2 + i * gap;
      tl.to(truckOf(name), { ...at(1), duration: when, ease: 'power1.in' }, t);
      tl.call(arrive, [name], t + when);
    });
    const hold = 1.2 + Math.max(0, race.early.length - 1) * gap + 1.4;
    race.finalists.forEach((name) => tl.to(truckOf(name), { ...at(0.9), duration: hold, ease: 'power1.out' }, t));
    t += hold;
    const finalists = race.finalists;
    const size = finalists.length;
    tl.call(() => {
      document.body.dataset.phase = 'final';
      ui.hit(true);
      ui.heart(118);
      say('고객사 문은 하나', `남은 ${size}대가 문 앞에서 엉켰습니다.`);
    }, null, t);
    t += 1.8;
    /* 엎치락뒤치락: 앞서는 차는 매번 무작위로 바뀌고, 앞선 차가 시동을 꺼뜨리기도 한다 */
    const rounds = 5;
    let last = null;
    for (let k = 0; k < rounds; k++) {
      const leader = shuffle(finalists.filter((n) => n !== last))[0];
      last = leader;
      const base = 0.905 + k * 0.013;
      finalists.forEach((name) => {
        tl.to(truckOf(name), { ...at(name === leader ? base + 0.03 : base), duration: 0.8, ease: 'sine.inOut' }, t);
      });
      tl.call(() => {
        ui.tick();
        if (k === 3) {
          ui.heart(142);
          say('바퀴가 걸렸습니다', `앞서던 ${leader} 구르마가 멈칫합니다.`);
        } else say(`${leader} 앞섭니다`, '고객사 문까지 몇 미터 안 남았습니다.');
      }, null, t + 0.5);
      t += 1.35;
    }
    /* 사진 판정: 모두 같은 자리에서 멈춘다 */
    finalists.forEach((name) => tl.to(truckOf(name), { ...at(0.975), duration: 0.5, ease: 'power3.in' }, t));
    t += 0.5;
    tl.call(() => {
      ui.heart(0);
      ui.hit(true);
      delete document.body.dataset.run;
      document.body.dataset.event = 'photo';
      say('사진 판정', '동시에 들어왔습니다. 판독 중입니다.');
    }, null, t);
    tl.call(() => ui.heart(58), null, t + 0.9);
    t += 3.2;
    tl.call(() => {
      ui.heart(0);
      say('판독 완료', '단 한 뼘 차이였습니다.');
    }, null, t);
    t += 1.4;
    tl.to(truckOf(race.survivor), { ...at(1), duration: 0.2, ease: 'power3.in' }, t);
    tl.call(() => {
      delete document.body.dataset.event;
      arrive(race.survivor);
      ui.hit(true);
      result.payers.forEach((name) => unitOf(name).classList.add('slow'));
    }, null, t + 0.2);
    tl.call(ui.done, null, t + 2.4);
    if (calm) tl.timeScale(1.2);
    /* 중간에 건너뛰어도 바퀴가 멈추도록 */
    tl.eventCallback('onInterrupt', () => { delete document.body.dataset.run; });
    return tl;
  }

  init({
    id: 'cart-race',
    title: '구르마 레이스',
    lead: '서버를 구르마에 싣고 고객사까지 직접 밀고 달립니다. 가장 늦게 도착한 사람이 오늘 커피를 삽니다.',
    startLabel: '구르마 출발',
    emptyHint: '이름을 추가하면 구르마가 배정됩니다',
    crash: { face: '덜컹', main: '구르마 바퀴가 빠져 납품이 지연되었습니다.', cause: '지연 보상: 커피 전 품목', who: '배송 담당:' },
    makeUnit,
    play
  });
})();
