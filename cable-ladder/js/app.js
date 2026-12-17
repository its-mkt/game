/* 랜선 사다리 화면. 명단·결과 화면은 common/shell.js 가 맡는다. */
(function () {
  'use strict';
  const { init, el } = window.ItsShell;
  const { buildLadder } = window.LadderGame;
  const NS = 'http://www.w3.org/2000/svg';
  const COLORS = ['#ffd23f', '#ff7a6b', '#5fd6a2', '#6fb7ff', '#ff9ed2', '#ffa552', '#c9b3ff', '#e8eef5'];
  const color = (i) => COLORS[i % COLORS.length];

  function makeUnit(name) {
    const li = el('li', 'port-row');
    const controls = el('div', 'controls');
    controls.dataset.controls = '';
    li.append(el('i', 'jack'), el('span', 'tag', name), controls);
    return li;
  }

  function cablePath(track, colW, rowH) {
    const x = (c) => (c + 0.5) * colW;
    let d = `M${x(track[0])} 0`;
    for (let r = 1; r < track.length; r++) {
      const [a, b, y0, y1] = [x(track[r - 1]), x(track[r]), (r - 1) * rowH, r * rowH];
      const mid = (y0 + y1) / 2;
      d += a === b ? `V${y1}` : `C${a} ${mid} ${b} ${mid} ${b} ${y1}`;
    }
    return d;
  }

  function play(names, result, ui) {
    const { calm, say } = ui;
    const ladder = buildLadder(names, result);
    const stage = document.getElementById('stage');
    const n = names.length;
    const tops = el('div', 'tops');
    const ports = el('div', 'ports');
    [tops, ports].forEach((row) => row.style.setProperty('--n', n));
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    stage.replaceChildren(tops, svg, ports);

    const width = stage.clientWidth - 24;
    const height = Math.max(200, Math.min(430, window.innerHeight - stage.getBoundingClientRect().top - 290));
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const rowH = height / ladder.rows.length;
    const thick = Math.max(4, Math.min(9, width / n / 6));
    const add = (d, cls, stroke) => {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('class', cls);
      p.setAttribute('stroke-width', thick);
      if (stroke) p.setAttribute('stroke', stroke);
      svg.append(p);
      return p;
    };

    const d = {}, tag = {}, cable = {}, port = {};
    names.forEach((name, i) => {
      d[name] = cablePath(ladder.track[name], width / n, rowH);
      add(d[name], 'idle');
      tag[name] = el('span', 'name-tag', name);
      tag[name].style.setProperty('--c', color(i));
      tag[name].style.setProperty('--len', name.length);
      tops.append(tag[name]);
    });
    names.forEach((name, i) => {
      cable[name] = add(d[name], 'live', color(i));
      const len = cable[name].getTotalLength();
      gsap.set(cable[name], { strokeDasharray: len, strokeDashoffset: len });
    });
    const cells = names.map(() => {
      const cell = el('div', 'port');
      cell.append(el('b', '', '?'));
      ports.append(cell);
      return cell;
    });
    names.forEach((name) => { port[name] = cells[ladder.port(name)]; });

    let left = n;
    const count = () => ui.count(`확인 안 된 포트 ${left}개`);
    const open = (name, safe) => {
      left--;
      count();
      port[name].classList.add(safe ? 'ok' : 'coffee');
      port[name].firstChild.textContent = safe ? '면제' : '커피';
      if (safe) [tag[name], cable[name]].forEach((node) => node.classList.add('done'));
      if (!calm) gsap.from(port[name].firstChild, { scale: 1.8, duration: 0.25, ease: 'power3.out' });
    };

    count();
    say('랜선 정리 안 함', '누가 어디에 꽂혔는지 아무도 모릅니다.');
    const tl = gsap.timeline();
    let t = 2.4;

    /* 신호가 선을 따라 내려간다. 중간에 한 번 멈춘다 */
    const cables = names.map((name) => cable[name]);
    const offset = (p) => (i, node) => node.getTotalLength() * (1 - p);
    tl.call(() => say('신호 전송', '이름표 색을 따라 내려가 보세요.'), null, t);
    tl.to(cables, { strokeDashoffset: offset(0.42), duration: 4.2, ease: 'none' }, t);
    t += 4.2;
    tl.call(() => say('스위치 재부팅', '잠깐이면 됩니다. 늘 그렇게 말합니다.'), null, t);
    t += 1.9;
    tl.call(() => say('다시 연결', '하필 여기가 제일 엉켰습니다.'), null, t);
    tl.to(cables, { strokeDashoffset: offset(1), duration: 5.2, ease: 'power1.inOut' }, t);
    t += 5.4;
    tl.call(() => say('전부 연결', '이제 포트를 하나씩 열어 봅니다.'), null, t);
    t += 1.8;

    /* 여는 순서는 추첨에서 나온 무작위 순서다 */
    const gap = ladder.early.length ? Math.min(1.3, 8 / ladder.early.length) : 0;
    ladder.early.forEach((name) => {
      tl.call(() => {
        open(name, true);
        say('연결 정상', `${name} 커피 면제!`);
      }, null, t);
      t += gap;
    });
    t += 0.5;
    const rest = [ladder.survivor, ...result.payers];
    tl.call(() => {
      document.body.dataset.phase = 'final';
      rest.forEach((name) => port[name].classList.add('wait'));
      say(`남은 포트 ${rest.length}개`, `${names.filter((x) => rest.includes(x)).join(', ')} 중 한 명만 면제입니다.`);
    }, null, t);
    t += 3.2;
    tl.call(() => {
      rest.forEach((name) => port[name].classList.remove('wait'));
      open(ladder.survivor, true);
      result.payers.forEach((name) => open(name, false));
      say('커피 포트 발견', `${result.payers.join(', ')} 당첨!`);
    }, null, t);
    tl.call(ui.done, null, t + 2.6);
    return tl;
  }

  init({
    id: 'cable-ladder',
    title: '랜선 사다리',
    lead: '뒤엉킨 랜선을 따라 내려갑니다. 커피 포트에 꽂힌 사람이 오늘 커피를 삽니다.',
    startLabel: '랜선 연결',
    emptyHint: '이름을 추가하면 랜선이 꽂힙니다',
    crash: { face: '!', main: 'IP 주소 대신 커피가 할당되었습니다.', cause: '할당 주소: 192.168.0.커피', who: '사용자:' },
    makeUnit,
    play
  });
})();
