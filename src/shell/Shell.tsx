/*
 * 게임 공통 틀: 명단·물주 수 입력, 중계 화면, 결과(견적서). 게임은 무대(Room)·목록 한 줄(makeUnit)·연출(play)만 만든다.
 * 연출 코드는 화면 요소를 직접 바꾸므로, 참가자 목록(<ol id="units">)은 리액트가 아니라 여기서 직접 그린다.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ClipboardEvent, FormEvent, MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { gsap } from 'gsap';
import { MAX_PLAYERS, draw } from '../common/draw';
import { el } from '../common/dom';
import * as thrill from '../common/thrill';
import Bar from './Bar';
import { load, save as persist } from './store';
import type { SavedState } from './store';
import type { GameConfig, LiveRound, Running, Ui } from './types';

const MIN_SLOTS = 8;
const NAME_MAX = 12;
const { calm } = thrill;
/* 창이 가려지면 브라우저가 화면을 1초에 한 번만 그린다. 그때도 게임은 실제 시간대로 흐르게 한다 (GSAP 기본값은 느려짐) */
gsap.ticker.lagSmoothing(2000, 33);

type Phase = 'setup' | 'play';
interface Monitor { count: string; headline: string; line: string }
/* 결과 화면에 보여 줄 내용. 견적서를 보여 주면 저장된 결과는 지우므로 여기 따로 둔다 */
interface Reveal { crash: boolean; quote: boolean; who: string; payerCount: number; no: string; game: number; total: number }

