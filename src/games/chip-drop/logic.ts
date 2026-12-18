// @ts-nocheck -- 옮겨 온 규칙 코드. 타입은 단계적으로 붙인다
/*
 * 칩 낙하: 모든 칩이 한꺼번에 서버 타워를 굴러 내려오고, 가장 늦게 도착한 칩의 주인이 삽니다.
 * 경기는 화면에 보여 주기 전에 물리 계산으로 끝까지 미리 돌려 기록한다.
 * 칩은 모두 똑같이 생겼으므로, 기록이 끝난 뒤 도착 순서에 맞춰 이름을 붙인다:
 * 마지막에 도착한 칩들에 추첨(common/draw.ts)으로 정해진 사람의 이름이 붙는다. 움직임은 진짜 물리 그대로다.
 * 타워 구성과 변수(지진·출고 게이트·발사구)는 판마다 무작위다. DOM 을 쓰지 않는다.
 */
import { shuffle, randomInt } from '../../common/draw';

const W = 400;          // 타워 폭
const R = 10;           // 칩 반지름
const G = 600;          // 중력
const FPS = 60;
const SUB = 4;          // 한 화면에 계산을 몇 번 나눠 하는지
const T = 4;            // 선반 두께의 절반
const FLOOR = 380;      // 한 층 높이
const FLOORS = 10;
const TOP = 90;
const LIMIT = 180 * FPS;
const rand = (a, b) => a + randomInt(b - a + 1);

/* 층마다 고르는 장애물 */
const MODULES = {
  pegs(m, y) {
    const gap = rand(48, 62);
    for (let r = 0, yy = y + 50; yy < y + FLOOR - 40; yy += 42, r++) {
      /* 벽과 핀 사이가 칩보다 좁으면 낀다. 벽에서 34 안쪽에는 핀을 두지 않는다 */
      for (let x = r % 2 ? gap : gap / 2; x < W - 8; x += gap) if (x >= 34 && x <= W - 34) m.pegs.push({ x, y: yy, r: 6 });
    }
    return ['핀 숲', '어디로 튈지 모릅니다.'];
  },
  zigzag(m, y) {
    const left = randomInt(2) === 0;
    m.segs.push(left ? { ax: 0, ay: y + 60, bx: 300, by: y + 140 } : { ax: W, ay: y + 60, bx: 100, by: y + 140 });
    m.segs.push(left ? { ax: W, ay: y + 220, bx: 100, by: y + 300 } : { ax: 0, ay: y + 220, bx: 300, by: y + 300 });
    return ['케이블 트레이', '지그재그로 굴러 내려갑니다.'];
  },
  fans(m, y) {
    const count = rand(2, 3);
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) * W) / count;
      /* 날개 끝과 벽 사이에 칩이 낄 틈을 남기지 않는다 */
      const len = Math.min(rand(60, 80), x - 2 * R - 18);
      m.fans.push({ x, y: y + 110 + (i % 2) * 150, len, w: (randomInt(2) ? 1 : -1) * rand(15, 32) / 10 });
    }
    return ['쿨링팬 구간', '팬에 맞으면 위로 튕겨 나갑니다.'];
  },
  bumpers(m, y) {
    const count = rand(4, 6);
    for (let i = 0; i < count; i++) {
      m.bumpers.push({ x: rand(64, W - 64), y: y + 60 + Math.round(((FLOOR - 120) * i) / (count - 1)), r: rand(16, 22) });
    }
    return ['범퍼 구간', '닿으면 세게 튕겨 나갑니다.'];
  },
  pistons(m, y) {
    for (let i = 0; i < 2; i++) {
      const len = rand(110, 150);
      /* 막대 끝이 벽에 너무 붙으면 칩이 끼므로 벽과 칩 두 개 폭 이상 떨어지게 움직인다 */
      /* 막대는 살짝 기울인다. 평평하면 칩이 그 위에 그대로 멈춰 선다 */
      m.pistons.push({ y: y + 120 + i * 150, len, tilt: (randomInt(2) ? 1 : -1) * rand(12, 18), amp: Math.min(rand(80, 120), W / 2 - len / 2 - 2 * R - 24), w: rand(12, 24) / 10, p: randomInt(628) / 100 });
    }
    return ['피스톤 구간', '움직이는 막대가 길을 막습니다.'];
  },
  funnel(m, y) {
    m.segs.push({ ax: 0, ay: y + 60, bx: 170, by: y + 230 }, { ax: W, ay: y + 60, bx: 230, by: y + 230 });
    if (randomInt(2)) m.pegs.push({ x: 200, y: y + 300, r: 10 });
    return ['깔때기', '한꺼번에 몰리면 막힙니다.'];
  }
};

