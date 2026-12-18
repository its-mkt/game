// @ts-nocheck -- 옮겨 온 연출 코드. 화면 요소를 직접 다룬다. 타입은 단계적으로 붙인다
/* 칩 낙하 화면. 미리 계산한 경기를 캔버스에 다시 보여 준다. 명단·결과 화면은 src/shell/Shell.tsx 가 맡는다. */
import { gsap } from 'gsap';
import { el } from '../../common/dom';
import type { GameConfig } from '../../shell/types';
import { FPS, fanAngle, pistonX, gateShut, buildRace } from './logic';

const COLORS = ['#f4c430', '#ff7a59', '#5fd38d', '#6fb7ff', '#c792ff', '#ff9ad5', '#9ff0e6', '#ffd59a'];

function makeUnit(name) {
  const li = el('li', 'unit');
  const tag = el('span', 'tag', name);
  const free = el('span', 'free', '');
  const ctl = el('span', 'controls');
  ctl.dataset.controls = '';
  li.append(tag, free, ctl);
  return li;
}

function play(names, result, ui) {
  const board = document.getElementById('board');
  const { unitOf } = ui;
  /* 경기 중에는 옆 중계 화면을 숨기므로 중계를 타워 화면 안 자막으로 띄운다 */
  const cap = el('div', 'cap');
  const capTitle = el('b');
  const capLine = el('span');
  cap.append(capTitle, capLine);
  const meter = el('div', 'meter');
  let capHide = null;
  const say = (title, line) => {
    ui.say(title, line);
    capTitle.textContent = title || capTitle.textContent;
    capLine.textContent = line;
    gsap.fromTo(cap, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.25, overwrite: true });
    if (capHide) capHide.kill();
    capHide = gsap.delayedCall(2.8, () => gsap.to(cap, { autoAlpha: 0, duration: 0.4 }));
  };
  const race = buildRace(names, result);
  const MAP = race.map;
  const n = names.length;
  const k = result.payers.length;
  const { frames, finish, arrival, label, end, safeCount } = race;

  /* 캔버스 */
  const canvas = el('canvas');
  board.replaceChildren(canvas, meter, cap);
  const g = canvas.getContext('2d');
  let scale = 1, viewH = 600, ratio = 1;
  const fit = () => {
    ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(board.clientWidth * ratio);
    canvas.height = Math.round(board.clientHeight * ratio);
    scale = canvas.width / MAP.W;
    viewH = canvas.height / scale;
  };
  fit();
  window.addEventListener('resize', () => { fit(); draw(Math.floor(state.f)); });

  /*
   * 카메라는 꼴찌 칩을 따라간다. 미리 부드럽게 계산해 둔다.
   * 꼴찌가 바뀌어도 화면이 튀지 않게 한 화면에 움직이는 거리를 제한한다
   */
  const trail = [];
  const cam = [];
  frames.forEach((pos, f) => {
    let last = Infinity;
    for (let i = 0; i < n; i++) if (pos[i * 2 + 1] >= 0) last = Math.min(last, pos[i * 2 + 1]);
    if (last === Infinity) last = MAP.FINISH;
    trail.push(f ? trail[f - 1] + (last - trail[f - 1]) * 0.05 : last);
    const prev = f ? cam[f - 1] : last;
    const step = (last - prev) * 0.05;
    cam.push(prev + Math.max(-9, Math.min(9, step)));
  });

  function draw(f) {
    const pos = frames[Math.min(f, frames.length - 1)];
    const top = Math.max(0, Math.min(MAP.HEIGHT - viewH, cam[Math.min(f, cam.length - 1)] - viewH * 0.4));
    g.setTransform(scale, 0, 0, scale, 0, -top * scale);
    g.fillStyle = '#1d2b3a';
    g.fillRect(0, top, MAP.W, viewH);
    /* 층 표시 */
    g.fillStyle = '#273b50';
    MAP.floors.forEach((fl) => g.fillRect(0, fl.y, MAP.W, 4));
    /* 출고선 */
    g.fillStyle = '#1fa85a';
    g.fillRect(0, MAP.FINISH, MAP.W, MAP.HEIGHT - MAP.FINISH);
    g.fillStyle = '#fff';
    g.font = '700 22px Galmuri11, sans-serif';
    g.textAlign = 'center';
    g.fillText('출고', MAP.W / 2, MAP.FINISH + 44);
    /* 선반 */
    g.strokeStyle = '#c9d4dc';
    g.lineWidth = 8;
    g.lineCap = 'round';
    MAP.segs.forEach((s) => { g.beginPath(); g.moveTo(s.ax, s.ay); g.lineTo(s.bx, s.by); g.stroke(); });
    /* 핀 */
    g.fillStyle = '#c9d4dc';
    MAP.pegs.forEach((p) => { g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill(); });
    /* 쿨링팬 */
    g.strokeStyle = '#6fb7ff';
    MAP.fans.forEach((fan) => {
      const a = fanAngle(fan, f);
      [a, a + Math.PI / 2].forEach((b) => {
        const cx = Math.cos(b) * fan.len, cy = Math.sin(b) * fan.len;
        g.beginPath(); g.moveTo(fan.x - cx, fan.y - cy); g.lineTo(fan.x + cx, fan.y + cy); g.stroke();
      });
      g.fillStyle = '#6fb7ff';
      g.beginPath(); g.arc(fan.x, fan.y, 9, 0, Math.PI * 2); g.fill();
    });
    /* 발사구와 발사관: 구멍에 빠지면 벽을 따라 위로 튕겨 올라간다 */
    MAP.kickers.forEach((kk) => {
      g.strokeStyle = '#c792ff55';
      g.lineWidth = 16;
      g.beginPath(); g.moveTo(kk.x, kk.y); g.lineTo(kk.wall, kk.y); g.lineTo(kk.wall, kk.exit.y); g.lineTo(kk.exit.x, kk.exit.y); g.stroke();
      g.fillStyle = '#0d1620';
      g.beginPath(); g.arc(kk.x, kk.y, kk.r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#c792ff';
      g.lineWidth = 4;
      g.beginPath(); g.arc(kk.x, kk.y, kk.r, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#c792ff';
      g.font = '700 13px Galmuri11, sans-serif';
      g.fillText('발사', kk.x, kk.y - kk.r - 6);
      g.fillText('▼ 발사관 출구', kk.exit.x + (kk.side ? -30 : 30), kk.exit.y - 16);
    });
    /* 출고 게이트: 닫히면 붉은 막대, 열리면 점선 */
    if (MAP.gate) {
      const shut = gateShut(MAP.gate, f / FPS);
      g.strokeStyle = shut ? '#ff5a4a' : '#ff5a4a55';
      g.lineWidth = shut ? 8 : 3;
      g.setLineDash(shut ? [] : [10, 10]);
      g.beginPath(); g.moveTo(0, MAP.gate.y); g.lineTo(MAP.W, MAP.gate.y); g.stroke();
      g.setLineDash([]);
      g.fillStyle = shut ? '#ff5a4a' : '#ff5a4a99';
      g.font = '700 14px Galmuri11, sans-serif';
      g.fillText(shut ? '출고 게이트 닫힘' : '출고 게이트 열림', MAP.W / 2, MAP.gate.y - 12);
    }
    /* 범퍼 */
    MAP.bumpers.forEach((b) => {
      g.fillStyle = '#ff7a59';
      g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffd5c7';
      g.beginPath(); g.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2); g.fill();
    });
    /* 피스톤 */
    g.strokeStyle = '#f4c430';
    g.lineWidth = 8;
    MAP.pistons.forEach((p) => {
      const x = pistonX(p, f / FPS);
      g.beginPath(); g.moveTo(x - p.len / 2, p.y - p.tilt / 2); g.lineTo(x + p.len / 2, p.y + p.tilt / 2); g.stroke();
    });
    /* 지금 순위: 도착한 칩은 도착 순, 나머지는 더 내려간 순 */
    const order = arrival.filter((i) => finish[i] <= f)
      .concat([...Array(n).keys()].filter((i) => pos[i * 2 + 1] >= 0).sort((a, b) => pos[b * 2 + 1] - pos[a * 2 + 1]));
    const rank = [];
    order.forEach((i, r) => { rank[i] = r + 1; });
    /* 칩과 이름 */
    g.font = '700 13px Galmuri11, sans-serif';
    for (let i = 0; i < n; i++) {
      const x = pos[i * 2], y = pos[i * 2 + 1];
      if (y < 0) continue;
      g.fillStyle = COLORS[i % COLORS.length];
      g.beginPath(); g.arc(x, y, MAP.R, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffffb0';
      g.beginPath(); g.arc(x - 3, y - 3, 3, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff';
      g.fillText(`${rank[i]}위 ${label[i]}`, x, y - MAP.R - 5);
    }
    /* 순위표 (화면 왼쪽 위에 고정) */
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    const rowH = n > 10 ? 15 : 18;
    g.fillStyle = '#0d1620cc';
    g.fillRect(6, 6, 118, 10 + rowH * n);
    g.textAlign = 'left';
    g.font = `700 ${rowH - 5}px Galmuri11, sans-serif`;
    order.forEach((i, r) => {
      const done = finish[i] >= 0 && finish[i] <= f;
      g.fillStyle = done ? '#5fd38d' : r >= n - k ? '#ff8a7a' : '#fff';
      g.fillText(`${r + 1}. ${label[i]}${done ? ' 도착' : ''}`, 12, 6 + rowH * (r + 1));
    });
    g.textAlign = 'center';
  }

  /* 기록 그대로의 속도로 보여 준다 */
  const timeOf = (fr) => fr / FPS;
  const state = { f: 0 };
  const render = () => draw(Math.floor(state.f));

  let arrived = 0;
  const count = () => {
    const text = `남은 칩 ${n - arrived}개${ui.odds(k, n - arrived)}`;
    ui.count(text);
    meter.textContent = text;
  };
  count();
  say('출고 준비', `칩 ${n}개가 서버 타워 꼭대기에 섰습니다. 가장 늦게 도착한 칩의 주인이 삽니다.`);
  draw(0);

  const tl = gsap.timeline();
  const t0 = 2.4;
  tl.call(() => { ui.heart(72); ui.hit(false); say('출발', '칩이 쏟아집니다.'); }, null, t0);
  tl.to(state, { f: end, duration: timeOf(end), ease: 'none', onUpdate: render }, t0);

  /* 장애물 구간 중계 (결과와 무관하게 꼴찌 칩 위치로만 말한다) */
  const ZONES = MAP.floors.slice(1).map((fl) => [fl.y, fl.name, fl.line]);
  let zone = 0;
  trail.forEach((y, f) => {
    if (f > end || zone >= ZONES.length || y < ZONES[zone][0]) return;
    const [, title, line] = ZONES[zone++];
    tl.call(() => { ui.tick(); say(title, `꼴찌 칩이 ${title}에 들어섰습니다. ${line}`); }, null, t0 + timeOf(f));
  });

  /* 변수: 지진과 발사 */
  race.events.filter((ev) => ev.f <= end && ev.type !== 'stuck').forEach((ev) => {
    tl.call(() => {
      if (ev.type === 'quake') {
        ui.hit(true);
        if (board.animate) board.animate([{ transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'none' }], { duration: 160, iterations: 4 });
        say('지진!', '타워가 흔들립니다. 모든 칩이 튀어 오릅니다.');
      } else if (ev.type === 'launch') {
        ui.hit(true);
        ui.heart(126);
        say('발사!', `${label[ev.chip]}의 칩이 발사구에 빠졌습니다. 두 층 위로 튕겨 올라갑니다!`);
      }
    }, null, t0 + timeOf(ev.f));
  });

  arrival.slice(0, safeCount).forEach((idx, i) => {
    const name = label[idx];
    tl.call(() => {
      arrived = i + 1;
      const unit = unitOf(name);
      unit.classList.add('safe');
      unit.querySelector('.free').textContent = `${arrived}등`;
      ui.tick();
      count();
      const left = n - arrived;
      ui.heart(Math.min(150, 72 + Math.round((60 * k) / left)));
      if (left === k + 1) {
        ui.heart(132);
        say(`마지막 ${left}개`, `${name} 도착. 남은 칩 중 ${k === 1 ? '하나' : `${k}개`}가 커피입니다.`);
      } else if (left > k) say(`${name} 도착`, `${arrived}등, 커피 면제!`);
    }, null, t0 + timeOf(finish[idx]));
  });

  const stop = t0 + timeOf(end) + 0.4;
  tl.call(() => {
    ui.heart(0);
    ui.hit(true);
    const losers = label.filter((_, i) => !arrival.slice(0, safeCount).includes(i));
    losers.forEach((name) => unitOf(name).classList.add('paid'));
    say('출고 마감', `${losers.join(', ')}의 칩이 아직 타워 안에 있습니다.`);
  }, null, stop);
  tl.call(ui.done, null, stop + 2);
  return tl;
}

const config: Omit<GameConfig, 'Room'> = {
  id: 'chip-drop',
  title: '칩 낙하',
  lead: '모든 칩이 한꺼번에 서버 타워를 굴러 내려옵니다. 가장 늦게 출고된 칩의 주인이 오늘 커피를 삽니다.',
  startLabel: '칩 쏟기',
  emptyHint: '이름을 추가하면 칩이 준비됩니다',
  crash: { face: '☕', main: '칩이 출고되지 못했습니다.', cause: '분류 결과: COFFEE', who: '담당자:' },
  makeUnit,
  play
};

export default config;
