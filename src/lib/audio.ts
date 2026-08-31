/**
 * Station audio — entirely synthesized, zero audio files.
 *
 * Everything routes through one shared AudioContext that is not created at
 * all until the listener asks for sound. Every emitter below is a no-op while
 * the context is missing or suspended, so a muted station costs nothing and
 * nothing can ever play uninvited.
 *
 * Voicing note: cold and thin on purpose — sine and triangle bodies, bandpass
 * noise, long exponential tails. Control room, not spaceship bridge.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;

function live(): AudioContext | null {
  return ctx && ctx.state === "running" && master ? ctx : null;
}

export function isAudioLive(): boolean {
  return live() !== null;
}

export async function startAudio(): Promise<void> {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.85;
    master.connect(ctx.destination);

    // one second of white noise, reused by every noise-based voice
    const len = ctx.sampleRate;
    noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  await ctx.resume();
}

export async function stopAudio(): Promise<void> {
  if (ctx) await ctx.suspend();
}

function noiseSource(c: AudioContext): AudioBufferSourceNode {
  const src = c.createBufferSource();
  src.buffer = noise;
  src.loop = true;
  return src;
}

/** Short tonal blip with an exponential tail. The workhorse voice. */
function blip(
  freq: number,
  {
    gain = 0.12,
    decay = 0.9,
    drop = 0.85,
    type = "sine" as OscillatorType,
    delay = 0,
  } = {},
): void {
  const c = live();
  if (!c || !master) return;
  const t = c.currentTime + delay;

  const osc = c.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * drop), t + decay);

  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);

  osc.connect(g);
  g.connect(master);
  osc.start(t);
  osc.stop(t + decay + 0.05);
}

/**
 * Radar return. Fired when the sweep crosses something on the scope — pitch
 * carries which kind of thing it hit.
 */
export function radarPing(freq = 720, gain = 0.1): void {
  blip(freq, { gain, decay: 1.15, drop: 0.8 });
  // faint octave shimmer gives the ping its metallic edge
  blip(freq * 2, { gain: gain * 0.22, decay: 0.5, drop: 0.75, type: "triangle" });
}

/** The sweep itself passing: a thin band of noise rising and falling once. */
export function radarSweep(): void {
  const c = live();
  if (!c || !master) return;
  const t = c.currentTime;

  const src = noiseSource(c);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 14;
  bp.frequency.setValueAtTime(380, t);
  bp.frequency.linearRampToValueAtTime(1500, t + 0.5);
  bp.frequency.linearRampToValueAtTime(420, t + 1.0);

  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.05, t + 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);

  src.connect(bp);
  bp.connect(g);
  g.connect(master);
  src.start(t);
  src.stop(t + 1.05);
}

/** Tiny click as your dish steps across the sky. */
export function detentTick(): void {
  const c = live();
  if (!c || !master) return;
  const t = c.currentTime;

  const src = noiseSource(c);
  const hp = c.createBiquadFilter();
  hp.type = "bandpass";
  hp.frequency.value = 2600;
  hp.Q.value = 2.5;

  const g = c.createGain();
  g.gain.setValueAtTime(0.05, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);

  src.connect(hp);
  hp.connect(g);
  g.connect(master);
  src.start(t);
  src.stop(t + 0.06);
}

/** Your dish came onto the probe's bearing. */
export function bearingLock(): void {
  blip(560, { gain: 0.1, decay: 0.28, drop: 1 });
  blip(840, { gain: 0.11, decay: 0.7, drop: 1, delay: 0.09 });
}

/** ...and drifted back off it. */
export function bearingLost(): void {
  blip(360, { gain: 0.07, decay: 0.5, drop: 0.7 });
}

/** Most of the array agreed. A quiet chord, once, on the way up only. */
export function arrayAgreement(): void {
  blip(392, { gain: 0.075, decay: 1.5, drop: 1, type: "triangle" });
  blip(588, { gain: 0.06, decay: 1.5, drop: 1, type: "triangle", delay: 0.07 });
  blip(784, { gain: 0.05, decay: 1.6, drop: 1, type: "triangle", delay: 0.14 });
}

/** Someone else arrived on the array. */
export function listenerBlip(): void {
  blip(1180, { gain: 0.045, decay: 0.22, drop: 0.9, type: "triangle" });
}

/**
 * Carrier-noise bed: white noise through a bandpass that opens and rises as
 * the signal strengthens, with a very slow LFO drifting the center frequency
 * so it never sounds like a loop.
 */
export class CarrierAudio {
  private filter: BiquadFilterNode | null = null;
  private gain: GainNode | null = null;
  private src: AudioBufferSourceNode | null = null;
  private lfo: OscillatorNode | null = null;

  start(strength: number): void {
    const c = live();
    if (!c || !master || this.src) {
      this.setStrength(strength);
      return;
    }

    const src = noiseSource(c);
    const filter = c.createBiquadFilter();
    filter.type = "bandpass";

    const gain = c.createGain();
    gain.gain.value = 0.0001;

    const lfo = c.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 90;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
    lfo.start();

    this.src = src;
    this.filter = filter;
    this.gain = gain;
    this.lfo = lfo;

    this.setStrength(strength);
    gain.gain.linearRampToValueAtTime(
      this.targetGain(strength),
      c.currentTime + 0.4,
    );
  }

  setStrength(strength: number): void {
    const c = live();
    if (!c || !this.filter || !this.gain) return;
    const t = c.currentTime;
    this.filter.frequency.setTargetAtTime(400 + 2200 * strength, t, 0.5);
    this.filter.Q.setTargetAtTime(9 - 6 * strength, t, 0.5);
    this.gain.gain.setTargetAtTime(this.targetGain(strength), t, 0.5);
  }

  stop(): void {
    try {
      this.src?.stop();
      this.lfo?.stop();
    } catch {
      // already stopped
    }
    this.src = null;
    this.lfo = null;
    this.filter = null;
    this.gain = null;
  }

  private targetGain(strength: number): number {
    return 0.02 + 0.05 * strength;
  }
}
