/* 서버실 생존기 화면. 명단·결과 화면은 common/shell.js 가 맡는다. */
(function () {
  'use strict';
  const { init, el } = window.ItsShell;
  const { buildScript } = window.SurvivalGame;
  const { shuffle, randomInt } = window.ItsDraw;

  const EVENTS = {
    ransomware: { title: '랜섬웨어 감염', hit: (n, total) => `파일을 풀려면 아메리카노 ${total}잔을 보내세요.`, ok: '백업이 있었습니다. 전부 복구했습니다.' },
    blackout: { title: '정전', hit: () => '건물 전체가 나갔습니다. UPS, 제발.', ok: 'UPS가 버텼습니다. 전원이 돌아왔습니다.' },
    failover: { title: '서버 다운', hit: (n) => `${n} 서버가 멈췄습니다.`, ok: '이중화가 작동했습니다. 다시 살아났습니다.' },
    overheat: { title: 'GPU 과열', hit: () => '서버실에서 고구마 굽는 냄새가 납니다.', ok: '에어컨을 18도로 내렸습니다.' },
    cable: { title: '네트워크 끊김', hit: () => '누가 지나가다 랜선을 밟았습니다.', ok: '랜선을 다시 꽂았습니다.' },
    update: { title: '자동 업데이트', hit: () => '하필 지금 업데이트를 시작합니다. 99%에서 멈췄습니다.', ok: '껐다 켜니 됩니다.' }
  };

  function makeUnit(name) {
    const li = el('li', 'unit');
    const bay = el('div', 'bay');
    bay.setAttribute('aria-hidden', 'true');
    bay.append(el('span', '', name), el('b', '', '커피 면제'));
    const face = el('div', 'face');
    face.dataset.controls = '';
    const leds = el('span', 'leds');
    leds.append(el('i'), el('i'), el('i'), el('i'));
    face.append(leds, el('span', 'tape', name), el('span', 'vent'));
    li.append(bay, face);
    return li;
  }

  function play(names, result, ui) {
    const script = buildScript(result);
    const { calm, unitOf, say } = ui;
    let left = names.length;
    const count = () => ui.count(`가동 중인 서버 ${left}대${ui.odds(result.payers.length, left)}`);
    const release = (list) => {
      list.forEach((name) => {
        const unit = unitOf(name);
        unit.classList.add('out');
        unit.querySelector('.bay').removeAttribute('aria-hidden');
        gsap.to(unit.querySelector('.face'), { xPercent: 102, duration: calm ? 0 : 0.7, ease: 'power2.in' });
      });
      left -= list.length;
      count();
    };

    count();
    say('서버 가동', '모든 서버가 정상입니다. 아직까지는요.');
    const tl = gsap.timeline();
    if (!calm) tl.from('.unit .face', { xPercent: -102, duration: 0.5, stagger: 0.06, ease: 'power3.out' }, 0);
    let t = 2.2;

    let alive = names.slice();
    script.steps.forEach((step, i) => {
      const inRoom = alive;
      const ev = EVENTS[step.type];
      const units = step.hit.map(unitOf);
      tl.call(() => {
        ui.heart(66 + i * 9);
        ui.hit(false);
        document.body.dataset.event = step.type;
        units.forEach((u) => u.classList.add('hit', `hit-${step.type}`));
        say(ev.title, ev.hit(step.hit[0], names.length));
      }, null, t);
      if (!calm && step.type !== 'blackout') {
        tl.to(units, { x: 5, duration: 0.07, repeat: 9, yoyo: true, ease: 'none' }, t);
      }
      t += 2;
      tl.call(() => {
        delete document.body.dataset.event;
        units.forEach((u) => u.classList.remove('hit', `hit-${step.type}`));
        say(null, ev.ok);
      }, null, t);
      t += 1.1;
      if (step.release.length) {
        /* 퇴근 후보를 먼저 깜빡인다. 빠질 서버와 아닌 서버를 섞는다 */
        const others = shuffle(inRoom.filter((n) => !step.release.includes(n))).slice(0, 2);
        const maybe = shuffle([...step.release, ...others]);
        alive = inRoom.filter((n) => !step.release.includes(n));
        tl.call(() => {
          maybe.forEach((n) => unitOf(n).classList.add('maybe'));
          say('퇴근 심사 중', `${maybe.join(', ')} 중에서 나갑니다.`);
          ui.tick();
        }, null, t);
        t += 1.3;
        tl.call(() => {
          maybe.forEach((n) => unitOf(n).classList.remove('maybe'));
          ui.tick();
          release(step.release);
          say('점검 완료, 퇴근', `${step.release.join(', ')} 커피 면제!`);
        }, null, t);
        t += 1.7;
      }
    });

    /* 결승: 조명이 돌다가 꺼지고, 다시 켜질 때 비추는 서버만 살아남는다 */
    const finalists = script.finalists;
    const size = finalists.length;
    const light = (name) => finalists.forEach((n) => unitOf(n).classList.toggle('spot', n === name));
    tl.call(() => {
      document.body.dataset.phase = 'final';
      ui.hit(true);
      ui.heart(112);
      say(`마지막 ${size}대`, '조명이 최종으로 비추는 한 대만 퇴근합니다.');
    }, null, t);
    t += 2.6;
    /* 꺼지기 전에 멈춘 자리는 결과와 무관하다 */
    const ticks = 16;
    const from = randomInt(size);
    for (let i = 0; i <= ticks; i++) {
      const name = finalists[(from + i) % size];
      const pause = i > ticks - 4 && i < ticks && randomInt(2) === 1;
      tl.call(() => {
        light(name);
        ui.tick();
        if (i === ticks - 6) ui.heart(138);
        if (pause || i === ticks) say('멈췄나요?', `조명이 ${name} 앞에 섰습니다.`);
        else if (i > ticks - 4) say('아닙니다', '다시 움직입니다.');
      }, null, t);
      t += 0.14 + 0.6 * Math.pow(i / ticks, 3) + (pause ? 0.9 : 0);
    }
    t += 1.3;
    tl.call(() => {
      ui.heart(0);
      light(null);
      document.body.dataset.event = 'dark';
      say('조명이 꺼졌습니다', '다시 켜질 때 비추는 서버만 삽니다.');
    }, null, t);
    tl.call(() => ui.heart(60), null, t + 1);
    t += 2.8;
    tl.call(() => {
      ui.heart(0);
      delete document.body.dataset.event;
      light(script.survivor);
      ui.hit(true);
      say('마지막 퇴근', `${script.survivor} 커피 면제!`);
    }, null, t);
    tl.call(() => {
      light(null);
      release([script.survivor]);
    }, null, t + 0.9);
    tl.call(ui.done, null, t + 2.5);
    return tl;
  }

  init({
    id: 'server-survival',
    title: '서버실 생존기',
    lead: '장애를 버티다 마지막에 멈춘 서버의 담당자가 오늘 커피를 삽니다.',
    startLabel: '서버 가동',
    emptyHint: '이름을 추가하면 서버가 꽂힙니다',
    crash: { face: ':(', main: '커피가 부족하여 서버가 중지되었습니다.', cause: '장애 원인: COFFEE_NOT_FOUND', who: '담당자:' },
    makeUnit,
    play
  });
})();
