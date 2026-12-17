/* 결재 올립니다 화면. 명단·결과 화면은 common/shell.js 가 맡는다. */
(function () {
  'use strict';
  const { init, el } = window.ItsShell;
  const { createTray } = window.ApprovalGame;
  const { shuffle } = window.ItsDraw;

  const PAUSES = [
    '대표님이 서류를 두 번 읽습니다.',
    '대표님이 안경을 고쳐 씁니다.',
    '대표님이 금액에 밑줄을 긋습니다.',
    '대표님이 도장을 들었다 놓습니다.',
    '대표님이 말없이 창밖을 봅니다.',
    '대표님이 "흠" 하셨습니다.'
  ];

  function makeUnit(name) {
    const li = el('li', 'doc');
    const line = el('div', 'sign');
    ['팀장', '본부장', '대표'].forEach((role) => {
      const cell = el('span', 'cell');
      cell.append(el('small', '', role), el('b'));
      line.append(cell);
    });
    const controls = el('div', 'controls');
    controls.dataset.controls = '';
    li.append(el('span', 'doc-title', '커피 구매 품의서'), el('span', 'doc-name', name), line, controls);
    return li;
  }

  function play(names, result, ui) {
    const { calm, unitOf, say } = ui;
    const tray = createTray(result);
    const pauses = shuffle(PAUSES);
    const monitor = document.getElementById('monitor');
    let tl = null;
    let auto = false;
    let busy = false;
    let turn = 0;

    monitor.querySelector('.auto')?.remove();
    const autoBtn = el('button', 'auto', '알아서 전부 결재');
    autoBtn.type = 'button';
    monitor.append(autoBtn);

    const count = () => ui.count(`결재 대기 ${tray.waiting().length}건`);
    const ask = () => say('누구 서류부터 올릴까요?', '자기 서류를 누르세요. 결과는 이미 정해져서 순서는 상관없습니다.');
    const stamp = (name, i, text, cls) => {
      const mark = unitOf(name).querySelectorAll('.cell b')[i];
      mark.textContent = text;
      mark.className = cls || '';
      if (!calm) gsap.from(mark, { scale: 2.6, opacity: 0, duration: 0.18, ease: 'power3.in' });
    };
    const close = (name, rejected) => {
      const unit = unitOf(name);
      unit.classList.remove('now');
      unit.classList.add(rejected ? 'rejected' : 'approved');
      unit.querySelector('.pick')?.remove();
    };

    function next() {
      busy = false;
      document.body.classList.remove('busy');
      /* 남은 사람이 모두 물주로 확정되면 기다리지 않고 이어서 결재한다 */
      if (auto || tray.settled()) submit(shuffle(tray.waiting())[0]);
      else ask();
    }

    function submit(name) {
      if (busy || !tray.waiting().includes(name)) return;
      busy = true;
      document.body.classList.add('busy');
      const unit = unitOf(name);
      unit.classList.add('now');
      unit.scrollIntoView({ block: 'nearest' });
      const pause = pauses[turn++ % pauses.length];
      tl = gsap.timeline();
      say(`${name} 품의서`, '결재 올립니다.');
      tl.call(() => { stamp(name, 0, '승인'); say(null, '팀장님 통과.'); }, null, 0.6);
      tl.call(() => { stamp(name, 1, '승인'); say(null, '본부장님도 통과.'); }, null, 1.3);
      tl.call(() => say(null, pause), null, 2);
      tl.call(() => {
        const { rejected, finished } = tray.open(name);
        stamp(name, 2, rejected ? '반려' : '승인', rejected ? 'no' : '');
        close(name, rejected);
        count();
        if (rejected) say('반려', `${name}, 커피는 직접 사 오세요.`);
        else say('최종 승인', `${name} 커피 면제!`);
        tl.call(finished ? finish : next, null, rejected ? 5.4 : 4.7);
      }, null, 3.5);
      if (auto && names.length > 6) tl.timeScale(1.6);
    }

    /* 물주가 다 나오면 남은 서류는 한꺼번에 승인한다 */
    function finish() {
      const rest = tray.waiting();
      rest.forEach((name) => {
        tray.open(name);
        [0, 1, 2].forEach((i) => stamp(name, i, '승인'));
        close(name, false);
      });
      count();
      if (rest.length) say('나머지 일괄 승인', `${rest.length}명 모두 커피 면제!`);
      tl = gsap.timeline();
      tl.call(ui.done, null, rest.length ? 2 : 0.1);
    }

    names.forEach((name) => {
      const pick = el('button', 'pick');
      pick.type = 'button';
      pick.setAttribute('aria-label', `${name} 결재 올리기`);
      pick.addEventListener('click', () => submit(name));
      unitOf(name).append(pick);
    });
    autoBtn.addEventListener('click', () => {
      auto = true;
      autoBtn.remove();
      if (!busy) next();
    });
    document.body.classList.remove('busy');
    count();
    ask();
    return { kill: () => { if (tl) tl.kill(); busy = true; } };
  }

  init({
    id: 'approval',
    title: '결재 올립니다',
    lead: '각자 커피 품의서를 눌러 결재를 올립니다. 반려된 사람이 오늘 커피를 삽니다.',
    startLabel: '결재 시작',
    emptyHint: '이름을 추가하면 품의서가 놓입니다',
    crash: { face: '반려', main: '커피 구매 품의서가 반려되었습니다.', cause: '반려 사유: 본인이 직접 사 올 것', who: '기안자:' },
    makeUnit,
    play
  });
})();
