/* 창고 CCTV 화면. 명단·결과 화면은 common/shell.js 가 맡는다. */
(function () {
  'use strict';
  const { init, el } = window.ItsShell;
  const { buildCase } = window.SnackGame;
  const { shuffle } = window.ItsDraw;
  const cctv = document.getElementById('cctv');

  /* 단서 문구. 순서는 생김새 번호와 같다 */
  const CLUES = {
    hair: ['머리가 짧습니다', '머리가 깁니다', '가르마를 탔습니다', '머리를 위로 묶었습니다'],
    top: ['빨간 옷입니다', '파란 옷입니다', '노란 옷입니다', '초록 옷입니다', '흰 옷입니다'],
    glasses: ['안경을 안 썼습니다', '안경을 썼습니다'],
    badge: ['사원증이 없습니다', '사원증을 걸었습니다'],
    cup: ['빈손으로 왔습니다', '컵을 들고 왔습니다']
  };
  const ALIBIS = ['그 시각 화장실에 있었답니다', '그 시각 통화 중이었답니다', '그 시각 택배를 받았답니다'];
  const ABSENCES = [
    { tag: '연차', claim: '오늘 연차였다고 합니다', ok: '연차 결재가 확인됐습니다. 귀가합니다.', no: '연차 결재가 반려돼 있었습니다.' },
    { tag: '출장', claim: '그 시각 고객사 출장 중이었다고 합니다', ok: '출장 보고서가 확인됐습니다. 귀가합니다.', no: '출장은 어제였습니다.' },
    { tag: '반차', claim: '오후 반차를 냈다고 합니다', ok: '반차 기록이 확인됐습니다. 귀가합니다.', no: '반차는 다음 주였습니다.' },
    { tag: '외근', claim: '외근 중이었다고 합니다', ok: '고객사 방문 기록이 맞습니다. 귀가합니다.', no: '법인카드가 회사 앞 편의점에서 긁혔습니다.' }
  ];
  const LIES = ['아무도 못 봤다고 합니다.', '시계가 10분 빨랐습니다.', '증인이 말을 바꿨습니다.'];

  /* 도트 인물 */
  const TOPS = ['#d63f31', '#2e78b7', '#f2b134', '#3d8a5a', '#f4f4ee'];
  const TINTS = ['#2b2320', '#4b2f20', '#17181d', '#6b4426'];
  const HAIRS = [
    '<path d="M9 4h14v5H9zM8 6h2v5H8zM22 6h2v5h-2z"/>',
    '<path d="M9 3h14v6H9zM7 6h3v16H7zM22 6h3v16h-3z"/>',
    '<path d="M10 3h13v4H10zM9 5h6v5H9zM22 5h2v6h-2z"/>',
    '<path d="M9 4h14v5H9zM13 0h6v5h-6zM8 7h2v4H8zM22 7h2v4h-2z"/>'
  ];
  const BACKS = [
    '<path d="M9 4h14v10H9zM8 6h16v6H8z"/>',
    '<path d="M9 3h14v6H9zM7 6h18v18H7z"/>',
    '<path d="M10 3h13v13H10zM8 5h15v10H8z"/>',
    '<path d="M9 4h14v10H9zM13 0h6v5h-6zM8 6h16v6H8z"/>'
  ];
  const svg = (height, body) => `<svg viewBox="0 0 32 ${height}" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
  const CUP = '<path fill="#fff" d="M24 24h6v8h-6z"/><path fill="#7a4a26" d="M24 24h6v2h-6z"/>';
  const front = (look, guilty) => svg(32, `<path fill="#f0c39a" d="M10 7h12v12H10zM14 19h4v2h-4z"/>
    <path fill="#1b1b1b" d="${guilty ? 'M12 11h3v3h-3zM18 11h3v3h-3z' : 'M13 12h2v2h-2zM18 12h2v2h-2z'}"/>
    <g fill="${TINTS[look.tint]}">${HAIRS[look.hair]}</g><path fill="${TOPS[look.top]}" d="M7 21h18v11H7z"/>
    ${look.glasses ? '<path fill="#101010" d="M11 10h6v1h-6zM11 15h6v1h-6zM11 10h1v6h-1zM16 10h1v6h-1zM17 12h1v1h-1zM18 10h5v1h-5zM18 15h5v1h-5zM18 10h1v6h-1zM22 10h1v6h-1z"/>' : ''}
    ${look.badge ? '<path fill="#1c2a6b" d="M11 21h1v4h-1zM20 21h1v4h-1zM12 25h2v1h-2zM18 25h2v1h-2z"/><path fill="#fff" d="M13 26h6v5h-6z"/><path fill="#1c2a6b" d="M14 27h4v1h-4z"/>' : ''}
    ${look.cup ? CUP : ''}
    ${guilty ? '<path fill="#c98a45" d="M12 16h8v4h-8z"/><path fill="#5b3314" d="M13 17h1v1h-1zM16 18h1v1h-1zM18 16h1v1h-1z"/><path fill="#c98a45" d="M9 18h1v1H9zM22 17h1v1h-1zM10 21h1v1h-1z"/>' : ''}`);

  /* 아직 안 밝혀진 곳은 모자이크로 남긴다. 생김새를 미리 알려 주지 않도록 모양도 누구나 같다 */
  const GRAYS = ['#28322e', '#3a4641', '#4a5852', '#59685f'];
  const mosaic = (x, y, w, h, seed) => {
    let out = '';
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) out += `<path fill="${GRAYS[(r * 7 + c * 5 + ((r * c) % 3) + seed) % 4]}" d="M${x + c * 4} ${y + r * 4}h4v4h-4z"/>`;
    return out;
  };
  /* known: 밝혀진 단서만 담긴 객체 */
  function thief(known, side) {
    const has = (k) => known[k] !== undefined;
    return svg(46, `${has('top') ? `<path fill="${TOPS[known.top]}" d="M6 20h20v16H6z"/><path fill="#0002" d="M6 20h3v16H6zM23 20h3v16h-3z"/>` : mosaic(6, 20, 5, 4, 1)}
      <path fill="#1d2521" d="M9 36h6v10H9zM17 36h6v10h-6z"/>
      ${known.badge ? '<path fill="#8fa4ff" d="M11 19h2v2h-2zM19 19h2v2h-2zM12 18h8v1h-8z"/>' : ''}
      ${has('hair') ? `<g fill="#1c1714">${BACKS[known.hair]}</g>` : mosaic(8, 3, 4, 4, 2)}
      ${side ? mosaic(20, 7, 2, 3, side) : ''}
      ${known.glasses ? '<path fill="#e8fff2" d="M6 10h3v2H6zM23 10h3v2h-3z"/>' : ''}
      ${known.cup ? '<path fill="#fff" d="M27 25h5v7h-5z"/>' : ''}`);
  }

  const SCENE = `<svg class="pantry" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">
    <path fill="#7f8c93" d="M0 0h160v62H0z"/><path fill="#4f5a5f" d="M0 62h160v28H0z"/><path fill="#6b777d" d="M0 60h160v2H0z"/><path fill="#e0b43a" d="M0 74h160v2H0z"/>
    <path fill="#3b4448" d="M6 8h3v56H6zM44 8h3v56h-3zM6 24h41v2H6zM6 42h41v2H6zM6 60h41v2H6z"/>
    <path fill="#b98d5c" d="M10 14h14v10H10zM26 16h16v8H26zM12 32h12v10H12zM28 30h14v12H28zM10 50h18v10H10zM31 52h11v8H31z"/>
    <path fill="#8a6640" d="M16 14h2v10h-2zM33 16h2v8h-2zM17 32h2v10h-2zM34 30h2v12h-2zM18 50h2v10h-2z"/>
    <path fill="#3b4448" d="M58 10h4v4h-4zM62 12h28v2H62z"/><path fill="#fff" d="M64 6h24v6H64z"/><path fill="#2c3531" d="M66 8h20v2H66z"/>
    <path fill="#8a6b48" d="M98 64h46v4H98zM100 68h4v4h-4zM119 68h4v4h-4zM138 68h4v4h-4z"/>
    <g class="item"><path fill="#1d2228" d="M108 30h26v34h-26z"/><path fill="#2f3740" d="M110 32h22v30h-22z"/><path fill="#5ef08a" d="M112 36h18v2h-18zM112 42h18v2h-18zM112 48h18v2h-18z"/><path fill="#7fd3ff" d="M128 56h2v2h-2z"/><path fill="#e0b43a" d="M112 56h10v3h-10z"/><path fill="#fff" d="M102 22h38v6h-38z"/><path fill="#d4301f" d="M104 24h4v2h-4z"/><path fill="#2c3531" d="M110 24h28v2h-28z"/></g>
  </svg>`;;
  const OSD = '<span class="osd place">아이티스정보통신 물류창고 CAM 01</span><span class="osd rec">녹화 영상</span>';
  const setScene = () => { cctv.className = 'cctv'; cctv.innerHTML = `<div class="lens">${SCENE}<div class="thief"></div></div><div class="scan"></div><div class="noise"></div><p class="lost">신호 없음</p>${OSD}<div class="closeup"></div>`; };
  setScene();

  const looks = new Map();
  function makeUnit(name) {
    if (!looks.has(name)) { const i = looks.size; looks.set(name, { hair: i % 4, top: i % 5, tint: (i * 3) % 4, glasses: +(i % 3 === 1), badge: +(i % 4 === 2), cup: 0 }); }
    const li = el('li', 'suspect');
    const who = el('div', 'person');
    who.innerHTML = front(looks.get(name));
    const controls = el('div', 'controls');
    controls.dataset.controls = '';
    li.append(who, el('span', 'plate', name), el('b', 'free', '귀가'), controls);
    return li;
  }
  const some = (list) => (list.length > 3 ? `${list[0]} 외 ${list.length - 1}명` : list.join(', '));

  function play(names, result, ui) {
    const { calm, unitOf, say } = ui;
    const plan = buildCase(names, result);
    const total = result.payers.length;
    const moves = [];
    const known = {};
    let alive = names.slice();
    let caught = 0;
    let unsure = false; // 알리바이로 풀려난 사람이 남아 있으면 보이는 확률이 실제와 달라지므로 숨긴다

    setScene();
    const lens = cctv.querySelector('.lens');
    const body = cctv.querySelector('.thief');
    const closeup = cctv.querySelector('.closeup');
    names.forEach((name) => {
      looks.set(name, plan.looks[name]);
      unitOf(name).querySelector('.person').innerHTML = front(plan.looks[name]);
    });

    const on = (cls, yes = true) => cctv.classList.toggle(cls, yes);
    const each = (list, cls, yes) => list.forEach((n) => unitOf(n).classList.toggle(cls, yes));
    const count = () => ui.count(`용의자 ${alive.length}명${unsure ? '' : ui.odds(total - caught, alive.length)}`);
    const zoom = (scale, duration) => { if (!calm) moves.push(gsap.to(lens, { scale, duration, ease: 'power1.inOut', overwrite: true })); };
    const walk = (left, duration) => moves.push(gsap.to(body, { left, duration, ease: 'none', overwrite: true }));
    const release = (list) => {
      alive = alive.filter((n) => !list.includes(n));
      each(list, 'out', true);
      count();
    };

    const tl = gsap.timeline();
    let t = 0;
    const at = (fn, wait) => { tl.call(fn, null, t); t += wait; };
    tl.to({}, { duration: 0.01 }, 0);

    /* 사건 발생 */
    at(() => { count(); ui.heart(58); say('오후 3시, 물류창고', '출고 대기 중인 AI 워크스테이션이 한 대 남았습니다.'); }, 2.4);
    at(() => { on('static'); ui.hit(false); say('화면이 지직거립니다', '잠깐 아무것도 안 보입니다.'); }, 1.1);
    at(() => { on('static', false); on('empty'); ui.heart(72); say('AI 워크스테이션이 사라졌습니다', '고객사 납품용 마지막 한 대였습니다.'); }, 2.2);
    at(() => { each(names, 'tense', true); say('전원 용의자입니다', '아무도 창고를 나갈 수 없습니다.'); }, 2.1);

    /* 근태 확인. 기록이 맞으면 풀려나고, 틀리면 용의자로 남는다 */
    if (plan.absences.length) {
      /* 사람이 많으면 한 명씩 확인하는 속도를 올린다 */
      const pace = plan.absences.length <= 2 ? 1 : plan.absences.length <= 4 ? 0.75 : 0.55;
      at(() => { on('work'); ui.tick(); say('그룹웨어 근태 기록 조회', '그 시각 자리에 없었다는 사람이 있습니다.'); }, 2);
      plan.absences.forEach((a) => {
        const kind = ABSENCES[a.kind];
        at(() => { unitOf(a.name).classList.add('check'); ui.heart(84); say(`${a.name}, ${kind.claim}`, '결재 기록을 확인합니다...'); }, 2.2 * pace);
        at(() => {
          unitOf(a.name).classList.remove('check');
          if (a.ok) {
            unitOf(a.name).querySelector('.free').textContent = kind.tag;
            release([a.name]);
            ui.tick();
            say(`${a.name}, ${kind.tag} 확인`, kind.ok);
          } else {
            ui.hit(true);
            ui.heart(108);
            say('근태 기록이 다릅니다', `${a.name}, ${kind.no} 용의자로 남습니다.`);
          }
        }, 2.4 * pace);
      });
      at(() => on('work', false), 0);
    }
    if (plan.passerby) {
      at(() => {
        on('empty', false);
        body.innerHTML = thief({});
        gsap.set(body, { left: '-30%' });
        on('someone');
        walk('47%', 1.3);
        say('영상을 앞으로 돌립니다', '누가 들어옵니다.');
      }, 1.5);
      at(() => { ui.heart(96); say('워크스테이션 앞에 멈췄습니다', '손을 뻗습니다...'); }, 1.7);
      at(() => { ui.heart(70); walk('112%', 1.3); say('재고만 세고 갔습니다', '이 사람이 아닙니다.'); }, 1.8);
    }
    at(() => {
      on('empty', false);
      body.innerHTML = thief(known);
      gsap.set(body, { left: '-30%' });
      on('someone');
      walk('47%', 1.2);
      say('범인이 찍혔습니다', '화질이 너무 나쁩니다.');
    }, 2.1);

    /* 단서: 화질 개선 → 대조 → 귀가 */
    const last = plan.clues.length - 1;
    plan.clues.forEach((clue, i) => {
      if (i === last && plan.alibi) {
        at(() => {
          unsure = false;
          alive.push(plan.alibi);
          unitOf(plan.alibi).classList.remove('out');
          unitOf(plan.alibi).classList.add('back');
          count();
          ui.hit(true);
          ui.heart(118);
          say('알리바이가 거짓입니다', `${plan.alibi}, 다시 불려 왔습니다. ${shuffle(LIES)[0]}`);
        }, 3);
        at(() => unitOf(plan.alibi).classList.remove('back'), 0);
      }
      at(() => { on('work'); ui.tick(); ui.heart(76 + i * 12); say('화질 개선 중', `${i + 1}번째 단서를 찾습니다.`); }, 1.5);
      at(() => {
        on('work', false);
        known[clue.key] = clue.value;
        body.innerHTML = thief(known);
        zoom(1 + (i + 1) * 0.05, 0.6);
        ui.hit(false);
        ui.heart(88 + i * 12);
        say(CLUES[clue.key][clue.value], '용의자와 대조합니다.');
        each(alive, 'check', true);
      }, 1.7);
      at(() => {
        each(alive, 'check', false);
        if (clue.out.length) release(clue.out);
        say(null, clue.out.length ? `${some(clue.out)} 귀가. 남은 사람은 ${alive.length}명입니다.` : '전원 똑같습니다. 아무도 못 나갑니다.');
      }, 1.9);
      if (i === 0 && plan.alibi) {
        at(() => { unsure = true; release([plan.alibi]); ui.tick(); say(`${plan.alibi}, 알리바이가 있습니다`, `${shuffle(ALIBIS)[0]}. 귀가합니다.`); }, 2.4);
      }
    });

    /* 얼굴 확인 */
    plan.rounds.forEach((round, r) => {
      const left = plan.finalists.filter((n) => !plan.rounds.slice(0, r).some((x) => x.name === n));
      at(() => {
        document.body.dataset.phase = 'final';
        on('caught', false);
        on('lost-on', false);
        body.innerHTML = thief(known);
        zoom(1.25, 1);
        ui.heart(104);
        each(left, 'tense', true);
        say(r ? '공범이 있습니다' : `마지막 ${left.length}명`, r ? `${left.join(', ')} 중에 한 명 더 있습니다.` : '모든 단서가 똑같이 맞습니다.');
      }, 2.2);
      /* 조명이 오간다. 누구에게 멈추는지는 결과와 상관없다 */
      let spot = null;
      for (let k = 0; k < 9; k++) {
        const next = shuffle(left.filter((n) => n !== spot))[0];
        spot = next;
        at(() => { left.forEach((n) => unitOf(n).classList.toggle('spot', n === next)); ui.tick(); if (k === 0) say(null, '누구일까요?'); }, 0.17 + k * 0.05);
      }
      at(() => each(left, 'spot', false), 0);
      for (let c = 0; c <= round.cuts; c++) {
        at(() => { on('empty'); on('lost-on', false); body.innerHTML = thief(known); zoom(1.4 + c * 0.15, 1.2); ui.heart(124 + c * 10); say(c ? '화면이 돌아왔습니다' : '범인이 움직입니다', c ? '아직 뒷모습입니다.' : '워크스테이션을 들어 올렸습니다.'); }, 1.7);
        at(() => { body.innerHTML = thief(known, 1); ui.heart(140 + c * 5); zoom(1.8 + c * 0.2, 1.5); say('고개를 돌립니다', '얼굴이 보이려고 합니다...'); }, 1);
        at(() => { body.innerHTML = thief(known, 3); ui.tick(); }, 0.7);
        at(() => { on('lost-on'); ui.heart(0); say('화면이 끊겼습니다', '...'); }, c === round.cuts ? 2.1 : 1.6);
      }
      at(() => {
        caught++;
        alive = alive.filter((n) => n !== round.name);
        closeup.innerHTML = front(plan.looks[round.name], true);
        closeup.append(el('strong', '', round.name));
        on('lost-on', false);
        on('caught');
        ui.hit(true);
        unitOf(round.name).classList.remove('tense');
        unitOf(round.name).classList.add('guilty');
        ui.count(`검거 ${caught}명`);
        say(`범인은 ${round.name}`, '손에 포장 비닐이 남아 있습니다.');
        if (r === plan.rounds.length - 1) { each(alive, 'tense', false); each(alive, 'out', true); }
      }, 2.8);
    });
    tl.call(ui.done, null, t);
    return { kill: () => { tl.kill(); moves.forEach((m) => m.kill()); } };
  }

  init({
    id: 'warehouse-cctv',
    title: '창고 CCTV',
    lead: '창고에서 출고 대기 중이던 AI 워크스테이션 한 대가 사라졌습니다. CCTV를 돌려 범인을 찾습니다. 얼굴이 찍힌 사람이 오늘 커피를 삽니다.',
    startLabel: 'CCTV 확인',
    emptyHint: '이름을 추가하면 용의자가 됩니다',
    crash: { face: '쿵', main: '워크스테이션은 이미 학습을 돌리고 있습니다.', cause: '합의 조건: 전원에게 커피 제공', who: '범인:' },
    makeUnit,
    play
  });
})();
