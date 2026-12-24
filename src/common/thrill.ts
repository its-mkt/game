/* 긴장감 효과: 배경음악, 심장 박동, 충격, 똑딱 소리. 결과에는 관여하지 않는다. 소리는 파일 없이 브라우저가 만든다. */
import { gsap } from 'gsap';
import { createBgm } from './bgm';
import type { Bgm } from './bgm';

const KEY = 'its-game-sound';
const EDGE = 115;
export const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

let on = true;
try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* 저장이 막혀도 소리는 난다 */ }
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let bgm: Bgm | null = null;
let bpm = 0;
/* 다음 박자의 정확한 시각(오디오 시계). 화면 타이머는 조금씩 흔들리므로 소리는 살짝 앞서 예약한다 */
const LEAD = 0.06;
let grid = 0;
let next: gsap.core.Tween | null = null;
const listeners = new Set<(on: boolean) => void>();

/* 화면 가장자리의 붉은 테두리. 처음 쓸 때 만든다 */
let pulseEl: HTMLDivElement | null = null;
function pulse(): HTMLDivElement {
  if (!pulseEl) {
    pulseEl = document.createElement('div');
    pulseEl.className = 'pulse';
    pulseEl.setAttribute('aria-hidden', 'true');
    document.body.append(pulseEl);
  }
  return pulseEl;
}
const stage = () => document.querySelector('#room > :first-child');

/* 브라우저는 사용자가 누른 뒤에만 소리를 허용하므로 시작 버튼에서 부른다 */
export function unlock(): void {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = on ? 0.6 : 0;
      master.connect(ctx.destination);
    }
    void ctx.resume();
  } catch { ctx = null; }
}

export const soundOn = () => on;
export function onSound(fn: (on: boolean) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function toggleSound(): void {
  on = !on;
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* 이번만 적용 */ }
  if (on) unlock();
  if (master) master.gain.value = on ? 0.6 : 0;
  listeners.forEach((fn) => fn(on));
}

function tone(type: OscillatorType, from: number, to: number, length: number, volume: number, delay = 0): void {
  if (!ctx || !master || !on) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + length);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + length);
}

function beat(): void {
  if (!bpm) return;
  const strength = Math.min(1, (bpm - 50) / 100);
  const gap = Math.min(0.24, 18 / bpm);
  const sec = 60 / bpm;
  let delay = 0;
  let wait = sec;
  if (ctx) {
    const now = ctx.currentTime;
    const at = Math.abs(grid - now - LEAD) < 0.05 ? grid : now + LEAD;
    grid = at + sec;
    delay = at - now;
    wait = grid - LEAD - now;
    if (on && !document.hidden) bgm?.beat(at, sec, bpm);
  }
  tone('triangle', 110, 48, 0.16, 0.5 + strength * 0.5, delay);
  tone('triangle', 88, 42, 0.18, 0.35 + strength * 0.4, delay + gap);
  /* 붉은 테두리는 결정될 것 같은 순간(분당 박동 115 이상)에만. 평소에는 꺼 둔다 */
  if (bpm >= EDGE) {
    const edge = Math.min(1, (bpm - EDGE) / 35);
    gsap.fromTo(pulse(), { opacity: 0.35 + edge * 0.5 }, { opacity: edge * 0.15, duration: 50 / bpm, ease: 'power2.out', overwrite: true });
  } else gsap.to(pulse(), { opacity: 0, duration: 0.3, overwrite: true });
  /* 커지면 스크롤바가 생기므로 살짝 줄었다 돌아오게 한다 */
  const s = stage();
  if (!calm && s) gsap.fromTo(s, { scale: 1 - 0.004 - strength * 0.01 }, { scale: 1, duration: 40 / bpm, ease: 'power2.out' });
  next = gsap.delayedCall(wait, beat);
}

/* 분당 박동 수. 0 이면 정적 */
export function heart(rate: number): void {
  const was = bpm;
  bpm = rate;
  if (!rate) {
    next?.kill();
    next = null;
    grid = 0;
    bgm?.hush();
    gsap.to(pulse(), { opacity: 0, duration: 0.15, overwrite: true });
  } else if (!was) beat();
}

/* 게임이 시작되면 배경음악을 깐다. 연출이 아직 박동을 정하지 않았으면 느린 박동으로 시작한다 */
export function music(): void {
  bgm?.stop();
  bgm = ctx && master ? createBgm(ctx, master) : null;
  if (document.hidden) bgm?.mute(true);
  if (!bpm) heart(60);
}
/* 창이 가려지면 타이머가 느려져 박자가 끊기므로 음악만 쉰다 */
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => bgm?.mute(document.hidden));

export function hit(strong?: boolean): void {
  bgm?.duck();
  tone('sawtooth', strong ? 170 : 130, 30, strong ? 0.5 : 0.22, strong ? 0.9 : 0.4);
  const s = stage();
  if (calm || !s) return;
  const size = strong ? 12 : 4;
  gsap.fromTo(s, { x: -size }, { x: size, duration: 0.05, repeat: strong ? 9 : 3, yoyo: true, ease: 'none', onComplete: () => { gsap.set(s, { x: 0 }); } });
}

export const tick = () => tone('square', 1100, 700, 0.04, 0.12);

/* 전화벨 */
export function ring(): void {
  for (let i = 0; i < 6; i++) tone('square', i % 2 ? 1040 : 840, i % 2 ? 1040 : 840, 0.05, 0.1, i * 0.05);
}

/* 케이블이 뽁 빠지는 소리 */
export function pop(): void {
  tone('sine', 220, 900, 0.09, 0.5);
  tone('square', 160, 60, 0.12, 0.2, 0.08);
}

export function stop(): void {
  heart(0);
  bgm?.stop();
  bgm = null;
  const s = stage();
  if (!s) return;
  gsap.killTweensOf(s);
  gsap.set(s, { clearProps: 'transform' });
}
