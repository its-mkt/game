/*
 * 긴장감 배경음악. 음원 파일 없이 브라우저가 라단조로 연주한다 (저작권 걱정 없음).
 * 심장 박동 한 번이 음악의 한 박자다. 박동이 빨라지면 음악도 빨라지고 악기가 늘어난다. 결과에는 관여하지 않는다.
 */
const LOW = 73.42; // 레(D2)
const freq = (semi: number) => LOW * 2 ** (semi / 12);

/* 네 박자마다 화음이 바뀐다: 라단조 i - VI - iv - V. 숫자는 레에서 몇 반음 떨어졌는지 */
const CHORDS = [
  { bass: 0, notes: [12, 19, 15, 19] },
  { bass: -4, notes: [8, 15, 12, 15] },
  { bass: 5, notes: [17, 12, 10, 12] },
  { bass: 7, notes: [19, 13, 16, 13] }
];
const BEATS = 4;

export interface Bgm {
  /* at 시각부터 한 박자(sec 초)를 연주한다 */
  beat: (at: number, sec: number, bpm: number) => void;
  /* 정적: 연주를 끊고 낮은 울림만 희미하게 남긴다 */
  hush: () => void;
  /* 충격음이 묻히지 않게 잠깐 줄인다 */
  duck: () => void;
  mute: (muted: boolean) => void;
  stop: () => void;
}

export function createBgm(ctx: BaseAudioContext, out: AudioNode): Bgm {
  const gain = (value: number, to: AudioNode) => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  };
  const glide = (param: AudioParam, value: number, speed: number, at = ctx.currentTime) => param.setTargetAtTime(value, at, speed);

  const all = gain(1, out);
  const bus = gain(1, all);
  const band = gain(1, bus);

  /* 바닥에 깔리는 울림. 살짝 어긋난 두 음이 천천히 일렁인다 */
  const drone = gain(0, bus);
  const dark = ctx.createBiquadFilter();
  dark.type = 'lowpass';
  dark.frequency.value = 220;
  dark.connect(drone);
  const hum = [LOW, LOW * 1.006, LOW * 2.003].map((f) => {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = f;
    osc.connect(dark);
    osc.start();
    return osc;
  });
  glide(drone.gain, 0.11, 0.6);

  /* 짧은 쉭 소리(하이햇)에 쓰는 잡음 */
  const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.1), ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  function note(type: OscillatorType, semi: number, at: number, length: number, volume: number, bright: number): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = gain(0, band);
    osc.type = type;
    osc.frequency.value = freq(semi);
    filter.type = 'lowpass';
    filter.frequency.value = bright;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(volume, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, at + length);
    osc.connect(filter).connect(g);
    osc.start(at);
    osc.stop(at + length);
  }

  function hat(at: number, volume: number): void {
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const g = gain(0, band);
    src.buffer = noise;
    filter.type = 'highpass';
    filter.frequency.value = 6000;
    g.gain.setValueAtTime(volume, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
    src.connect(filter).connect(g);
    src.start(at);
    src.stop(at + 0.06);
  }

  let count = 0;
  return {
    beat(at, sec, bpm) {
      const heat = Math.min(1, Math.max(0, (bpm - 55) / 90));
      const chord = CHORDS[Math.floor(count / BEATS) % CHORDS.length];
      const pos = count % BEATS;
      count++;
      glide(band.gain, 1, 0.005, at);
      glide(drone.gain, 0.11 + heat * 0.05, 0.3, at);
      glide(dark.frequency, 220 + heat * 500, 0.5, at);

      /* 베이스: 평소에는 한 박자에 한 번, 90 부터 두 번 */
      note('sawtooth', chord.bass, at, sec * 0.55, 0.2, 420 + heat * 500);
      if (bpm >= 90) note('sawtooth', chord.bass, at + sec / 2, sec * 0.4, 0.15, 420 + heat * 500);

      /* 반복 선율: 75 까지는 8분음표, 그 위로는 16분음표로 몰아친다 */
      const steps = bpm > 75 ? 4 : 2;
      for (let i = 0; i < steps; i++) {
        const semi = chord.notes[(steps === 4 ? i : pos * 2 + i) % 4];
        note('triangle', semi + 12, at + (sec * i) / steps, Math.min(0.28, sec / steps + 0.05), (i ? 0.11 : 0.16) + heat * 0.05, 1400 + heat * 2600);
      }

      if (bpm >= 85) for (let i = 1; i < 4; i += bpm >= 110 ? 1 : 2) hat(at + (sec * i) / 4, i === 2 ? 0.07 : 0.04);

      /* 결정 직전(115 이상): 높은 현이 반음을 오가며 떤다 */
      if (bpm >= 115) {
        for (let i = 0; i < 4; i++) note('sawtooth', chord.notes[0] + 24 + (pos === 3 && i % 2 ? 1 : 0), at + (sec * i) / 4, sec / 4, 0.05, 3200);
      }
    },
    hush() {
      glide(band.gain, 0, 0.03);
      glide(drone.gain, 0.05, 0.1);
    },
    duck() {
      const t = ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      glide(bus.gain, 0.25, 0.01, t);
      glide(bus.gain, 1, 0.25, t + 0.35);
    },
    mute(muted) { glide(all.gain, muted ? 0 : 1, 0.05); },
    stop() {
      const t = ctx.currentTime;
      glide(all.gain, 0, 0.12, t);
      hum.forEach((osc) => osc.stop(t + 0.9));
      hum[0].onended = () => all.disconnect();
    }
  };
}
