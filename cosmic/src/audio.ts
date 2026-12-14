export const levels = { Music: 100, Effects: 100, Engine: 100, Ambience: 75 };
let drive: GainNode, ambient: GainNode, pan: StereoPannerNode;
export function passBy(x: number, distance: number) {
  if (!active || !ctx || !ambient) return;
  const t = ctx.currentTime;
  ambient.gain.setTargetAtTime(
    fx ? levels.Ambience * 0.00042 * Math.max(0, 1 - distance / 48) ** 2 : 0,
    t,
    0.12,
  );
  pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, x / 18)), t, 0.08);
}
let ctx: AudioContext,
  effects: GainNode,
  music: GainNode,
  master: GainNode,
  engine: OscillatorNode;
let active = false,
  fx = true,
  bgm = true,
  beat = 0,
  next = 0,
  sector = -1;
let stopTimer: ReturnType<typeof setTimeout> | undefined;
export function mix(effectsOn: boolean, musicOn: boolean) {
  fx = effectsOn;
  bgm = musicOn;
  if (!ctx) return;
  effects.gain.setTargetAtTime(
    fx ? levels.Effects * 0.0076 : 0,
    ctx.currentTime,
    0.015,
  );
  music.gain.setTargetAtTime(
    bgm ? levels.Music * 0.0082 : 0,
    ctx.currentTime,
    0.015,
  );
}
export function sound(on: boolean) {
  active = on;
  clearTimeout(stopTimer);
  if (drive) drive.gain.value = fx ? levels.Engine * 0.00028 : 0;
  if (ambient) ambient.gain.value = 0;
  if (!on) {
    if (ctx) {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.009);
      stopTimer = setTimeout(() => {
        if (!active) void ctx.suspend().catch(() => {});
      }, 65);
    }
    return;
  }
  if (!ctx || ctx.state === "closed") {
    try {
      ctx = new AudioContext();
    } catch {
      return;
    }
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 8;
    limiter.ratio.value = 8;
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(limiter).connect(ctx.destination);
    effects = ctx.createGain();
    music = ctx.createGain();
    effects.connect(master);
    music.connect(master);
    mix(fx, bgm);
    engine = ctx.createOscillator();
    engine.frequency.value = 54;
    engine.type = "triangle";
    drive = ctx.createGain();
    drive.gain.value = fx ? levels.Engine * 0.00028 : 0;
    engine.connect(drive).connect(master);
    const flyby = ctx.createOscillator();
    flyby.type = "triangle";
    flyby.frequency.value = 113;
    ambient = ctx.createGain();
    ambient.gain.value = 0;
    pan = ctx.createStereoPanner();
    flyby.connect(ambient).connect(pan).connect(master);
    flyby.start();
    engine.start();
    next = 0;
    beat = 0;
  }
  master.gain.setTargetAtTime(1, ctx.currentTime, 0.022);
  recoverAudio();
}
export function recoverAudio() {
  if (active && ctx && ctx.state !== "running")
    void ctx.resume().catch(() => {});
}
export function hum(speed: number) {
  if (engine && active && fx)
    engine.frequency.setTargetAtTime(
      43 + Math.min(30, Math.abs(speed)) * 5,
      ctx.currentTime,
      0.09,
    );
}
export function note(
  f: number,
  to: number,
  t = 0.13,
  g = 0.08,
  type: OscillatorType = "sine",
) {
  if (!active || !fx || ctx?.state !== "running") return;
  tone(effects, ctx.currentTime, f, to, t, g, type);
}
function tone(
  bus: GainNode,
  n: number,
  f: number,
  to: number,
  t: number,
  g: number,
  type: OscillatorType = "sine",
) {
  const a = ctx.createOscillator(),
    v = ctx.createGain();
  a.type = type;
  a.frequency.setValueAtTime(f, n);
  a.frequency.exponentialRampToValueAtTime(to, n + t);
  v.gain.setValueAtTime(0, n);
  v.gain.linearRampToValueAtTime(g, n + Math.min(0.008, t * 0.2));
  v.gain.exponentialRampToValueAtTime(0.0001, n + t);
  a.connect(v).connect(bus);
  a.start(n);
  a.stop(n + t + 0.005);
}
// Schedule on the audio clock. Never replay missed beats after a stall.
export function score(zone: number, battle = false, phase = 0, swarm = false) {
  if (!active || !bgm || ctx?.state !== "running") return;
  const now = ctx.currentTime;
  if (sector !== zone) {
    sector = zone;
    beat = 0;
  }
  if (next < now) next = now + 0.02;
  const step =
    30 / (battle ? 116 + phase * 9 + (swarm ? 5 : 0) : 92 + (zone % 5) * 4);
  while (next < now + 0.24) {
    const root =
      [146.83, 110, 164.81, 130.81, 174.61, 98, 123.47][zone % 7] ?? 130.81;
    const bass = root * 2 ** ([0, -4, 3, -2][(beat >> 4) % 4] / 12);
    const pitch = (semi: number) => bass * 2 ** (semi / 12);
    const melody = [
      12, 19, 15, 22, 19, 15, 10, 7, 12, 15, 19, 26, 22, 19, 15, 7,
    ][beat % 16];
    if (beat % 8 === 0)
      for (const n of [0, 7, 15])
        tone(
          music,
          next,
          pitch(n),
          pitch(n) * 1.002,
          step * 11,
          0.038,
          "triangle",
        );
    if (beat % 2 === 0 || battle)
      tone(
        music,
        next,
        pitch(melody),
        pitch(melody),
        step * 3.8,
        beat % 2 ? 0.016 : 0.045,
      );
    if (beat % (battle ? 2 : 4) === 0) {
      tone(music, next, 116, 44, 0.21, 0.085);
      tone(music, next, bass / 2, bass / 2, step * 2.4, 0.061, "triangle");
    }
    if (battle && beat % 4 === 3)
      tone(
        music,
        next,
        pitch(phase === 2 ? 19 : 7),
        pitch(0),
        step * 0.65,
        0.03,
        "triangle",
      );
    if (battle && phase > 0 && beat % 4 === 1)
      tone(
        music,
        next,
        pitch(melody - 12),
        pitch(melody - 12),
        step * 1.5,
        0.035,
        "triangle",
      );
    if (beat % 8 === 5)
      tone(music, next, pitch(26), pitch(26), step * 2, 0.012);
    next += step;
    beat++;
  }
}
const samples = new Map<boolean, AudioBuffer>();
export function fracture(
  big: boolean,
  offset?: { x: number; y: number; z: number },
) {
  if (!active || !fx || ctx?.state !== "running") return;
  const duration = big ? 0.76 : 0.095;
  let buf = samples.get(big);
  if (!buf) {
    buf = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * duration),
      ctx.sampleRate,
    );
    const data = buf.getChannelData(0);
    let low = 0;
    for (let i = 0; i < data.length; i++) {
      const x = i / data.length,
        n = Math.random() * 2 - 1;
      low += 0.09 * (n - low);
      data[i] =
        Math.min(1, i / (ctx.sampleRate * 0.003)) *
        (low * 1.55 + n * 0.19 * Math.exp(-x * 14)) *
        Math.exp(-x * 4) *
        (big ? 0.82 : 0.24);
    }
    samples.set(big, buf);
  }
  const source = ctx.createBufferSource();
  source.buffer = buf;
  if (offset) {
    const d = Math.hypot(offset.x, offset.y, offset.z),
      p = ctx.createStereoPanner(),
      gain = ctx.createGain();
    p.pan.value = offset.x / Math.max(1, d);
    gain.gain.value = 1 / (1 + d * 0.035);
    source.connect(p).connect(gain).connect(effects);
  } else source.connect(effects);
  source.start();
  if (big) note(109, 29, 0.82, 0.22);
}
