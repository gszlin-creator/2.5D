import { type Beat, type Cue, type How, ROOM, TAKES, TURNS } from './cues';
import LOOPS from './loops.json';

/* The band in the pit. Browsers allow no sound until the player touches the page, so everything here waits for that, and until
   then (or in a test, where there is no such thing as sound) every call does nothing at all. The recordings are fetched after the
   game is up and running. If one is missing the game simply plays without it. */

export type Tune = keyof typeof LOOPS;
export interface Levels { on: boolean; music: number; effects: number }
const KEY = 'underdeep.sound', FILES = './sound/';
/** Where the click at the front of effects.mp3 was put, in seconds. Finding it tells us how much silence the decoder added. */
const CLICK = 0.1 + 12 / 44100;
/** Times round before a tune takes a rest, and how long the rest is. A boss's never does. */
const ROUNDS = 2, REST: readonly [number, number] = [35, 70];
/** Seconds of quiet between one tune and another, by what is coming. After a boss, long enough for the brass to finish. */
const FADE = 1.1, AFTER_BOSS = 4.6;

interface Playing { tune: Tune; src: AudioBufferSourceNode; gain: GainNode; from: number; at: number; ends: number }

export class Sound {
  levels: Levels = { on: true, music: 0.7, effects: 0.8 };
  private ctx: AudioContext | null = null;
  private master!: GainNode; /** Where it all comes out. */ out!: GainNode; private score!: GainNode; private duck!: GainNode; private fx!: GainNode;
  private takes: AudioBuffer | null = null; private shift = 0;
  private tunes = new Map<Tune, AudioBuffer>(); private asked = new Map<string, Promise<ArrayBuffer | null>>(); private opening = new Set<Tune>();
  private now: Playing | null = null; private want: Tune | null = null; private notBefore = 0;
  /** Where each tune had got to, so that a fight does not send the road back to its first bar. */
  private left = new Map<Tune, number>();
  private queue: { name: Cue; how: How; due: number }[] = []; private solo = 0;
  private last = new Map<Cue, { at: number; take: number }>(); private voices = 0;

