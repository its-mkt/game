/* 대표님 면담 화면. 명단·결과 화면은 common/shell.js 가 맡는다. */
(function () {
  'use strict';
  const { init, el } = window.ItsShell;
  const { buildTour } = window.TalkGame;
  const { shuffle } = window.ItsDraw;

  const TALKS = [
    '주말 잘 보냈어요?', '점심 뭐 먹었어요?', '요즘 바쁘죠?', '그 견적 나갔어요?',
    '모니터가 크네요.', '자리 안 추워요?', '이건 무슨 화면이에요?', '커피 좋아해요?',
    '휴가 언제 가요?', '키보드 소리 좋네요.', '서버 잘 돌아가죠?', '오는 길 막혔죠?',
    '화분 잘 크네요.', '회의가 몇 시였죠?', '오늘 표정 좋네요.', '의자 편해요?'
  ];
  const REACTIONS = [
    '일단 웃었습니다.', '급히 엑셀을 켰습니다.', '"네네"라고 두 번 답했습니다.', '허리를 곧게 폈습니다.',
    '메신저 창을 내렸습니다.', '물을 마시는 척합니다.', '전화 온 척합니다.', '모니터만 봅니다.'
  ];
  const DECOYS = ['...아니에요, 일 보세요.', '...셔츠 멋지네요.', '...아, 착각했네요.', '...수고가 많아요.'];

  /* 도트 인물: 머리 모양과 옷 색을 섞어 서로 다르게 보이게 한다 */
  const HAIRS = [
    '<path d="M9 4h14v5H9zM8 6h2v7H8zM22 6h2v7h-2z"/>',
    '<path d="M9 3h14v6H9zM7 6h3v15H7zM22 6h3v15h-3z"/>',
    '<path d="M10 3h13v4H10zM9 5h6v4H9zM22 5h2v5h-2z"/>',
    '<path d="M9 4h14v5H9zM13 0h6v5h-6zM8 7h2v4H8zM22 7h2v4h-2z"/>'
  ];
  const HAIR_COLORS = ['#2b2320', '#4b2f20', '#17181d', '#6b4426'];
  const SHIRTS = ['#e4572e', '#2e86ab', '#f2b134', '#6a4c93', '#f7f7f2', '#3d7a5a', '#d76a9a'];
  const svg = (height, body) => `<svg viewBox="0 0 32 ${height}" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
  const FACE = '<path fill="#f0c39a" d="M10 7h12v12H10zM14 19h4v2h-4z"/><path fill="#1b1b1b" d="M13 12h2v2h-2zM18 12h2v2h-2z"/>';
  const person = (i) => svg(32, `${FACE}<g fill="${HAIR_COLORS[(i * 3) % 4]}">${HAIRS[i % 4]}</g><path fill="${SHIRTS[i % 7]}" d="M7 21h18v11H7z"/>`);
  const CEO = svg(46, `${FACE}<path fill="#aeb5bb" d="M9 3h14v5H9zM8 6h2v6H8zM22 6h2v6h-2z"/><path fill="#8f979e" d="M12 10h4v1h-4zM17 10h4v1h-4z"/><path fill="#262b3d" d="M6 21h20v15H6z"/><path fill="#fff" d="M13 21h6v7h-6z"/><path fill="#c8281d" d="M15 21h2v8h-2z"/><path fill="#1a1e2c" d="M9 36h6v8H9zM17 36h6v8h-6z"/><path fill="#111" d="M8 44h7v2H8zM17 44h7v2h-7z"/>`);

  let made = 0;
  const looks = new Map(); // 같은 사람은 화면이 바뀌어도 같은 모습
  function makeUnit(name) {
    if (!looks.has(name)) looks.set(name, made++);
    const li = el('li', 'seat');
    const who = el('div', 'person');
    who.innerHTML = person(looks.get(name));
    const desk = el('div', 'desk');
    desk.append(el('i', 'screen-back'), el('span', 'plate', name), el('b', 'free', '커피 면제'));
    const controls = el('div', 'controls');
    controls.dataset.controls = '';
    li.append(who, desk, controls);
    return li;
  }

  function play(names, result, ui) {
    const { calm, unitOf, say } = ui;
    const tour = buildTour(names, result);
    const talks = shuffle(TALKS);
    const reactions = shuffle(REACTIONS);
    const office = document.getElementById('office');
    const door = document.getElementById('door');
    office.querySelectorAll('.ceo, .bubble').forEach((node) => node.remove());
    door.classList.remove('open');
    const ceo = el('div', 'ceo');
    ceo.innerHTML = CEO;
    const bubble = el('p', 'bubble');
    bubble.setAttribute('aria-hidden', 'true');
    bubble.hidden = true;
    office.append(ceo, bubble);

    /* 위치는 움직이는 순간에 잰다 (창 크기가 바뀌어도 맞게) */
    const box = (node) => {
      const a = node.getBoundingClientRect();
      const o = office.getBoundingClientRect();
      return { x: a.left - o.left - office.clientLeft, y: a.top - o.top - office.clientTop, w: a.width, h: a.height };
    };
    const atDoor = () => {
      const d = box(door);
      return { x: d.x - ceo.offsetWidth - 6, y: d.y + d.h - ceo.offsetHeight + 8 };
    };
    const atSeat = (name) => {
      const s = box(unitOf(name));
      return { x: Math.min(s.x + s.w * 0.74, office.clientWidth - ceo.offsetWidth), y: s.y + s.h - ceo.offsetHeight - 4 };
    };
    const moves = [];
    const walk = (target, duration) => {
      bubble.hidden = true;
      moves.push(gsap.to(ceo, { ...target, duration, ease: 'sine.inOut' }));
      if (!calm) moves.push(gsap.fromTo(ceo.firstChild, { y: 0 }, { y: -5, duration: duration / 6, repeat: 5, yoyo: true, ease: 'none' }));
    };
    const speak = (text) => {
      bubble.textContent = text;
      bubble.hidden = false;
      const c = box(ceo);
      /* 벽 앞처럼 머리 위가 좁으면 왼쪽 옆에 띄운다 */
      const side = c.y - bubble.offsetHeight - 12 < 4;
      bubble.classList.toggle('side', side);
      bubble.style.maxWidth = side ? `${c.x - 22}px` : '';
      if (side) {
        bubble.style.left = `${c.x - bubble.offsetWidth - 12}px`;
        bubble.style.top = `${Math.max(4, c.y + 4)}px`;
        return;
      }
      const half = bubble.offsetWidth / 2;
      const center = c.x + c.w / 2;
      const x = Math.max(6, Math.min(center - half, office.clientWidth - bubble.offsetWidth - 6));
      bubble.style.left = `${x}px`;
      bubble.style.top = `${Math.max(4, c.y - bubble.offsetHeight - 12)}px`;
      bubble.style.setProperty('--tail', `${Math.max(12, Math.min(center - x, bubble.offsetWidth - 12))}px`);
    };

    let met = 0;
    const count = () => ui.count(`대표님이 말 건 사람 ${met}명`);
    count();
    say('대표실 문이 열렸습니다', '다들 갑자기 바빠졌습니다.');
    door.classList.add('open');
    gsap.set(ceo, atDoor());
    const tl = gsap.timeline();
    let t = 2.2;
    tl.call(() => door.classList.remove('open'), null, 1.6);

    /* 모두에게 한마디씩 */
    const beat = names.length <= 6 ? 2.7 : names.length <= 10 ? 2.1 : 1.7;
    tour.visits.forEach((name, i) => {
      const go = beat * 0.32;
      tl.call(() => {
        walk(atSeat(name), go);
        unitOf(name).classList.add('tense');
      }, null, t);
      tl.call(() => {
        met++;
        count();
        speak(talks[i % talks.length]);
        say('대표님 순회 중', `${name}, ${reactions[i % reactions.length]}`);
      }, null, t + go);
      tl.call(() => unitOf(name).classList.remove('tense'), null, t + beat);
      t += beat;
    });

    /* 돌아가는 척하다가 멈춘다 */
    tl.call(() => {
      walk(atDoor(), 1.2);
      const missed = names.length - tour.visits.length;
      say('대표님이 돌아갑니다', missed ? `${missed}명은 말을 못 들었습니다. 다행일까요?` : '끝난 걸까요?');
    }, null, t);
    t += 2.3;
    tl.call(() => {
      document.body.dataset.phase = 'final';
      speak('아, 맞다.');
      say('대표님이 멈췄습니다', '아무도 눈을 마주치지 않습니다.');
      names.forEach((name) => unitOf(name).classList.add('tense'));
    }, null, t);
    t += 2;
    tl.call(() => {
      speak(`${tour.decoy} 님.`);
      unitOf(tour.decoy).classList.add('look');
    }, null, t);
    t += 1.8;
    tl.call(() => {
      speak(shuffle(DECOYS)[0]);
      unitOf(tour.decoy).classList.remove('look');
      say(null, '그런데 아직 안 들어가십니다.');
    }, null, t);
    t += 2;
    tl.call(() => {
      speak('그럼...');
      say(result.payers.length > 1 ? `면담은 ${result.payers.length}명` : '면담은 한 명', '대표님이 사무실을 둘러봅니다.');
    }, null, t);
    t += 1.9;

    tl.call(() => {
      const called = tour.calls.map((name) => `${name} 님`).join(', ');
      speak(`${called}, 잠깐 면담 좀 할까요?`);
      say('면담 호출', `${tour.calls.join(', ')}, 대표실로 들어갑니다.`);
      door.classList.add('open');
      names.forEach((name) => {
        const seat = unitOf(name);
        seat.classList.remove('tense');
        seat.classList.add(tour.calls.includes(name) ? 'called' : 'safe');
      });
    }, null, t);
    t += 1.9;
    tl.call(() => {
      tour.calls.forEach((name, i) => {
        unitOf(name).classList.add('walking');
        const who = unitOf(name).querySelector('.person');
        const from = box(who);
        const d = box(door);
        moves.push(gsap.to(who, { x: d.x + d.w / 2 - from.x - from.w / 2, y: d.y + d.h - from.y - from.h, duration: 1.5, delay: i * 0.35, ease: 'sine.inOut' }));
      });
    }, null, t);
    tl.call(ui.done, null, t + 2.6 + tour.calls.length * 0.35);
    return { kill: () => { tl.kill(); moves.forEach((m) => m.kill()); } };
  }

  init({
    id: 'ceo-talk',
    title: '대표님 면담',
    lead: '대표님이 자리를 돌며 몇 명에게 말을 겁니다. 말을 안 걸었다고 안심할 수는 없습니다. 마지막에 면담으로 불려 간 사람이 오늘 커피를 삽니다.',
    startLabel: '대표님 출근',
    emptyHint: '이름을 추가하면 자리에 앉습니다',
    crash: { face: '똑똑', main: '면담 주제는 커피였습니다.', cause: '면담 결과: 오늘 커피 담당으로 선정', who: '면담자:' },
    makeUnit,
    play
  });
})();
