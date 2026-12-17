/* 납품 레이스 화면. 명단·결과 화면은 common/shell.js 가 맡는다. */
(function () {
  'use strict';
  const { init, el } = window.ItsShell;
  const { buildRace } = window.RaceGame;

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
    const count = () => ui.count(arrived ? `도착 ${arrived}대, 남은 차량 ${names.length - arrived}대` : `납품 차량 ${names.length}대`);
    const arrive = (name) => {
      arrived++;
      count();
      const lane = unitOf(name);
      lane.classList.add('done');
      lane.querySelector('.free').removeAttribute('aria-hidden');
      say(`${arrived}등 도착`, `${name} 커피 면제!`);
    };

    count();
    say('여의도 출발 준비', '상차를 마쳤습니다. 꼴찌가 커피를 삽니다.');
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
    tl.call(() => {
      document.body.dataset.phase = 'final';
      say('주차 자리 하나', `남은 ${race.finalists.length}대가 동시에 깜빡이를 켰습니다.`);
    }, null, t);
    /* 서로 번갈아 조금씩 앞선다 */
    const size = race.finalists.length;
    race.finalists.forEach((name, i) => {
      for (let k = 0; k < 4; k++) {
        const lead = k % size === i % size ? 0.955 : 0.925;
        tl.to(truckOf(name), { ...at(lead + k * 0.004), duration: 0.85, ease: 'sine.inOut' }, t + 0.5 + k * 0.85);
      }
    });
    t += 4.3;
    tl.to(truckOf(race.survivor), { ...at(1), duration: 0.35, ease: 'power3.in' }, t);
    tl.call(() => {
      arrive(race.survivor);
      result.payers.forEach((name) => unitOf(name).classList.add('slow'));
      delete document.body.dataset.run;
    }, null, t + 0.35);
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