export default function Shell({ game }: { game: GameConfig }) {
  const { Room } = game;
  const state = useState<SavedState>(load)[0];
  const save = useCallback(() => persist(state), [state]);
  /* 명단이 바뀔 때마다 다시 그리기 위한 번호 */
  const [version, setVersion] = useState(0);
  const bump = () => setVersion((v) => v + 1);
  const [phase, setPhase] = useState<Phase>('setup');
  const [message, setMessage] = useState('');
  const [monitor, setMonitor] = useState<Monitor>({ count: '', headline: '', line: '' });
  const [reveal, setReveal] = useState<Reveal | null>(null);

  const units = useRef<HTMLOListElement>(null);
  const room = useRef<HTMLElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const startBtn = useRef<HTMLButtonElement>(null);
  const resultTitle = useRef<HTMLHeadingElement>(null);
  const quote = useRef<HTMLElement>(null);
  const stamp = useRef<HTMLSpanElement>(null);
  const running = useRef<Running | null>(null);
  const progressText = useRef<HTMLParagraphElement>(null);

  const present = () => state.players.filter((p) => p.on).map((p) => p.name);
  const unitOf = (name: string) => [...(units.current?.children ?? [])].find((n) => (n as HTMLElement).dataset.name === name) as HTMLElement;

  /* 참가자 목록. 설정 중에는 참가·삭제 버튼을 붙이고, 게임 중에는 연출 코드가 직접 바꾼다 */
  const renderList = useCallback((names: string[], withControls: boolean) => {
    const list = units.current;
    if (!list) return;
    const items = names.map((name) => {
      const li = game.makeUnit(name);
      li.dataset.name = name;
      if (!withControls) return li;
      const on = state.players.find((p) => p.name === name)?.on ?? true;
      li.classList.toggle('off', !on);
      const toggle = el('button', '', on ? '참가' : '빠짐');
      toggle.type = 'button';
      toggle.dataset.act = 'toggle';
      toggle.setAttribute('aria-pressed', String(on));
      toggle.setAttribute('aria-label', `${name} 참가`);
      const remove = el('button', '', '삭제');
      remove.type = 'button';
      remove.dataset.act = 'remove';
      remove.setAttribute('aria-label', `${name} 삭제`);
      li.querySelector('[data-controls]')?.append(toggle, remove);
      return li;
    });
    const slots = Math.max(MIN_SLOTS, items.length);
    list.style.setProperty('--slots', String(slots));
    list.replaceChildren(...items);
    for (let i = items.length; i < slots; i++) {
      const hint = !items.length && i === 0;
      const slot = el('li', hint ? 'slot hint' : 'slot', hint ? game.emptyHint : null);
      if (!hint) slot.setAttribute('aria-hidden', 'true');
      list.append(slot);
    }
  }, [game, state]);

  /* 설정 화면에서는 명단이 바뀔 때마다 목록을 다시 그린다 */
  useLayoutEffect(() => {
    if (phase === 'setup') renderList(state.players.map((p) => p.name), true);
  }, [phase, version, renderList, state]);

  useEffect(() => { document.body.dataset.phase = phase; }, [phase]);
  useLayoutEffect(() => { game.mount?.(); }, [game]);
  useEffect(() => { if (room.current) room.current.inert = !!reveal; }, [reveal]);

  const n = present().length;
  const most = Math.max(1, Math.min(3, n - 1));
  const payers = Math.min(state.payers, most);
  const pct = Math.round((payers / n) * 1000) / 10;

  function addNames(raw: string) {
    const problems: string[] = [];
    raw.split(/[,\n\t]/).map((s) => s.trim()).filter(Boolean).forEach((name) => {
      if (name.length > NAME_MAX) problems.push(`이름은 ${NAME_MAX}자까지 넣을 수 있습니다: ${name}`);
      else if (state.players.some((p) => p.name === name)) problems.push(`이미 있는 이름입니다: ${name}`);
      else if (state.players.length >= MAX_PLAYERS) problems.push(`자리가 가득 찼습니다. ${MAX_PLAYERS}명까지 됩니다.`);
      else state.players.push({ name, on: true });
    });
    save();
    bump();
    setMessage(problems[0] || '');
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const input = nameInput.current;
    if (!input) return;
    addNames(input.value);
    input.value = '';
    input.focus();
  }

  /* 엑셀·메신저에서 줄바꿈으로 된 명단을 붙여 넣으면 바로 추가한다 */
  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData('text').trim();
    if (!/[\n\t]/.test(text)) return;
    e.preventDefault();
    addNames(text);
  }

  function onUnitsClick(e: MouseEvent<HTMLOListElement>) {
    if (phase !== 'setup') return;
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (!btn) return;
    const { act } = btn.dataset;
    const name = btn.closest<HTMLElement>('li')?.dataset.name;
    const i = state.players.findIndex((p) => p.name === name);
    if (i < 0 || !name) return;
    if (act === 'remove') state.players.splice(i, 1);
    else state.players[i].on = !state.players[i].on;
    save();
    setMessage('');
    flushSync(bump);
    const next = act === 'toggle' ? unitOf(name)?.querySelector<HTMLElement>('[data-act=toggle]') : startBtn.current;
    next?.focus({ preventScroll: true });
  }

  function showSetup() {
    setReveal(null);
    setMessage('');
    setPhase('setup');
    bump();
  }

  const showQuote = useCallback(() => {
    delete state.pending[game.id];
    save();
    flushSync(() => setReveal((r) => (r ? { ...r, quote: true } : r)));
    resultTitle.current?.focus({ preventScroll: true });
    if (calm) return;
    if (quote.current) gsap.from(quote.current, { y: 60, duration: 0.5, ease: 'power3.out', clearProps: 'transform' });
    if (stamp.current) gsap.fromTo(stamp.current, { scale: 3, opacity: 0 }, { scale: 1, opacity: 1, delay: 0.7, duration: 0.25, ease: 'power3.in' });
  }, [game.id, save, state]);

  const showResult = useCallback((withCrash: boolean) => {
    running.current?.kill();
    running.current = null;
    thrill.stop();
    if (withCrash) thrill.hit(true);
    delete document.body.dataset.event;
    const r = state.pending[game.id];
    if (game.live && r.round) { r.payers = game.live.settle(r.round); save(); }
    setReveal({ crash: withCrash, quote: false, who: r.payers.join(', '), payerCount: r.payers.length, no: r.no, game: r.game, total: r.total });
    if (!withCrash) { queueMicrotask(showQuote); return; }
    const progress = { v: 0 };
    gsap.to(progress, {
      v: 100, duration: 3.2, ease: 'power1.in',
      /* 매 프레임 다시 그리지 않도록 글자만 바꾼다 */
      onUpdate: () => { if (progressText.current) progressText.current.textContent = `견적서 작성 중 ${Math.round(progress.v)}%`; },
      onComplete: showQuote
    });
  }, [game, save, showQuote, state]);

  function start() {
    thrill.unlock();
    const names = present();
    const payerCount = payers;
    const result = game.live ? game.live.start(names, payerCount) : draw(names, payerCount);
    const now = new Date();
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((v) => String(v).padStart(2, '0')).join('');
    state.games = state.day === day ? state.games + 1 : 1;
    state.day = day;
    /* 시작하자마자 저장한다. 새로고침해도 같은 결과가 나온다. */
    state.pending[game.id] = {
      payers: (result.payers as string[] | undefined) ?? [],
      round: game.live ? (result as LiveRound) : undefined,
      total: names.length,
      no: `커피-${day}-${String(state.games).padStart(2, '0')}`,
      game: state.games
    };
    save();
    /* 연출이 화면 크기를 재므로 게임 화면으로 바꾼 뒤에 시작한다 */
    document.body.dataset.phase = 'play';
    flushSync(() => {
      setReveal(null);
      setMonitor({ count: '', headline: '', line: '' });
      setPhase('play');
    });
    renderList(names, false);
    window.scrollTo(0, 0);
    const ui: Ui = {
      calm,
      unitOf,
      heart: thrill.heart,
      hit: thrill.hit,
      tick: thrill.tick,
      ring: thrill.ring,
      pop: thrill.pop,
      save,
      odds: (p, left) => (left > p ? `, 걸릴 확률 ${Math.round((p / left) * 100)}%` : ''),
      count: (text) => setMonitor((m) => ({ ...m, count: text })),
      say: (title, line) => setMonitor((m) => ({ ...m, headline: title ?? m.headline, line })),
      done: () => showResult(true)
    };
    running.current = game.play(names, result, ui);
    thrill.music();
  }

  /* 진행 중에 나갔다 돌아오면 저장된 결과를 바로 보여 준다 */
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current) return;
    resumed.current = true;
    if (state.pending[game.id]) showResult(false);
  }, [game.id, showResult, state]);

  useEffect(() => () => { running.current?.kill(); }, []);

  return (
    <>
      <Bar current={game.id} />
      <main className="room" id="room" ref={room}>
        <Room units={<ol className="units" id="units" ref={units} onClick={onUnitsClick} />} />
        <section className="side" id="side">
          <div className="order" id="setup" hidden={phase !== 'setup'}>
            <h1 id="gameTitle">{game.title}</h1>
            <p className="lead" id="gameLead">{game.lead}</p>
            <form id="addForm" className="add" onSubmit={onSubmit}>
              <label htmlFor="nameInput">참가자 이름</label>
              <div className="add-row">
                <input id="nameInput" ref={nameInput} type="text" autoComplete="off" placeholder="쉼표로 여러 명 입력" aria-describedby="message" onPaste={onPaste} />
                <button type="submit">추가</button>
              </div>
            </form>
            <fieldset className="payers">
              <legend>커피 살 사람</legend>
              <div className="payer-row" id="payerRow">
                {[1, 2, 3].map((v) => (
                  <label key={v}>
                    <input type="radio" name="payers" value={v} disabled={v > most} checked={v === payers}
                      onChange={() => { state.payers = v; save(); bump(); }} />
                    <span>{v}명</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="odds" id="odds">{n < 2 ? '2명부터 시작할 수 있습니다.' : `${n}명 참가, 당첨 확률은 모두 똑같이 ${pct}%`}</p>
            <button type="button" className="start" id="startBtn" ref={startBtn} disabled={n < 2} onClick={start}>{game.startLabel}</button>
            <p className="message" id="message" role="status">{message}</p>
          </div>
          <div className="monitor" id="monitor" hidden={phase !== 'play'}>
            <div className="screen">
              <p className="count" id="count">{monitor.count}</p>
              <h2 id="headline">{monitor.headline}</h2>
              <p className="line" id="line" aria-live="polite">{monitor.line}</p>
            </div>
          </div>
        </section>
      </main>

      <div className="result" id="result" hidden={!reveal} role="dialog" aria-labelledby="resultTitle">
        <div className="crash" id="crash" hidden={!reveal?.crash || reveal.quote}>
          <p className="crash-face" id="crashFace" aria-hidden="true">{game.crash.face}</p>
          <p className="crash-main" id="crashMain">{game.crash.main}</p>
          <p id="crashCause">{game.crash.cause}</p>
          <p><span id="crashWho">{game.crash.who}</span><strong id="crashName">{reveal?.who}</strong></p>
          <p id="crashProgress" ref={progressText}>견적서 작성 중 0%</p>
        </div>
        <div className="quote-wrap" id="quoteWrap" hidden={!reveal?.quote}>
          <article className="quote" id="quote" ref={quote}>
            <h2 id="resultTitle" tabIndex={-1} ref={resultTitle}>커피 견적서</h2>
            <p className="quote-no" id="quoteNo">{reveal ? `${reveal.no} (오늘 ${reveal.game}번째 판)` : ''}</p>
            <div className="buyer">
              <p>공급받는 자</p>
              <p className="buyer-name" id="buyerName">{reveal?.who}</p>
              <span className="stamp" id="stamp" aria-hidden="true" ref={stamp}>당첨</span>
            </div>
            <table>
              <thead><tr><th scope="col">품목</th><th scope="col">수량</th><th scope="col">납기</th></tr></thead>
              <tbody><tr><td>커피 (메뉴 자유)</td><td id="qty">{reveal ? `${reveal.total}잔` : ''}</td><td>즉시</td></tr></tbody>
            </table>
            <p className="terms" id="terms">
              {reveal && reveal.payerCount > 1
                ? `${reveal.payerCount}명이 나눠서 냅니다. 유효기간은 오늘까지입니다.`
                : '전액 부담 조건입니다. 유효기간은 오늘까지입니다.'}
            </p>
            <p className="issuer">아이티스정보통신 커피 내기 담당</p>
            <div className="actions">
              <button type="button" className="start" id="againBtn" onClick={() => (present().length < 2 ? showSetup() : start())}>한 판 더</button>
              <button type="button" className="plain" id="editBtn" onClick={showSetup}>명단 바꾸기</button>
              <a className="plain" href="../index.html">다른 게임 하기</a>
            </div>
          </article>
        </div>
      </div>
    </>
  );
}
