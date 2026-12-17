/* 전화 돌리기 화면. 명단·결과 화면은 common/shell.js 가 맡는다. */
(function () {
  'use strict';
  const { init, el } = window.ItsShell;
  const { buildCalls } = window.PhoneGame;
  const { shuffle, randomInt } = window.ItsDraw;
  const $ = (id) => document.getElementById(id);

  const EXCUSES = ['제 담당이 아니라서요', '기술팀이요!', '영업팀이요!', '지금 회의 중이라', '담당자가 휴가라', '외근 나갔습니다', '잠시만요, 바꿔 드릴게요', '저 신입인데요', '점심시간이라서요', '옆자리로 돌려 드릴게요'];
  const CUSTOMER = ['벌써 몇 번째 돌리는 거예요?', '아까 그분 바꿔 주세요.', '아니, 담당자가 누구냐고요.', '같은 설명을 또 하라고요?', '통화 연결음 다 외웠어요.', '여보세요? 여보세요?'];
  const CRISES = ['고객님이 숨을 크게 들이쉽니다.', '고객님이 갑자기 조용해졌습니다.', '수화기 너머로 의자 끄는 소리가 납니다.', '"성함이 어떻게 되세요?"라고 묻습니다.'];
  const SAVED = ['간신히 넘겼습니다', '아직 안 터졌습니다', '살았습니다'];

  const HANDSET = '<svg viewBox="0 0 32 14" shape-rendering="crispEdges" aria-hidden="true"><path fill="#1d1f2a" d="M2 2h28v5H2zM0 4h9v9H0zM23 4h9v9h-9z"/><path fill="#4a4e63" d="M4 3h24v1H4zM2 11h5v1H2zM25 11h5v1h-5z"/></svg>';

  function makeUnit(name) {
    const li = el('li', 'phone');
    const rest = el('div', 'rest');
    rest.innerHTML = HANDSET;
    const controls = el('div', 'controls');
    controls.dataset.controls = '';
    li.append(rest, el('span', 'lcd', name), el('i', 'keys'), controls, el('b', 'tag'));
    return li;
  }

  /* 사무실 색이 분노에 따라 민트, 노랑, 빨강으로 변한다 */
  const heat = gsap.utils.interpolate(['#bfe3d0', '#f6d860', '#f08a3c', '#d8321f']);

  function play(names, result, ui) {
    const { calm, unitOf, say } = ui;
    const calls = buildCalls(names, result);
    const excuses = shuffle(EXCUSES);
    const customer = shuffle(CUSTOMER);
    const crisisLines = shuffle(CRISES);
    const board = $('board');
    board.querySelectorAll('.handset, .bubble').forEach((n) => n.remove());
    const handset = el('div', 'handset');
    handset.innerHTML = HANDSET;
    const bubble = el('p', 'bubble');
    bubble.setAttribute('aria-hidden', 'true');
    bubble.hidden = true;
    board.append(handset, bubble);
    const moves = [];
    const rage = { v: 0 };

    const paint = () => {
      const v = Math.round(rage.v);
      $('rageBar').style.width = `${v}%`;
      $('rageText').textContent = `${v}%`;
      document.body.style.setProperty('--heat', heat(v / 100));
    };
    const setRage = (v, duration) => moves.push(gsap.to(rage, { v, duration, ease: 'power1.out', overwrite: true, onUpdate: paint }));
    /* 위치는 움직이는 순간에 잰다 (창 크기가 바뀌어도 맞게) */
    const spot = (name) => {
      const a = unitOf(name).getBoundingClientRect();
      const o = board.getBoundingClientRect();
      return { x: a.left - o.left + a.width / 2, y: a.top - o.top };
    };
    let passed = 0;
    const count = () => ui.count(`전화를 돌린 횟수 ${passed}번`);
    const fly = (name, duration) => {
      const s = spot(name);
      moves.push(gsap.to(handset, { x: s.x - handset.offsetWidth / 2, y: s.y - handset.offsetHeight * 0.35, duration, ease: 'power2.inOut' }));
      if (!calm) moves.push(gsap.fromTo(handset.firstChild, { rotation: 0 }, { rotation: 360, duration, ease: 'power1.inOut', transformOrigin: '50% 50%' }));
    };
    const speak = (name, text) => {
      bubble.textContent = text;
      bubble.hidden = false;
      const s = spot(name);
      const half = bubble.offsetWidth / 2;
      const x = Math.max(4, Math.min(s.x - half, board.clientWidth - half * 2 - 4));
      bubble.style.left = `${x}px`;
      bubble.style.top = `${s.y - bubble.offsetHeight - 24}px`;
      bubble.style.setProperty('--tail', `${s.x - x}px`);
    };

    paint();
    count();
    const tl = gsap.timeline();
    let t = 0;
    let line = 0;
    calls.forEach(({ payer, path, crises }, round) => {
      tl.call(() => {
        document.body.dataset.phase = 'play';
        bubble.hidden = true;
        ui.heart(62);
        ui.ring();
        setRage(12, 0.8);
        say(round ? '또 전화가 옵니다' : '전화가 왔습니다', round ? '이번에는 다른 고객님입니다.' : '화가 많이 난 고객님입니다.');
        gsap.set(handset, { x: board.clientWidth / 2 - handset.offsetWidth / 2, y: 30, opacity: 1 });
      }, null, t);
      t += 2;
      path.forEach((name, i) => {
        const at = crises.findIndex((c) => c >= i);
        const from = at ? crises[at - 1] + 1 : 0;
        const p = (i - from + 1) / (crises[at] - from + 1);
        const crisis = crises[at] === i;
        const back = i > 1 && path[i - 2] === name;
        const go = 0.42 - p * 0.14;
        const n = line++;
        tl.call(() => {
          bubble.hidden = true;
          fly(name, go);
        }, null, t);
        t += go;
        tl.call(() => {
          if (i) passed++;
          count();
          names.forEach((x) => unitOf(x).classList.toggle('hold', x === name));
          ui.ring();
          setRage(crisis ? 99 : 25 + p * 62, 0.35);
          ui.heart(Math.round(76 + p * 50 + at * 6));
          if (crisis) return;
          speak(name, excuses[n % excuses.length]);
          if (back) say(`${name}, 되돌아왔습니다`, '방금 돌린 전화가 다시 왔습니다.');
          else say(`${name}, 받았습니다`, `"${customer[n % customer.length]}"`);
        }, null, t);
        if (!crisis) {
          t += (1.45 - p * 0.9) * (0.8 + randomInt(50) / 100);
          return;
        }
        /* 고비. 넘어가든 터지든 여기까지는 똑같이 보인다 */
        tl.call(() => {
          document.body.dataset.phase = 'final';
          ui.heart(150);
          say(`${name}, 못 돌리고 있습니다`, crisisLines[(round + at) % crisisLines.length]);
        }, null, t + 0.35);
        tl.call(() => { ui.heart(0); speak(name, '...'); }, null, t + 1.8);
        t += 3;
        if (i === path.length - 1) return;
        tl.call(() => {
          document.body.dataset.phase = 'play';
          ui.tick();
          ui.heart(92);
          setRage(35, 0.6);
          speak(name, '담당자 바꿔 드리겠습니다!');
          say(SAVED[at % SAVED.length], `${name}, 전화를 돌렸습니다.`);
        }, null, t);
        t += 1.5;
      });
      tl.call(() => {
        setRage(100, 0.1);
        ui.hit(true);
        const unit = unitOf(payer);
        unit.classList.remove('hold');
        unit.classList.add('blown');
        unit.querySelector('.tag').textContent = '담당자';
        speak(payer, '네, 제가 담당자입니다.');
        say('담당자 확정', `${payer}, 커피까지 책임집니다.`);
        if (round < calls.length - 1) return;
        result.safe.forEach((n) => {
          unitOf(n).classList.add('safe');
          unitOf(n).querySelector('.tag').textContent = '커피 면제';
        });
      }, null, t);
      t += 2.8;
    });
    tl.call(ui.done, null, t);
    return {
      kill: () => {
        tl.kill();
        moves.forEach((m) => m.kill());
        document.body.style.removeProperty('--heat');
      }
    };
  }

  init({
    id: 'phone-relay',
    title: '전화 돌리기',
    lead: '화난 고객님의 전화를 서로 돌립니다. 고객님이 폭발할 때 전화를 들고 있던 사람이 오늘 커피를 삽니다.',
    startLabel: '전화 연결',
    emptyHint: '이름을 추가하면 전화기가 놓입니다',
    crash: { face: '뚜-뚜-', main: '담당자를 찾았습니다.', cause: '처리 내용: 커피로 사과드리기로 함', who: '담당자:' },
    makeUnit,
    play
  });
})();