/* 판마다 새 타워. 같은 장애물이 두 층 연달아 나오지 않게 한다 */
function buildMap() {
  const m = { W, R, segs: [], pegs: [], fans: [], bumpers: [], pistons: [], floors: [] };
  let prev = '';
  for (let i = 0; i < FLOORS; i++) {
    const y = TOP + i * FLOOR;
    const kind = shuffle(Object.keys(MODULES).filter((k) => k !== prev))[0];
    prev = kind;
    const [name, line] = MODULES[kind](m, y);
    m.floors.push({ y, name, line });
  }
  const base = TOP + FLOORS * FLOOR;
  /* 출고구: 한 줄로만 지나갈 수 있다 */
  m.segs.push({ ax: 0, ay: base + 20, bx: 184, by: base + 160 }, { ax: W, ay: base + 20, bx: 216, by: base + 160 });
  m.floors.push({ y: base, name: '출고구', line: '한 줄로만 지나갈 수 있습니다.' });
  m.FINISH = base + 210;
  m.HEIGHT = base + 280;
  /*
   * 발사구: 출고구 경사면에 뚫린 구멍. 빠지면 벽을 따라 난 관으로 두 층 위 정해진 자리까지 튕겨 올라간다.
   * 판마다 왼쪽·오른쪽 중 하나 또는 둘 다
   */
  const sides = [[0], [1], [0, 1]][randomInt(3)];
  m.kickers = sides.map((side) => {
    const x = side ? W - rand(70, 110) : rand(70, 110);
    const along = side ? (W - x) / 184 : x / 184;
    return { side, x, y: base + 20 + along * 140 - R - 6, r: 14, exit: { x: side ? W - 40 : 40, y: base - 2 * FLOOR + 40 }, wall: side ? W - 12 : 12 };
  });
  /* 출고 게이트: 70% 확률. 닫혀 있는 동안 칩이 쌓여 앞뒤 차이가 줄어든다 */
  m.gate = randomInt(10) < 7 ? { y: base - 6, shut: rand(40, 70) / 10, open: rand(15, 25) / 10, p: randomInt(40) / 10 } : null;
  /* 지진: 0~2번, 6~24초 사이 */
  m.quakes = shuffle([...Array(40).keys()]).slice(0, randomInt(4)).map((s) => (s + 6) * FPS).sort((a, b) => a - b);
  return m;
}

const fanAngle = (fan, frame) => (fan.w * frame) / FPS;
/* 게이트가 지금 닫혀 있는지 */
const gateShut = (gate, time) => !!gate && (time + gate.p) % (gate.shut + gate.open) < gate.shut;
const pistonX = (p, time) => W / 2 + Math.sin(p.w * time + p.p) * p.amp;

/* 칩과 선분의 충돌. surf 는 그 자리의 선분 속도(움직이는 장애물) */
function hitSegment(c, ax, ay, bx, by, surf, e) {
  const dx = bx - ax, dy = by - ay;
  const s = Math.max(0, Math.min(1, ((c.x - ax) * dx + (c.y - ay) * dy) / (dx * dx + dy * dy)));
  const px = ax + dx * s, py = ay + dy * s;
  let nx = c.x - px, ny = c.y - py;
  const d = Math.hypot(nx, ny);
  if (d >= R + T || d === 0) return;
  nx /= d; ny /= d;
  c.x = px + nx * (R + T);
  c.y = py + ny * (R + T);
  const [ux, uy] = surf ? surf(px, py) : [0, 0];
  let rx = c.vx - ux, ry = c.vy - uy;
  const vn = rx * nx + ry * ny;
  if (vn < 0) { rx -= (1 + e) * vn * nx; ry -= (1 + e) * vn * ny; }
  c.vx = rx + ux;
  c.vy = ry + uy;
}

