/* 납품 레이스 화면. 명단·결과 화면은 common/shell.js 가 맡는다. */
(function () {
  'use strict';
  const { init, el } = window.ItsShell;
  const { buildRace } = window.RaceGame;
  const { shuffle } = window.ItsDraw;

  const EVENTS = {
    jam: { title: '강변북로 정체', line: (who) => `${who}, 앞차가 움직이지 않습니다.` },
    navi: { title: '내비게이션 오류', line: (who) => `${who}, 300m 앞에서 또 유턴입니다.` },
    parts: { title: '랙 레일 두고 옴', line: (who) => `${who}, 사무실에 전화하는 중입니다.` },
    hipass: { title: '하이패스 통과', line: (who) => `${who}, 멈추지 않고 지나갑니다.` },
    shortcut: { title: '지름길 발견', line: (who) => `${who}, 기사님만 아는 길로 갑니다.` },
    green: { title: '초록불 연속', line: (who) => `${who}, 신호를 한 번도 안 걸립니다.` }
  };
  const who = (list) => (list.length > 2 ? `${list[0]} 외 ${list.length - 1}대` : list.join(', '));

  function makeUnit(name) {
    const li = el('li', 'lane');
    const free = el('span', 'free', '납품 완료, 커피 면제');
    free.setAttribute('aria-hidden', 'true');
    const truck = el('div', 'truck');
    const body = el('div', 'truck-body');
    body.append(el('span', 'cargo', name), el('span', 'cab'));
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
    const count = () => ui.count(arrived ? `도착 ${arrived}대, 남은 차량 ${names.length - arrived}대${ui.odds(result.payers.length, names.length - arrived)}` : `납품 차량 ${names.length}대`);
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
    say('아이티스정보통신 출발 준비', '상차를 마쳤습니다. 꼴찌가 커피를 삽니다.');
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
      say('주차 자리 하나', `남은 ${size}대가 동시에 깜빡이를 켰습니다.`);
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
          say('시동이 꺼졌습니다', `앞서던 ${leader} 차량이 멈칫합니다.`);
        } else say(`${leader} 앞섭니다`, '주차 자리까지 몇 미터 안 남았습니다.');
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
    id: 'delivery-race',
    title: '납품 레이스',
    lead: '여의도에서 고객사까지 달립니다. 가장 늦게 도착한 차량의 담당자가 오늘 커피를 삽니다.',
    startLabel: '트럭 출발',
    emptyHint: '이름을 추가하면 트럭이 배차됩니다',
    crash: { face: 'P', main: '주차 자리가 없어 납품이 지연되었습니다.', cause: '지연 보상: 커피 전 품목', who: '배송 담당:' },
    makeUnit,
    play
  });
})();
