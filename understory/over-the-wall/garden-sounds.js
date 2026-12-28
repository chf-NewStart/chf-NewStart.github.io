// Short garden sounds, synthesized only after a player opts in.
(() => {
  'use strict';
  let ctx,
    noise,
    output,
    enabled = false;
  const voices = new Set();

  function reset() {
    if (!voices.size) return;
    const now = ctx.currentTime;
    output.gain.setTargetAtTime(0, now, 0.003);
    for (const source of voices) source.stop(now + 0.016);
    voices.clear();
    output = null;
  }

  function enable(on) {
    enabled = false;
    if (!on) {
      reset();
      return false;
    }
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        noise = ctx.createBuffer(1, 2 * ctx.sampleRate, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      enabled = true;
    } catch {
      /* Sound is optional. */
    }
    return enabled;
  }

  function play(name) {
    if (!enabled || ctx.state === 'closed' || voices.size > 36) return;
    if (!output) {
      output = ctx.createGain();
      output.connect(ctx.destination);
    }
    const now = ctx.currentTime;
    const variation = 0.95 + Math.random() * 0.1;

    // Sweep either a whistle or the centre frequency of a band of rustling noise.
    function pulse(air, delay, length, attack, level, ...hz) {
      const start = now + delay;
      const source = air ? ctx.createBufferSource() : ctx.createOscillator();
      const sound = air ? ctx.createBiquadFilter() : source;
      if (air) {
        source.buffer = noise;
        sound.type = 'bandpass';
        source.connect(sound);
      }
      sound.frequency.setValueAtTime(hz[0] * variation, start);
      for (let i = 1; i < hz.length; i++) {
        sound.frequency.exponentialRampToValueAtTime(hz[i] * variation, start + (length * i) / (hz.length - 1));
      }
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, start);
      env.gain.linearRampToValueAtTime(level, start + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, start + length);
      sound.connect(env);
      env.connect(output);
      voices.add(source);
      source.onended = () => voices.delete(source);
      if (air) source.start(start, Math.random() * (noise.duration - length));
      else source.start(start);
      source.stop(start + length);
    }
    const air = pulse.bind(null, true);
    const tone = pulse.bind(null, false);
    switch (name) {
      case 'wipe':
        air(0, 0.3, 0.09, 0.11, 310, 730, 420);
        break;
      case 'write':
        for (let i = 0; i < 4; i++) air(i * 0.068, 0.086, 0.025, 0.032, 1550, 2730, 1020);
        break;
      case 'bird':
        tone(0, 0.19, 0.053, 0.041, 1550, 1980, 1850, 1310, 1190);
        tone(0.165, 0.095, 0.031, 0.032, 1830, 2370, 1970);
        tone(0.245, 0.13, 0.026, 0.021, 2190, 2430, 1580, 1320);
        break;
      case 'wings':
        for (let i = 0; i < 4; i++) {
          air(0.13 * i, 0.165, 0.045, 0.36 - i * 0.055, 320, 1050, 440);
          air(0.13 * i + 0.045, 0.08, 0.011, 0.066, 2300, 1160);
        }
        break;
      case 'rustle':
        for (let i = 0; i < 8; i++) {
          air(i * 0.031 + Math.random() * 0.024, 0.14, 0.024, 0.065, 850 + Math.random() * 2100, 680);
        }
        break;
      case 'thump':
        tone(0, 0.17, 0.007, 0.16, 225, 88, 66);
        air(0, 0.16, 0.009, 0.22, 1250, 240);
        air(0.081, 0.13, 0.009, 0.095, 2200, 550);
        break;
      case 'peck':
        air(0, 0.066, 0.002, 0.19, 2600, 730);
        tone(0, 0.054, 0.002, 0.075, 970, 360);
        break;
      case 'sprout':
        air(0, 0.31, 0.056, 0.16, 430, 1820, 870);
        tone(0.092, 0.12, 0.018, 0.057, 315, 890, 1230);
        air(0.132, 0.22, 0.04, 0.076, 2180, 1120);
        break;
      case 'water':
        air(0, 0.78, 0.13, 0.09, 3200, 1740, 2800);
        for (let i = 0; i < 9; i++) {
          const pitch = 470 + Math.random() * 1070;
          tone(i * 0.052 + Math.random() * 0.046, 0.088, 0.006, 0.033, pitch, pitch * 1.72);
        }
        break;
      case 'wind':
        air(0, 1.6, 0.48, 0.19, 255, 580, 410, 230);
        air(0.22, 1.22, 0.48, 0.062, 660, 1390, 510);
        break;
      case 'tap':
        tone(0, 0.067, 0.003, 0.061, 600, 315);
        air(0, 0.052, 0.003, 0.064, 1600, 810);
        break;
    }
  }

  window.gardenSounds = { enable, play, reset };
})();