function hitCircle(c, x, y, r, e, kick) {
  let nx = c.x - x, ny = c.y - y;
  const d = Math.hypot(nx, ny);
  if (d >= R + r || d === 0) return false;
  nx /= d; ny /= d;
  c.x = x + nx * (R + r);
  c.y = y + ny * (R + r);
  const vn = c.vx * nx + c.vy * ny;
  if (vn < 0) { c.vx -= (1 + e) * vn * nx; c.vy -= (1 + e) * vn * ny; }
  if (kick) { c.vx += nx * kick; c.vy += ny * kick; }
  return true;
}

/* 한 번 끝까지 굴린다. 모두 도착하지 못하면 null */
function simulate(n) {
  const map = buildMap();
  const spots = shuffle([...Array(Math.max(n, 16)).keys()]).slice(0, n);
  const cs = spots.map((s) => ({
    x: 40 + (s % 8) * 46 + randomInt(9) - 4,
    y: 20 + Math.floor(s / 8) * 26,
    vx: randomInt(81) - 40, vy: 0, done: false, still: 0
  }));
  const frames = [];
  const finish = new Array(n).fill(-1);
  const arrival = [];
  const events = [];
  const h = 1 / (FPS * SUB);
  for (let f = 0; f < LIMIT; f++) {
    if (map.quakes.includes(f)) {
      cs.forEach((c) => { if (!c.done) { c.vx += randomInt(501) - 250; c.vy -= rand(150, 350); } });
      events.push({ f, type: 'quake' });
    }
    for (let k = 0; k < SUB; k++) {
      const time = (f + k / SUB) / FPS;
      cs.forEach((c, i) => {
        if (c.done) return;
        /* 발사관 안: 물리 없이 관을 따라 올라간다 (0.8초) */
        if (c.tube) {
          const kk = map.kickers[c.tube.k];
          c.tube.p += h / 0.8;
          const p = Math.min(1, c.tube.p);
          if (p < 0.15) { c.x = kk.x + (kk.wall - kk.x) * (p / 0.15); c.y = kk.y; }
          else if (p < 0.9) { c.x = kk.wall; c.y = kk.y + (kk.exit.y - kk.y) * ((p - 0.15) / 0.75); }
          else { c.x = kk.wall + (kk.exit.x - kk.wall) * ((p - 0.9) / 0.1); c.y = kk.exit.y; }
          if (p >= 1) { c.tube = null; c.vx = kk.side ? -260 : 260; c.vy = -60; }
          return;
        }
        const kick = map.kickers.findIndex((kk) => Math.hypot(c.x - kk.x, c.y - kk.y) < kk.r);
        if (kick >= 0 && (c.launches || 0) < 2) {
          c.launches = (c.launches || 0) + 1;
          c.tube = { k: kick, p: 0 };
          events.push({ f, type: 'launch', chip: i });
          return;
        }
        c.vy += G * h;
        const sp = Math.hypot(c.vx, c.vy);
        if (sp > 950) { c.vx *= 950 / sp; c.vy *= 950 / sp; }
        c.x += c.vx * h;
        c.y += c.vy * h;
        if (c.x < R) { c.x = R; c.vx = Math.abs(c.vx) * 0.7; }
        if (c.x > W - R) { c.x = W - R; c.vx = -Math.abs(c.vx) * 0.7; }
        if (c.y < R) { c.y = R; c.vy = Math.abs(c.vy) * 0.5; }
        map.pegs.forEach((p) => hitCircle(c, p.x, p.y, p.r, 0.7, 0));
        map.bumpers.forEach((b) => hitCircle(c, b.x, b.y, b.r, 0.6, 260));
        map.segs.forEach((s) => hitSegment(c, s.ax, s.ay, s.bx, s.by, null, 0.55));
        map.fans.forEach((fan) => {
          if (Math.abs(c.y - fan.y) > fan.len + R + T || Math.abs(c.x - fan.x) > fan.len + R + T) return;
          const a = fan.w * time;
          const surf = (px, py) => [-fan.w * (py - fan.y), fan.w * (px - fan.x)];
          [a, a + Math.PI / 2].forEach((b) => {
            const cx = Math.cos(b) * fan.len, cy = Math.sin(b) * fan.len;
            hitSegment(c, fan.x - cx, fan.y - cy, fan.x + cx, fan.y + cy, surf, 0.6);
          });
        });
        map.pistons.forEach((p) => {
          if (Math.abs(c.y - p.y) > R + T + 2 + Math.abs(p.tilt) / 2) return;
          const x = pistonX(p, time);
          const v = Math.cos(p.w * time + p.p) * p.amp * p.w;
          hitSegment(c, x - p.len / 2, p.y - p.tilt / 2, x + p.len / 2, p.y + p.tilt / 2, () => [v, 0], 0.5);
        });
        if (gateShut(map.gate, time) && Math.abs(c.y - map.gate.y) < R + T + 6) hitSegment(c, 0, map.gate.y, W, map.gate.y, null, 0.3);
      });
      /* 칩끼리 부딪힘 */
      for (let i = 0; i < n; i++) {
        const a = cs[i];
        if (a.done || a.tube) continue;
        for (let j = i + 1; j < n; j++) {
          const b = cs[j];
          if (b.done || b.tube) continue;
          let nx = b.x - a.x, ny = b.y - a.y;
          const d = Math.hypot(nx, ny);
          if (d >= 2 * R || d === 0) continue;
          nx /= d; ny /= d;
          const push = (2 * R - d) / 2;
          a.x -= nx * push; a.y -= ny * push;
          b.x += nx * push; b.y += ny * push;
          const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (vn < 0) {
            const imp = (-1.85 * vn) / 2;
            a.vx -= imp * nx; a.vy -= imp * ny;
            b.vx += imp * nx; b.vy += imp * ny;
          }
        }
      }
      cs.forEach((c, i) => {
        if (!c.done && c.y > map.FINISH) { c.done = true; finish[i] = f; arrival.push(i); }
      });
    }
    /* 오래 멈춰 있으면 살짝 흔들어 준다 (기록에 그대로 남는다) */
    cs.forEach((c) => {
      if (c.done || c.tube) return;
      c.still = Math.hypot(c.vx, c.vy) < 12 ? c.still + 1 : 0;
      /* 거의 멈추면 옆으로 살짝 굴려 준다. 핀 꼭대기 등에 얹혀 서는 일을 막는다 */
      if (c.still === 20) c.vx += (randomInt(2) ? 1 : -1) * rand(50, 90);
      if (c.still > 90) { c.vx += randomInt(301) - 150; c.vy -= 160; c.still = 0; events.push({ f, type: 'stuck', x: Math.round(c.x), y: Math.round(c.y) }); }
    });
    const pos = new Float32Array(n * 2);
    cs.forEach((c, i) => { pos[i * 2] = c.x; pos[i * 2 + 1] = c.done ? -1 : c.y; });
    frames.push(pos);
    if (arrival.length === n) return { map, frames, finish, arrival, events };
  }
  return null;
}

/*
 * 기록한 경기에 이름을 붙인다. 먼저 도착한 칩에는 면제될 사람을, 마지막 칩들에는 물주를 무작위로 붙인다.
 * 경기는 물주가 아닌 사람이 모두 도착하면 끝난다 (남은 칩이 곧 물주)
 */
function buildRace(names, result) {
  let race = null;
  while (!race) race = simulate(names.length);
  const safe = shuffle(result.safe);
  const payers = shuffle(result.payers);
  const label = [];
  race.arrival.forEach((idx, i) => { label[idx] = i < safe.length ? safe[i] : payers[i - safe.length]; });
  const end = race.finish[race.arrival[safe.length - 1]];
  return { ...race, label, end, safeCount: safe.length };
}

export { FPS, fanAngle, pistonX, gateShut, simulate, buildRace };
