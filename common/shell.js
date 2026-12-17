/*
 * 게임 공통 틀: 명단·물주 수 입력, 중계 화면, 결과(견적서). 게임은 목록 한 줄의 모양과 진행 연출만 만든다.
 *
 * ItsShell.init({
 *   id, title, lead, startLabel, emptyHint,
 *   crash: { face, main, cause, who },      결과 직전 전체 화면 문구
 *   makeUnit(name) → <li>,                  [data-controls] 안에 참가·삭제 버튼이 들어간다
 *   live: { start(names, 물주 수), settle(round) → 물주 이름들 },
 *     직접 고른 것이 결과가 되는 게임만 쓴다. play 는 result 대신 round 를 받아 바꾸고 ui.save() 로 저장한다.
 *     건너뛰기·새로고침은 settle 이 마무리한다
 *   play(names, result, ui) → gsap 타임라인 (또는 kill() 이 있는 객체). 끝나면 ui.done() 을 부른다
 * })
 */
(function () {
  'use strict';
  const { MAX_PLAYERS, draw } = window.ItsDraw;
  const thrill = window.ItsThrill;
  const $ = (id) => document.getElementById(id);
  const KEY = 'its-game';
  const MIN_SLOTS = 8;
  const NAME_MAX = 12;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* 창이 가려지면 브라우저가 화면을 1초에 한 번만 그린다. 그때도 게임은 실제 시간대로 흐르게 한다 (GSAP 기본값은 느려짐) */
  gsap.ticker.lagSmoothing(2000, 33);

  const SIDE = `
    <div class="order" id="setup">
      <h1 id="gameTitle"></h1>
      <p class="lead" id="gameLead"></p>
      <form id="addForm" class="add">
        <label for="nameInput">참가자 이름</label>
        <div class="add-row">
          <input id="nameInput" type="text" autocomplete="off" placeholder="쉼표로 여러 명 입력" aria-describedby="message">
          <button type="submit">추가</button>
        </div>
      </form>
      <fieldset class="payers">
        <legend>커피 살 사람</legend>
        <div class="payer-row" id="payerRow">
          <label><input type="radio" name="payers" value="1"><span>1명</span></label>
          <label><input type="radio" name="payers" value="2"><span>2명</span></label>
          <label><input type="radio" name="payers" value="3"><span>3명</span></label>
        </div>
      </fieldset>
      <p class="odds" id="odds"></p>
      <button type="button" class="start" id="startBtn"></button>
      <p class="message" id="message" role="status"></p>
    </div>
    <div class="monitor" id="monitor" hidden>
      <div class="screen">
        <p class="count" id="count"></p>
        <h2 id="headline"></h2>
        <p class="line" id="line" aria-live="polite"></p>
      </div>
      <button type="button" class="skip" id="skipBtn">결과 바로 보기</button>
    </div>`;

  const RESULT = `
    <div class="crash" id="crash">
      <p class="crash-face" id="crashFace" aria-hidden="true"></p>
      <p class="crash-main" id="crashMain"></p>
      <p id="crashCause"></p>
      <p><span id="crashWho"></span><strong id="crashName"></strong></p>
      <p id="crashProgress"></p>
    </div>
    <div class="quote-wrap" id="quoteWrap">
      <article class="quote" id="quote">
        <h2 id="resultTitle" tabindex="-1">커피 견적서</h2>
        <p class="quote-no" id="quoteNo"></p>
        <div class="buyer">
          <p>공급받는 자</p>
          <p class="buyer-name" id="buyerName"></p>
          <span class="stamp" id="stamp" aria-hidden="true">당첨</span>
        </div>
        <table>
          <thead><tr><th scope="col">품목</th><th scope="col">수량</th><th scope="col">납기</th></tr></thead>
          <tbody><tr><td>커피 (메뉴 자유)</td><td id="qty"></td><td>즉시</td></tr></tbody>
        </table>
        <p class="terms" id="terms"></p>
        <p class="issuer">아이티스정보통신 커피 내기 담당</p>
        <div class="actions">
          <button type="button" class="start" id="againBtn">한 판 더</button>
          <button type="button" class="plain" id="editBtn">명단 바꾸기</button>
          <a class="plain" href="../index.html">다른 게임 하기</a>
        </div>
      </article>
    </div>`;

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  /* 어느 화면에서든 목록이나 다른 게임으로 갈 수 있다. 진행 중에 나가도 결과는 저장돼 있어 돌아오면 그대로 나온다 */
  function buildBar(current) {
    const bar = el('header', 'bar');
    const home = el('a', 'bar-home', '게임 목록');
    home.href = '../index.html';
    const nav = el('nav');
    nav.setAttribute('aria-label', '게임 바로 가기');
    window.ITS_GAMES.forEach((g, i) => {
      const a = el('a');
      a.href = `../${g.id}/index.html`;
      a.title = g.name;
      if (g.id === current) a.setAttribute('aria-current', 'page');
      a.append(el('b', '', String(i + 1)), el('span', '', g.name));
      nav.append(a);
    });

    /* 좁은 화면: 햄버거를 누르면 같은 링크가 사이드바로 나온다 */
    const burger = el('button', 'burger');
    burger.type = 'button';
    burger.setAttribute('aria-label', '메뉴 열기');
    burger.setAttribute('aria-haspopup', 'dialog');
    burger.append(el('i'));
    const now = el('span', 'bar-now', window.ITS_GAMES.find((g) => g.id === current).name);
    const menu = el('dialog', 'menu');
    menu.setAttribute('aria-label', '게임 메뉴');
    const close = el('button', 'menu-close', '닫기');
    close.type = 'button';
    const inner = el('div', 'menu-in');
    inner.append(close, home.cloneNode(true), nav.cloneNode(true));
    menu.append(inner);
    burger.addEventListener('click', () => menu.showModal());
    close.addEventListener('click', () => menu.close());
    menu.addEventListener('click', (e) => { if (e.target === menu) menu.close(); }); // 바깥 어두운 곳
    matchMedia('(min-width:861px)').addEventListener('change', () => menu.close());
    addEventListener('pageshow', () => menu.close()); // 뒤로 가기로 돌아왔을 때

    bar.append(burger, now, home, nav, thrill.button);
    document.body.prepend(bar, menu);
  }

  function init(game) {
    buildBar(game.id);
    $('side').innerHTML = SIDE;
    const dialog = el('div', 'result');
    dialog.id = 'result';
    dialog.hidden = true;
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-labelledby', 'resultTitle');
    dialog.innerHTML = RESULT;
    document.body.append(dialog);
    $('gameTitle').textContent = game.title;
    $('gameLead').textContent = game.lead;
    $('startBtn').textContent = game.startLabel;
    $('crashFace').textContent = game.crash.face;
    $('crashMain').textContent = game.crash.main;
    $('crashCause').textContent = game.crash.cause;
    $('crashWho').textContent = game.crash.who;

    /* 모든 게임이 같은 명단을 쓴다. pending 은 아직 공개하지 않은 결과 (게임별) */
    const state = { players: [], payers: 1, day: '', games: 0, pending: {} };
    try {
      const saved = localStorage.getItem(KEY) || localStorage.getItem('coffee-survival'); // 옛 이름으로 저장된 명단도 이어 쓴다
      Object.assign(state, JSON.parse(saved) || {});
    } catch (e) { /* 저장값이 깨졌으면 새로 시작 */ }
    if (!state.pending || state.pending.payers) state.pending = {};
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 저장이 막혀도 게임은 된다 */ } };

    let tl = null;
    const present = () => state.players.filter((p) => p.on).map((p) => p.name);
    const unitOf = (name) => [...$('units').children].find((n) => n.dataset.name === name);

    function renderList(names, withControls) {
      const units = names.map((name) => {
        const li = game.makeUnit(name);
        li.dataset.name = name;
        if (!withControls) return li;
        const { on } = state.players.find((p) => p.name === name);
        li.classList.toggle('off', !on);
        const toggle = el('button', '', on ? '참가' : '빠짐');
        toggle.type = 'button';
        toggle.dataset.act = 'toggle';
        toggle.setAttribute('aria-pressed', on);
        toggle.setAttribute('aria-label', `${name} 참가`);
        const remove = el('button', '', '삭제');
        remove.type = 'button';
        remove.dataset.act = 'remove';
        remove.setAttribute('aria-label', `${name} 삭제`);
        li.querySelector('[data-controls]').append(toggle, remove);
        return li;
      });
      const list = $('units');
      const slots = Math.max(MIN_SLOTS, units.length);
      list.style.setProperty('--slots', slots);
      list.replaceChildren(...units);
      for (let i = units.length; i < slots; i++) {
        const hint = !units.length && i === 0;
        const slot = el('li', hint ? 'slot hint' : 'slot', hint ? game.emptyHint : null);
        if (!hint) slot.setAttribute('aria-hidden', 'true');
        list.append(slot);
      }
    }

    function renderSetup() {
      renderList(state.players.map((p) => p.name), true);
      const n = present().length;
      const most = Math.max(1, Math.min(3, n - 1));
      const payers = Math.min(state.payers, most);
      document.querySelectorAll('[name=payers]').forEach((r) => {
        r.disabled = Number(r.value) > most;
        r.checked = Number(r.value) === payers;
      });
      const pct = Math.round((payers / n) * 1000) / 10;
      $('odds').textContent = n < 2 ? '2명부터 시작할 수 있습니다.' : `${n}명 참가, 당첨 확률은 모두 똑같이 ${pct}%`;
      $('startBtn').disabled = n < 2;
    }

    function showSetup() {
      document.body.dataset.phase = 'setup';
      $('result').hidden = true;
      $('room').inert = false;
      $('monitor').hidden = true;
      $('setup').hidden = false;
      $('message').textContent = '';
      renderSetup();
    }

    function addNames(raw) {
      const problems = [];
      raw.split(/[,\n\t]/).map((s) => s.trim()).filter(Boolean).forEach((name) => {
        if (name.length > NAME_MAX) problems.push(`이름은 ${NAME_MAX}자까지 넣을 수 있습니다: ${name}`);
        else if (state.players.some((p) => p.name === name)) problems.push(`이미 있는 이름입니다: ${name}`);
        else if (state.players.length >= MAX_PLAYERS) problems.push(`자리가 가득 찼습니다. ${MAX_PLAYERS}명까지 됩니다.`);
        else state.players.push({ name, on: true });
      });
      save();
      renderSetup();
      $('message').textContent = problems[0] || '';
    }

    const ui = {
      calm,
      unitOf,
      /* 심장 박동·충격·똑딱 (common/thrill.js) */
      heart: thrill.heart,
      hit: thrill.hit,
      tick: thrill.tick,
      ring: thrill.ring,
      pop: thrill.pop,
      /* live 게임이 진행 상황을 바꿀 때마다 부른다 */
      save,
      /* 지금 남은 사람이 걸릴 확률. 실제 확률 그대로다 */
      odds: (payers, left) => (left > payers ? `, 걸릴 확률 ${Math.round((payers / left) * 100)}%` : ''),
      count: (text) => { $('count').textContent = text; },
      say: (title, line) => {
        if (title != null) $('headline').textContent = title;
        $('line').textContent = line;
      },
      done: () => reveal(true)
    };

    function start() {
      thrill.unlock();
      const names = present();
      const payerCount = Math.min(state.payers, 3, names.length - 1);
      const result = game.live ? game.live.start(names, payerCount) : draw(names, payerCount);
      const now = new Date();
      const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((v) => String(v).padStart(2, '0')).join('');
      state.games = state.day === day ? state.games + 1 : 1;
      state.day = day;
      /* 시작하자마자 저장한다. 새로고침해도 같은 결과가 나온다. */
      state.pending[game.id] = { payers: result.payers, round: game.live ? result : undefined, total: names.length, no: `커피-${day}-${String(state.games).padStart(2, '0')}`, game: state.games };
      save();
      document.body.dataset.phase = 'play';
      $('result').hidden = true;
      $('room').inert = false;
      $('setup').hidden = true;
      $('monitor').hidden = false;
      renderList(names, false);
      window.scrollTo(0, 0);
      tl = game.play(names, result, ui);
    }

    function reveal(withCrash) {
      if (tl) { tl.kill(); tl = null; }
      thrill.stop();
      if (withCrash) thrill.hit(true);
      delete document.body.dataset.event;
      const r = state.pending[game.id];
      if (game.live) { r.payers = game.live.settle(r.round); save(); }
      const who = r.payers.join(', ');
      $('crashName').textContent = who;
      $('quoteNo').textContent = `${r.no} (오늘 ${r.game}번째 판)`;
      $('buyerName').textContent = who;
      $('qty').textContent = `${r.total}잔`;
      $('terms').textContent = r.payers.length > 1
        ? `${r.payers.length}명이 나눠서 냅니다. 유효기간은 오늘까지입니다.`
        : '전액 부담 조건입니다. 유효기간은 오늘까지입니다.';
      $('result').hidden = false;
      $('result').scrollTop = 0;
      $('room').inert = true;
      $('crash').hidden = !withCrash;
      $('quoteWrap').hidden = withCrash;
      if (!withCrash) { showQuote(); return; }
      const progress = { v: 0 };
      gsap.to(progress, {
        v: 100, duration: 3.2, ease: 'power1.in',
        onUpdate: () => { $('crashProgress').textContent = `견적서 작성 중 ${Math.round(progress.v)}%`; },
        onComplete: showQuote
      });
    }

    function showQuote() {
      $('crash').hidden = true;
      $('quoteWrap').hidden = false;
      delete state.pending[game.id];
      save();
      $('resultTitle').focus({ preventScroll: true });
      if (calm) return;
      gsap.from('#quote', { y: 60, duration: 0.5, ease: 'power3.out', clearProps: 'transform' });
      gsap.fromTo('#stamp', { scale: 3, opacity: 0 }, { scale: 1, opacity: 1, delay: 0.7, duration: 0.25, ease: 'power3.in' });
    }

    $('addForm').addEventListener('submit', (e) => {
      e.preventDefault();
      addNames($('nameInput').value);
      $('nameInput').value = '';
      $('nameInput').focus();
    });
    /* 엑셀·메신저에서 줄바꿈으로 된 명단을 붙여 넣으면 바로 추가한다 */
    $('nameInput').addEventListener('paste', (e) => {
      const text = e.clipboardData.getData('text').trim();
      if (!/[\n\t]/.test(text)) return;
      e.preventDefault();
      addNames(text);
    });
    $('units').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const { act } = btn.dataset;
      const { name } = btn.closest('li').dataset;
      const i = state.players.findIndex((p) => p.name === name);
      if (act === 'remove') state.players.splice(i, 1);
      else state.players[i].on = !state.players[i].on;
      save();
      $('message').textContent = '';
      renderSetup();
      const next = act === 'toggle' ? unitOf(name).querySelector('[data-act=toggle]') : $('startBtn');
      next.focus({ preventScroll: true });
    });
    $('payerRow').addEventListener('change', (e) => { state.payers = Number(e.target.value); save(); renderSetup(); });
    $('startBtn').addEventListener('click', start);
    $('skipBtn').addEventListener('click', () => reveal(false));
    $('againBtn').addEventListener('click', () => (present().length < 2 ? showSetup() : start()));
    $('editBtn').addEventListener('click', showSetup);

    showSetup();
    if (state.pending[game.id]) reveal(false);
  }

  window.ItsShell = { init, el };
})();