  constructor() {
    try { Object.assign(this.levels, JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { /* first time, or private */ }
  }

  /** Listen for the first touch, and get the effects on their way. */
  open() {
    if (typeof AudioContext === 'undefined') return;
    if (this.levels.on) void this.fetch('effects');
    // iOS takes a finished tap, not the start of one; the others take either. It can also take sound away again, for a call, and wants another tap to give it back
    for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => this.wake(), { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) void this.ctx.suspend().catch(() => {}); else if (this.levels.on) void this.ctx.resume().catch(() => {}); });
  }
  private wake() {
    if (!this.levels.on || document.hidden) return;
    if (!this.ctx) {
      // the phone's silent switch is obeyed, and whatever else is playing plays on
      const s = (navigator as { audioSession?: { type: string } }).audioSession; if (s) try { s.type = 'ambient'; } catch { /* not this one */ }
      const c = this.ctx = new AudioContext({ latencyHint: 'interactive' }), g = (to: AudioNode) => { const n = c.createGain(); n.connect(to); return n; };
      // a ceiling, for when everything lands at once. It adds about 3 dB of its own, which the gain after it takes off
      const top = c.createDynamicsCompressor(), after = this.out = g(c.destination); after.gain.value = 0.7; top.threshold.value = -6; top.knee.value = 4; top.ratio.value = 14; top.attack.value = 0.001; top.release.value = 0.12; top.connect(after);
      this.master = g(top); this.duck = g(this.master); this.score = g(this.duck); this.fx = g(this.master); this.level();
      void this.unpack();
    }
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
  }
  private fetch(name: string) {
    let p = this.asked.get(name);
    if (!p) this.asked.set(name, p = fetch(`${FILES}${name}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
    return p;
  }
  private async unpack() {
    const raw = await this.fetch('effects'); if (!raw || this.takes) return;
    const b = await this.ctx!.decodeAudioData(raw).catch(() => null); if (!b) return;
    this.shift = clickAt(b.getChannelData(0), b.sampleRate) - CLICK; this.takes = b;
  }
  /** Kept at 32 kHz, as recorded, which saves a third of the memory. Never more than two at once. */
  private async load(tune: Tune) {
    if (this.tunes.has(tune) || this.opening.has(tune)) return; this.opening.add(tune);
    const raw = await this.fetch(tune); const b = raw && (await new OfflineAudioContext(2, 1, 32000).decodeAudioData(raw).catch(() => null));
    this.asked.delete(tune); if (!b) return; // a tune that will not load stays marked as opening, so it is not asked for again
    this.opening.delete(tune);
    for (const k of this.tunes.keys()) if (this.tunes.size > 1 && k !== this.want && k !== this.now?.tune) this.tunes.delete(k);
    this.tunes.set(tune, b);
  }

  /** What should be playing. Cheap enough to be called with every frame. soon: what may be wanted next, so that it is there when it is. */
  play(tune: Tune, soon?: Tune) {
    const c = this.ctx, t = c?.currentTime ?? 0; if (!c || c.state !== 'running' || !this.levels.on) return;
    if (this.queue.length && t >= this.solo) {
      this.queue = this.queue.filter((q) => t < q.due + TURNS[q.name]!).sort((a, b) => a.due - b.due); const q = this.queue[0];
      if (q && t >= q.due) { this.queue.shift(); this.solo = t + TAKES[q.name][0][1] * 0.8; this.sing(q.name, q.how); }
    }
    if (tune !== this.want) { const was = this.want; this.want = tune; this.notBefore = t + (was === 'boss' ? AFTER_BOSS : was ? FADE * 0.6 : 0.2); }
    if (this.now && (this.now.tune !== tune || !this.levels.music)) this.hush(FADE);
    if (this.now && t >= this.now.ends) { this.left.delete(tune); this.now = null; this.notBefore = t + REST[0] + Math.random() * (REST[1] - REST[0]); }
    if (soon && this.now && t > this.now.at + 5 && this.levels.music) void this.load(soon);
    if (this.now || !this.levels.music) return;
    const b = this.tunes.get(tune); if (!b) { void this.load(tune); return; }
    if (t < this.notBefore) return;
    const { from, to } = LOOPS[tune], start = tune === 'boss' ? 0 : this.left.get(tune) ?? 0, src = c.createBufferSource(), gain = c.createGain(), ends = tune === 'boss' ? Infinity : t + (to - start) + (to - from) * (ROUNDS - 1);
    Object.assign(src, { buffer: b, loop: true, loopStart: from, loopEnd: to }); src.connect(gain); gain.connect(this.score); src.start(t, start);
    if (start) { gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(1, t + 2); }
    if (ends < Infinity) { gain.gain.setValueAtTime(1, ends - 7); gain.gain.linearRampToValueAtTime(0, ends); src.stop(ends + 0.1); }
    this.now = { tune, src, gain, from: start, at: t, ends };
  }
  /** Fade out whatever is playing, and remember the place. */
  private hush(secs: number) {
    const p = this.now, c = this.ctx; if (!p || !c) return; this.now = null; const t = c.currentTime, { from, to } = LOOPS[p.tune]; let at = p.from + t - p.at; while (at > to) at -= to - from;
    this.left.set(p.tune, at); const v = p.gain.gain.value; p.gain.gain.cancelScheduledValues(t); p.gain.gain.setValueAtTime(v, t); p.gain.gain.linearRampToValueAtTime(0, t + secs); p.src.stop(t + secs + 0.05);
  }

  cue(name: Cue, how: How = {}) {
    if (!TURNS[name]) this.sing(name, how); else if (this.ctx?.state === 'running' && this.levels.on) this.queue.push({ name, how: { ...how, wait: 0 }, due: this.ctx.currentTime + (how.wait ?? 0) });
  }
  private sing(name: Cue, how: How) {
    const c = this.ctx; if (!c || !this.takes || c.state !== 'running' || !this.levels.on || !this.levels.effects) return;
    const takes = TAKES[name], t = c.currentTime + (how.wait ?? 0), was = this.last.get(name), big = ROOM[name];
    if (was && Math.abs(t - was.at) < (name === 'mend' ? 1.2 : 0.045)) return; if (this.voices > 20 && !big) return;
    // never the same recording twice running
    let take = how.take ?? Math.floor(Math.random() * takes.length); if (how.take === undefined && takes.length > 1 && take === was?.take) take = (take + 1) % takes.length;
    this.last.set(name, { at: t, take }); const [at, long] = takes[take % takes.length], src = c.createBufferSource(), g = c.createGain();
    src.buffer = this.takes; g.gain.value = (how.vol ?? 1) * (0.92 + Math.random() * 0.16); if (takes.length > 1 && how.take === undefined) src.playbackRate.value = 0.96 + Math.random() * 0.08;
    src.connect(g); g.connect(this.fx); src.start(t, Math.max(0, at + this.shift), long + 0.02); this.voices++; src.onended = () => { this.voices--; g.disconnect(); };
    if (big) { const d = this.duck.gain; d.cancelScheduledValues(t); d.setTargetAtTime(big[0], Math.max(0, t - 0.03), 0.06); d.setTargetAtTime(1, t + big[1], 0.5); }
  }
  /** Several at once, each at its own moment. */
  beats(list: readonly Beat[]) { for (const [at, name, how] of list) this.cue(name, at ? { ...how, wait: at } : how); }

  set(to: Partial<Levels>) {
    Object.assign(this.levels, to); try { localStorage.setItem(KEY, JSON.stringify(this.levels)); } catch { /* then only for now */ }
    if (this.levels.on) { this.wake(); void this.unpackLate(); } else if (this.ctx) void this.ctx.suspend().catch(() => {});
    this.level();
  }
  private async unpackLate() { if (this.ctx && !this.takes) await this.unpack(); }
  /** Squared, because half way up a slider should sound half as loud. */
  private level() { const c = this.ctx; if (!c) return; this.score.gain.setTargetAtTime((this.levels.music * 1.2) ** 2, c.currentTime, 0.03); this.fx.gain.setTargetAtTime((this.levels.effects * 1.2) ** 2, c.currentTime, 0.03); }
  /** For the tests that listen in. */
  get state() { const c = this.ctx; return { ctx: c?.state ?? 'none', tune: this.now?.tune ?? null, want: this.want, shift: this.shift, ready: !!this.takes, tunes: [...this.tunes.keys()], voices: this.voices }; }
}

/** Seconds to the click: the loudest instant of the first fifth of a second or so. */
export function clickAt(d: Float32Array, rate: number) { let k = 0; for (let i = 0, n = Math.min(d.length, Math.round(rate * 0.24)); i < n; i++) if (Math.abs(d[i]) > Math.abs(d[k])) k = i; return k / rate; }

export const sound = new Sound();
export const cue = (name: Cue, how?: How) => sound.cue(name, how);
