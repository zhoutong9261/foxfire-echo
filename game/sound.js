// Foxfire's score and action sounds share a bank of struck strings and bells.
const Sound = (() => {
  let ctx, bus, dust, clock, stopTimer, touched = false, muted = false;
  let room = 'battle', step = 0, next = 0;
  const lastNote = new Map();
  const hz = n => 440 * 2 ** ((n - 69) / 12);

  function build() {
    ctx = new AudioContext();
    bus = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -18;
    limiter.knee.value = 14;
    limiter.ratio.value = 6;
    limiter.attack.value = .002;
    limiter.release.value = .12;
    bus.connect(limiter).connect(ctx.destination);
    // A soft, dark reflection under the eaves.
    const reflection = ctx.createDelay();
    const tail = ctx.createGain(), low = ctx.createBiquadFilter();
    reflection.delayTime.value = .32;
    low.frequency.value = 2000;
    tail.gain.value = .22;
    bus.connect(reflection).connect(low).connect(tail).connect(limiter);
    tail.connect(reflection);
    dust = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const samples = dust.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }

  function ring(source, output, t, level, life, rise) {
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(level, t + rise);
    amp.gain.exponentialRampToValueAtTime(.00001, t + life);
    output.connect(amp).connect(bus);
    source.start(t);
    source.stop(t + life + .01);
  }

  function tone(t, from, to, level, life, shape = 'sine', rise = .004) {
    const o = ctx.createOscillator();
    o.type = shape;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + life * .54);
    ring(o, o, t, level, life, rise);
  }

  function brush(t, from, to, level, life) {
    const n = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    n.buffer = dust;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + life * .68);
    n.connect(filter);
    ring(n, filter, t, level, life, .012);
  }

  function bell(t, key, level, life = 1.7) {
    const f = hz(key);
    tone(t, f, f, level, life);
    tone(t, 2.008 * f, 2.008 * f, level * .45, life * .57);
    tone(t, 3.71 * f, 3.71 * f, level * .17, life * .22);
  }

  function string(t, key, level) {
    const f = hz(key);
    tone(t, f * 1.012, f, level, 1.25, 'triangle');
    tone(t, 2 * f, f * 1.992, level * .26, .36);
  }

  // Eight-bar phrases. Each room changes the answering melody and pulse.
  const verse = {
    battle: [74, 69, 70, 67, 63, 62, 67, 69, 74, 75, 70, 69, 67, 62],
    boss:   [62, 63, 62, 57, 58, 55, 51, 50, 62, 69, 67, 63, 62, 50],
    map:    [69, 74, 77, 72, 69, 67, 62, 65, 67, 69, 72, 69, 67, 62],
    reward: [74, 77, 79, 81, 77, 74, 69, 72, 74, 77, 74, 72, 69, 74],
    won:    [74, 81, 86, 81, 79, 77, 74, 69, 72, 74, 77, 74, 69, 74],
    lost:   [69, 67, 63, 62, 57, 55, 50, 57, 58, 55, 51, 50, 45, 50]
  };
  const attacks = [0, 3, 4, 7, 10, 12, 16, 18, 19, 21, 23, 26, 27, 28];
  function score() {
    while (next < ctx.currentTime + .2) {
      const t = next, i = step % 32, note = attacks.indexOf(i);
      const boss = room === 'boss', fight = boss || room === 'battle';
      if (i % 8 === 0) {
        const f = hz([38, 43, 34, 38][i / 8] + (fight ? 0 : 12));
        tone(t, f, f, .048, 4.8, 'sine', .45);
        tone(t, f * 1.502, f * 1.499, .027, 4, 'sine', .6);
      }
      if (note >= 0 && (fight || note % 3 !== 1)) {
        const key = verse[room][note];
        if (step % 64 < 32) string(t, key, .036);
        else if (note % 2 === 0) bell(t, key + 12, .018, 2.4);
      }
      if (fight && (i % 8 === 0 || (boss && [3, 6].includes(i % 8)))) {
        tone(t, 175, 55, i % 8 ? .055 : .09, .5);
      }
      step++;
      next += boss ? .32 : fight ? .41 : .54;
    }
  }

  function sync() {
    if (!ctx) return;
    clearTimeout(stopTimer);
    if (muted || document.hidden) {
      clearInterval(clock);
      clock = null;
      bus.gain.setTargetAtTime(0, ctx.currentTime, .012);
      stopTimer = setTimeout(() => ctx.suspend().catch(() => {}), 80);
    } else {
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      if (clock) return;
      bus.gain.setTargetAtTime(.68, ctx.currentTime, .02);
      next = ctx.currentTime + .15;
      clock = setInterval(score, 100);
    }
  }

  function unlock() {
    touched = true;
    if (muted || typeof AudioContext === 'undefined') return;
    try {
      if (!ctx) build();
      sync();
    } catch { ctx = null; }
  }

  function setMuted(value) {
    muted = !!value;
    if (!muted && touched) unlock();
    else sync();
  }

  function scene(name) {
    if (name === room || !Object.hasOwn(verse, name)) return;
    room = name;
    step = 0;
    if (ctx) next = ctx.currentTime + .45;
  }

  function play(cue) {
    if (!ctx || muted || document.hidden) return;
    const t = ctx.currentTime;
    // An area hit can report several targets on the same audio frame.
    if (t - (lastNote.get(cue) ?? -1) < (cue === 'hover' ? .09 : .065)) return;
    lastNote.set(cue, t);
    const peal = (...keys) => keys.forEach((n, i) => bell(t + i * .105, n, .085));
    switch (cue) {
      case 'hover':
        tone(t, 800, 910, .026, .085);
        break;
      case 'pick': string(t, 74, .09); break;
      case 'strike':
        brush(t, 4200, 330, .37, .23);
        tone(t + .04, 270, 57, .19, .32, 'triangle');
        break;
      case 'guard': string(t, 50, .14); bell(t, 69, .08); break;
      case 'spark': peal(81, 86); break;
      case 'burn': brush(t, 260, 3100, .32, .67); string(t, 57, .1); break;
      case 'echo': peal(74, 81, 86); break;
      case 'hurt': tone(t, 145, 34, .24, .53, 'triangle'); brush(t, 1300, 160, .32, .42); break;
      case 'draw': brush(t, 1600, 5500, .13, .19); break;
      case 'turn': string(t, 62, .12); string(t + .105, 57, .1); break;
      case 'win': peal(62, 69, 74, 77, 81, 86); break;
      case 'lose': peal(63, 62, 57, 50); break;
      case 'chime': peal(69, 74); break;
      case 'break': brush(t, 5600, 580, .4, .44); peal(86, 75, 63); break;
    }
  }
  document.addEventListener('visibilitychange', sync);
  return { unlock, setMuted, scene, play };
})();
