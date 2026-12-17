/* 긴장감 효과: 심장 박동, 충격, 똑딱 소리. 결과에는 관여하지 않는다. 소리는 파일 없이 브라우저가 만든다. */
(function () {
  'use strict';
  const KEY = 'its-game-sound';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let on = true;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* 저장이 막혀도 소리는 난다 */ }
  let ctx = null, master = null, bpm = 0, next = null;

  const pulse = document.createElement('div');
  pulse.className = 'pulse';
  pulse.setAttribute('aria-hidden', 'true');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'sound';
  const label = () => { button.textContent = on ? '소리 끄기' : '소리 켜기'; };
  label();
  document.body.append(pulse, button);
  const stage = () => document.querySelector('#room > :first-child');

  /* 브라우저는 사용자가 누른 뒤에만 소리를 허용하므로 시작 버튼에서 부른다 */
  function unlock() {
    try {
      if (!ctx) {
        ctx = new AudioContext();
        master = ctx.createGain();
        master.gain.value = on ? 0.6 : 0;
        master.connect(ctx.destination);
      }
      ctx.resume();
    } catch (e) { ctx = null; }
  }
  button.addEventListener('click', () => {
    on = !on;
    label();
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { /* 이번만 적용 */ }
    if (on) unlock();
    if (master) master.gain.value = on ? 0.6 : 0;
  });

  function tone(type, from, to, length, volume, delay = 0) {
    if (!ctx || !on) return;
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

  function beat() {
    if (!bpm) return;
    const strength = Math.min(1, (bpm - 50) / 100);
    const gap = Math.min(0.24, 18 / bpm);
    tone('triangle', 110, 48, 0.16, 0.5 + strength * 0.5);
    tone('triangle', 88, 42, 0.18, 0.35 + strength * 0.4, gap);
    gsap.fromTo(pulse, { opacity: 0.25 + strength * 0.6 }, { opacity: strength * 0.15, duration: 50 / bpm, ease: 'power2.out', overwrite: true });
    /* 커지면 스크롤바가 생기므로 살짝 줄었다 돌아오게 한다 */
    if (!calm) gsap.fromTo(stage(), { scale: 1 - 0.004 - strength * 0.01 }, { scale: 1, duration: 40 / bpm, ease: 'power2.out' });
    next = gsap.delayedCall(60 / bpm, beat);
  }

  /* 분당 박동 수. 0 이면 정적 */
  function heart(rate) {
    const was = bpm;
    bpm = rate;
    if (!rate) {
      if (next) next.kill();
      next = null;
      gsap.to(pulse, { opacity: 0, duration: 0.15, overwrite: true });
    } else if (!was) beat();
  }
  function hit(strong) {
    tone('sawtooth', strong ? 170 : 130, 30, strong ? 0.5 : 0.22, strong ? 0.9 : 0.4);
    if (calm) return;
    const size = strong ? 12 : 4;
    gsap.fromTo(stage(), { x: -size }, { x: size, duration: 0.05, repeat: strong ? 9 : 3, yoyo: true, ease: 'none', onComplete: () => gsap.set(stage(), { x: 0 }) });
  }
  const tick = () => tone('square', 1100, 700, 0.04, 0.12);
  /* 전화벨 */
  function ring() {
    for (let i = 0; i < 6; i++) tone('square', i % 2 ? 1040 : 840, i % 2 ? 1040 : 840, 0.05, 0.1, i * 0.05);
  }
  /* 케이블이 뽁 빠지는 소리 */
  const pop = () => { tone('sine', 220, 900, 0.09, 0.5); tone('square', 160, 60, 0.12, 0.2, 0.08); };
  function stop() {
    heart(0);
    gsap.killTweensOf(stage());
    gsap.set(stage(), { clearProps: 'transform' });
  }

  window.ItsThrill = { unlock, heart, hit, tick, ring, pop, stop };
})();
