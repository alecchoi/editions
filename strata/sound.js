// Strata · generative score in D. No network, samples, or audio before a gesture.
(() => {
  'use strict';
  let ctx, output, meter, air, color, echoPan, pulse, drone, wind;
  let enabled = false, generation = 0, clock, sleep, next = 0, beat = 0;
  let p = 0, x = .5, y = .5, energy = 0;
  const samples = new Uint8Array(512);
  const hz = key => 440 * 2 ** ((key - 69) / 12);
  const scene = () => Math.max(0, 1 - 2 * Math.abs(p - .5));

  function gain(value, dest) {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(dest);
    return node;
  }

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    meter = ctx.createAnalyser();
    meter.fftSize = samples.length;
    meter.connect(ctx.destination);
    output = gain(0, meter);
    color = ctx.createBiquadFilter();
    color.frequency.value = 1400;
    color.connect(output);

    // Reflections, with a damped return and pointer-directed stereo image.
    const delay = ctx.createDelay();
    delay.delayTime.value = .596;
    const damp = ctx.createBiquadFilter();
    damp.frequency.value = 1050;
    delay.connect(damp);
    damp.connect(gain(.49, delay));
    echoPan = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1, output);
    if (echoPan.pan) echoPan.connect(output);
    damp.connect(gain(.38, echoPan));
    color.connect(delay);
    pulse = gain(.01, output);

    // Two bands of mountain air from a single loop of unpitched noise.
    const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const breeze = ctx.createBufferSource();
    breeze.buffer = noise;
    breeze.loop = true;
    wind = gain(.25, output);
    function sway(param, speed, depth) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = speed;
      lfo.connect(gain(depth, param));
      lfo.start();
    }
    air = [315, 830].map((f, i) => {
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.Q.value = 2.8;
      band.frequency.value = f;
      breeze.connect(band);
      band.connect(gain(i ? .21 : .54, wind));
      sway(band.frequency, i ? .058 : .089, f * .25);
      return band;
    });
    breeze.start();

    // Crossfade sustained open voicings without bending pitches on scroll.
    drone = [[38,45,54,61],[35,42,50,57],[43,50,59,66]].map((keys, j) => {
      const chord = gain(0, color);
      keys.forEach((key, i) => {
        const osc = ctx.createOscillator();
        osc.frequency.value = hz(key);
        osc.detune.value = [0,-4,3,-2][i];
        const amplitude = gain([.117,.06,.044,.024][i], chord);
        sway(amplitude.gain, .026 + .019*i + .005*j, amplitude.gain.value * .37);
        osc.connect(amplitude);
        osc.start();
      });
      return chord;
    });
  }

  function update(progress, horizontal = .5, vertical = .5) {
    [p,x,y] = [progress,horizontal,vertical];
    if (!ctx || !enabled || document.hidden) return;
    const set = (param, value) => param.setTargetAtTime(value, ctx.currentTime, .35);
    const middle = scene();
    [Math.max(1 - 2*p,0), middle, Math.max(2*p - 1,0)]
      .forEach((amount,i) => set(drone[i].gain, amount));
    set(wind.gain, .34 - p*.25);
    set(air[1].frequency, 630 + 440*x);
    set(color.frequency, 740 + 740*middle + 850*(1-y));
    if (echoPan.pan) set(echoPan.pan, (x-.5)*1.3);
    set(pulse.gain, middle**2);
  }

  function note(t, key, volume, length, drum = false) {
    const o = ctx.createOscillator();
    const env = gain(0, drum ? pulse : color);
    o.connect(env);
    o.frequency.setValueAtTime(hz(key), t);
    if (drum) o.frequency.exponentialRampToValueAtTime(52, t+.11);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(volume,t+(drum ? .007 : .038));
    env.gain.exponentialRampToValueAtTime(.0001,t+length);
    o.start(t);
    o.stop(t+length+.01);
  }

  function tick() {
    const now = ctx.currentTime;
    if (next < now) next = now+.015;
    while (next < now+.18) {
      const n = beat % 16;
      const key = [74,69,76,78,81,73,71,66][(beat*5+Math.floor(beat/16))%8];
      const t = next + (beat%2 ? .026 : 0);
      if ([0,5,10].includes(n) || (n===13 && p<.85)) {
        note(t,key,.098-.027*p,3.8);
        note(t,key+12,.017,1.8);
      }
      if (scene()>.15 && [0,4,7,10,12].includes(n)) note(t,46,n%4 ? .065 : .16,.47,true);
      beat++;
      next += .397;
    }
  }

  async function sync() {
    const id = ++generation;
    clearTimeout(sleep);
    clearInterval(clock);
    if (!ctx) return false;
    if (!enabled || document.hidden) {
      output.gain.setTargetAtTime(0,ctx.currentTime,.028);
      sleep = setTimeout(() => ctx.suspend().catch(()=>{}),160);
      return false;
    }
    await ctx.resume();
    if (id !== generation) return enabled;
    if (ctx.state !== 'running') return enabled = false;
    update(p,x,y);
    output.gain.setTargetAtTime(1.25,ctx.currentTime,.06);
    beat = 0;
    next = ctx.currentTime + .025;
    tick();
    clock = setInterval(tick,80);
    return true;
  }

  document.addEventListener('visibilitychange', () => {
    if (enabled) sync().catch(() => { enabled=false; });
  });
  window.score = {
    update,
    async toggle() {
      try {
        if (!enabled) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch {} }
        if (!ctx) build();
        enabled = !enabled;
        return await sync();
      } catch {
        enabled = false;
        return false;
      }
    },
    level() {
      if (!enabled || document.hidden || ctx?.state !== 'running') return 0;
      meter.getByteTimeDomainData(samples);
      let sum = 0;
      for (const s of samples) sum += (s - 128)**2;
      energy += .22 * (Math.min(1,Math.sqrt(sum/samples.length)/16)-energy);
      return energy;
    }
  };
})();
