/* 랜섬웨어 해체 화면. 명단·결과 화면은 common/shell.js 가 맡는다. */
(function () {
  'use strict';
  const { init, el } = window.ItsShell;
  const game = window.RansomGame;
  const { shuffle, randomInt } = window.ItsDraw;
  const $ = (id) => document.getElementById(id);

  const LIMIT = 15; // 한 사람에게 주는 시간(초)
  const PULL = 110; // 이만큼 당기면 뽑힌다(px)
  const COLORS = ['#ff5d5d', '#ffd23f', '#3ddc97', '#4cc9f0', '#f78c3b', '#c792ff', '#ffffff', '#ff8fc7'];
  const STALLS = ['진행률이 멈췄습니다.', '서버 팬이 빨라졌습니다.', '화면이 깜빡였습니다.', '알 수 없는 창이 떴다 사라졌습니다.', '어디선가 삐 소리가 났습니다.'];

  function makeUnit(name) {
    const li = el('li', 'agent');
    const controls = el('div', 'controls');
    controls.dataset.controls = '';
    li.append(el('span', 'badge', name), controls);
    return li;
  }

  function play(names, round, ui) {
    const { calm, unitOf, say } = ui;
    const stalls = shuffle(STALLS);
    const rack = $('cables');
    const monitor = $('monitor');
    const digits = $('digits');
    const bar = $('bar');
    let tl = null;
    let auto = false;
    let busy = true;
    let used = 0;

    monitor.querySelector('.auto')?.remove();
    const autoBtn = el('button', 'auto', '알아서 전부 뽑기');
    autoBtn.type = 'button';
    monitor.append(autoBtn);

    const cables = names.map((_, i) => {
      const b = el('button', 'cable');
      b.type = 'button';
      b.style.setProperty('--c', COLORS[i % COLORS.length]);
      b.setAttribute('aria-label', `${i + 1}번 케이블 뽑기`);
      const plug = el('span', 'plug');
      plug.append(el('i', 'head'), el('i', 'cord'));
      b.append(el('span', 'jack'), plug, el('span', 'who', String(i + 1)));
      grab(b, plug, i);
      return b;
    });
    rack.replaceChildren(...cables);
    rack.style.setProperty('--n', names.length);
    rack.style.setProperty('--half', Math.ceil(names.length / 2));
    rack.classList.toggle('many', names.length > 8);

    /* 잡아당기기. 덜 당기고 놓으면 다시 꽂힌다. 그냥 누르거나 엔터를 쳐도 뽑힌다 */
    function grab(b, plug, i) {
      let from = null;
      let moved = false;
      const back = () => {
        from = null;
        b.classList.remove('held');
        gsap.to(plug, { x: 0, y: 0, duration: 0.25, ease: 'back.out(3)', overwrite: true });
      };
      b.addEventListener('pointerdown', (e) => {
        moved = false;
        if (busy || b.disabled || e.button) return;
        from = e.clientY;
        b.setPointerCapture(e.pointerId);
        b.classList.add('held');
      });
      b.addEventListener('pointermove', (e) => {
        if (from === null) return;
        if (busy) { back(); return; }
        const d = Math.max(0, e.clientY - from);
        if (d > 6) moved = true;
        const p = Math.min(1, d / PULL);
        gsap.set(plug, { y: d * 0.35, x: calm ? 0 : (Math.random() - 0.5) * 7 * p });
        if (p < 1) return;
        from = null;
        pull(i);
      });
      b.addEventListener('pointerup', () => { if (from !== null) back(); });
      b.addEventListener('pointercancel', () => { if (from !== null) back(); });
      b.addEventListener('click', () => { if (!moved) pull(i); moved = false; });
    }

    const remain = () => game.free(round).length;
    const count = () => ui.count(`남은 케이블 ${remain()}개${game.left(round) ? ui.odds(game.left(round), remain()) : ''}`);
    /* 남은 케이블이 줄수록 심장이 빨라진다 */
    const pace = () => Math.round(80 + 50 * (1 - (remain() - 1) / names.length));
    const clock = (v) => { digits.textContent = `00:${String(v).padStart(2, '0')}`; };
    const progress = (v) => { bar.style.width = `${v}%`; };
    const random = () => shuffle(game.free(round))[0];

    function next() {
      const name = game.now(round);
      const sure = remain() === game.left(round);
      const hands = !auto && !sure;
      busy = !hands;
      document.body.classList.toggle('ready', hands);
      document.body.classList.remove('hurry');
      names.forEach((n) => unitOf(n).classList.toggle('now', n === name));
      count();
      clock(LIMIT);
      progress(0);
      ui.heart(pace() - 14);
      say(`${name} 차례`, sure ? '남은 케이블이 전부 함정입니다.' : '케이블을 하나 골라 아래로 잡아당기세요.');
      tl = gsap.timeline();
      if (!hands) {
        tl.call(() => { busy = false; pull(random()); }, null, sure ? 2 : 0.6);
        return;
      }
      for (let s = 1; s <= LIMIT; s++) {
        tl.call(() => {
          const v = LIMIT - s;
          clock(v);
          if (v > 5 || !v) return;
          ui.tick();
          if (v < 5) return;
          document.body.classList.add('hurry');
          ui.heart(pace() + 24);
          say(null, `${name}, 시간이 없습니다!`);
        }, null, s);
      }
      tl.call(() => {
        say('시간 초과', '서버가 아무 케이블이나 뱉어냅니다.');
        pull(random(), true);
      }, null, LIMIT + 0.1);
    }

    function pull(i, late) {
      if (busy || cables[i].disabled) return;
      busy = true;
      tl.kill();
      const b = cables[i];
      const size = remain();
      const speed = pace();
      const { name, trapped, finished } = game.pull(round, i);
      ui.save();
      document.body.classList.remove('ready', 'hurry');
      b.disabled = true;
      b.classList.remove('held');
      b.classList.add('testing');
      b.querySelector('.who').textContent = name;
      ui.pop();
      tl = gsap.timeline();
      tl.to(b.querySelector('.plug'), { y: 420, rotation: 12, duration: calm ? 0.01 : 0.5, ease: 'power2.in' }, 0);
      if (!late) say('뽁', `${name}, 뽑았습니다. 차단됐는지 확인합니다.`);
      ui.heart(speed + 10);

      /* 확인 중. 멈추는 위치, 횟수, 문구는 결과와 무관하다 */
      const bars = { v: 0 };
      const to = (v, duration, at) => tl.to(bars, { v, duration, ease: 'none', onUpdate: () => progress(bars.v) }, at);
      let t = 0.8;
      const stops = size > 8 ? randomInt(2) : 1 + randomInt(2);
      for (let k = 0; k < stops; k++) {
        to(35 + k * 30 + randomInt(25), 0.7, t);
        t += 0.7;
        const line = stalls[used++ % stalls.length];
        tl.call(() => { ui.tick(); ui.heart(speed + 22 + k * 10); say('확인 중', line); }, null, t);
        t += 1.2;
      }
      to(99, 0.5, t);
      t += 0.5;
      tl.call(() => { ui.heart(0); say('99%', '...'); }, null, t);
      t += 1.5;
      tl.call(() => {
        const unit = unitOf(name);
        progress(100);
        b.classList.remove('testing');
        unit.classList.remove('now');
        b.classList.add(trapped ? 'trap' : 'safe');
        unit.classList.add(trapped ? 'trap' : 'safe');
        ui.hit(trapped);
        count();
        if (!trapped) {
          say('차단 성공', `${name} 커피 면제!`);
          tl.call(next, null, t + 1.2);
          return;
        }
        document.body.dataset.event = 'locked';
        digits.textContent = '잠김';
        say('함정이었습니다', `${name}, 모든 파일이 암호화됩니다.`);
        if (finished) {
          tl.call(finish, null, t + 3);
          return;
        }
        tl.call(() => {
          delete document.body.dataset.event;
          say('백업으로 복구했습니다', `함정이 아직 ${game.left(round)}개 남았습니다.`);
        }, null, t + 3);
        tl.call(next, null, t + 5);
      }, null, t);
      tl.timeScale(size > 10 ? 1.5 : size > 6 ? 1.2 : 1);
    }

    /* 함정이 다 나오면 남은 사람은 뽑지 않아도 된다 */
    function finish() {
      const rest = round.order.slice(round.pulled.length);
      rest.forEach((n) => unitOf(n).classList.add('safe'));
      if (rest.length) say('해체 종료', `남은 ${rest.length}명은 안 뽑아도 됩니다. 커피 면제!`);
      tl = gsap.timeline();
      tl.call(ui.done, null, rest.length ? 1.8 : 0.1);
    }

    autoBtn.addEventListener('click', () => {
      auto = true;
      autoBtn.remove();
      if (busy) return;
      tl.kill();
      next();
    });

    count();
    clock(LIMIT);
    progress(0);
    document.body.classList.remove('ready', 'hurry');
    ui.heart(64);
    say('고객사 서버가 감염됐습니다', round.traps.length > 1 ? `케이블 중 ${round.traps.length}개가 함정입니다.` : '케이블 중 하나가 함정입니다.');
    tl = gsap.timeline();
    tl.call(next, null, 2.4);
    return {
      kill: () => {
        busy = true;
        tl.kill();
        document.body.classList.remove('ready', 'hurry');
      }
    };
  }

  init({
    id: 'ransomware',
    title: '랜섬웨어 해체',
    lead: `고객사 서버에 꽂힌 케이블을 차례대로 하나씩 뽑습니다. 제한 시간은 ${LIMIT}초. 함정 케이블을 뽑은 사람이 오늘 커피를 삽니다.`,
    startLabel: '해체 시작',
    emptyHint: '이름을 추가하면 대응팀에 들어갑니다',
    crash: { face: '잠김', main: '모든 파일이 암호화되었습니다.', cause: '복구 비용: 커피 전원 분', who: '케이블을 뽑은 사람:' },
    makeUnit,
    live: game,
    play
  });
})();
