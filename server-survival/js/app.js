/* 서버실 생존기 화면. 명단·결과 화면은 common/shell.js 가 맡는다. */
(function () {
  'use strict';
  const { init, el } = window.ItsShell;
  const { buildScript } = window.SurvivalGame;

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
    const count = () => ui.count(`가동 중인 서버 ${left}대`);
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

    script.steps.forEach((step) => {
      const ev = EVENTS[step.type];
      const units = step.hit.map(unitOf);
      tl.call(() => {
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
        tl.call(() => {
          release(step.release);
          say('점검 완료, 퇴근', `${step.release.join(', ')} 커피 면제!`);
        }, null, t);
        t += 1.7;
      }
    });

    /* 결승: 조명이 돌다가 멈춘 서버가 마지막으로 살아남는다 */
    const finalists = script.finalists;
    tl.call(() => {
      document.body.dataset.phase = 'final';
      say(`마지막 ${finalists.length}대`, '조명이 멈춘 서버 한 대만 퇴근합니다.');
    }, null, t);
    t += 2.2;
    const ticks = 15;
    const size = finalists.length;
    const target = finalists.indexOf(script.survivor);
    for (let i = 0; i <= ticks; i++) {
      const name = finalists[(((target - ticks + i) % size) + size) % size];
      tl.call(() => finalists.forEach((n) => unitOf(n).classList.toggle('spot', n === name)), null, t);
      t += 0.16 + 0.62 * Math.pow(i / ticks, 3);
    }
    t += 0.7;
    tl.call(() => {
      unitOf(script.survivor).classList.remove('spot');
      release([script.survivor]);
      say('마지막 퇴근', `${script.survivor} 커피 면제!`);
    }, null, t);
    tl.call(ui.done, null, t + 1.8);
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
