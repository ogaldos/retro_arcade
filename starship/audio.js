// Starship Pulse — four-voice arcade score and synthesised effects.
window.PulseAudio = (() => {
  'use strict';

  // Tonic in MIDI, tempo, chord roots and one bar of eighth notes per string.
  // Digits are minor-scale degrees (8 and 9 in the next octave), - ties, . rests.
  const themes = [
    { tonic: 45, bpm: 142, chords: '16371645', lead: [
      '1-35.875', '6-5-3-4-', '3-575-3-', '427-2-.5',
      '1-35.879', '8-6-5-43', '4-638-76', '5--32---'
    ] },
    { tonic: 38, bpm: 136, chords: '11451675', lead: [
      '5.5-35.4', '3-.21-35', '6-468.76', '5---.32.',
      '5.5-38.9', '8-6.5-34', '72.47-65', '2--.5---'
    ] },
    { tonic: 43, bpm: 150, chords: '63176547', lead: [
      '.36.86.3', '5-.357-9', '8-5.3-15', '7-427-..',
      '.36.89.8', '7-525-3.', '4-648-76', '7-9-724.'
    ] },
    { tonic: 41, bpm: 156, chords: '15164175', lead: [
      '1.135.13', '2.257.32', '1.158.75', '6-5-3-.6',
      '4.468.64', '5-31.358', '7.749-74', '5--.232.'
    ] },
    { tonic: 40, bpm: 148, chords: '14736145', lead: [
      '8--.758-', '6-4-364-', '7--.429-', '8-753---',
      '6-8-6356', '5-3-1589', '8-647-64', '5---.321'
    ] }
  ];
  const bossTheme = {
    chords: '11651465', lead: [
      '1.151.83', '1.1532.1', '6.638.65', '5.272.32',
      '8-531.13', '4.648-76', '6-865.43', '2.572-..'
    ]
  };
  const minor = [0, 2, 3, 5, 7, 8, 10];
  const pitch = midi => 440 * 2 ** ((midi - 69) / 12);
  const degree = index => minor[index % 7] + 12 * Math.floor(index / 7);

  let ctx, noise, band, effects, timer;
  let enabled = true;
  let stage = 0;
  let mode = 'off';
  let step = 0;
  let nextTime = 0;
  const last = new Map();

  function unlock() {
    if (!enabled) return;
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      try {
        ctx = new Context();
      } catch {
        return; // Audio may be unavailable in a restricted browser.
      }
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      effects = bus();
      startTrack();
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  function bus() {
    const node = ctx.createGain();
    node.connect(ctx.destination);
    return node;
  }

  function fade(node) {
    if (!node) return;
    node.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.02);
    setTimeout(() => node.disconnect(), 40);
  }

  // Each voice has its own short envelope and a hard stop, including noise.
  function play(out, source, at, duration, level, filter = null) {
    const volume = ctx.createGain();
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(level, at + 0.004);
    volume.gain.exponentialRampToValueAtTime(level * 0.25, at + duration * 0.72);
    volume.gain.linearRampToValueAtTime(0, at + duration);
    if (filter) source.connect(filter);
    (filter || source).connect(volume);
    volume.connect(out);
    source.onended = () => {
      source.disconnect();
      filter?.disconnect();
      volume.disconnect();
    };
    source.start(at);
    source.stop(at + duration);
  }

  function tone(out, at, wave, from, to, duration, level) {
    const source = ctx.createOscillator();
    source.type = wave;
    source.frequency.setValueAtTime(from, at);
    if (from !== to) source.frequency.exponentialRampToValueAtTime(to, at + duration);
    play(out, source, at, duration, level);
  }

  function hiss(out, at, cutoff, duration, level, type = 'lowpass') {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = cutoff;
    play(out, source, at, duration, level, filter);
  }

  function beat(at, tick) {
    const boss = mode === 'boss';
    const { tonic } = themes[stage];
    const { chords, lead } = boss ? bossTheme : themes[stage];
    const bar = Math.floor(step / 16) % chords.length;
    const pos = step % 16;
    const root = Number(chords[bar]) - 1;
    const note = (wave, midi, ticks, gain, delay = 0) => {
      const hz = pitch(midi);
      tone(band, at + delay * tick, wave, hz, hz, tick * ticks, gain);
    };

    // Bass ostinato, syncopated counterline and a second pass with echoes.
    if (pos % 2 === 0) {
      const pulse = pos / 2;
      const octave = boss ? [0,0,1,0,0,1,0,1] : [0,1,0,0,1,0,1,0];
      note('triangle', tonic + degree(root) + 12 * octave[pulse], 1.65, 0.088);
      const phrase = lead[bar];
      const key = Number(phrase[pulse]);
      if (key) {
        let length = 1;
        while (phrase[pulse + length] === '-') length++;
        const midi = tonic + 24 + degree(key - 1);
        note(boss ? 'sawtooth' : 'square', midi, length * 2 - 0.28, boss ? 0.036 : 0.025);
        if (step >= 128 && !boss) note('triangle', midi, 1.7, 0.023, 3);
      }
    } else {
      const pattern = boss ? [0,4,0,2] : [0,2,4,7];
      note('square', tonic + 12 + degree(root + pattern[(pos >> 1) % 4]), 0.84, 0.010);
    }

    // Kick, snare and filtered noise hats. A fill leads back into the hook.
    if (pos % 8 === 0 || pos === 10 || (boss && pos % 8 === 3)) {
      tone(band, at, 'sine', 155, 44, 0.13, 0.105);
    }
    if (pos % 8 === 4 || (bar === 7 && pos >= 14)) {
      hiss(band, at, 4000, 0.105, 0.068);
      tone(band, at, 'triangle', 240, 118, 0.082, 0.055);
    } else if (pos % 4 === 2 || (boss && pos % 2)) {
      hiss(band, at, 6600, 0.046, 0.022, 'highpass');
    }
    step = (step + 1) % 256;
  }

  // Schedule against the audio clock so uneven rendering never alters tempo.
  function schedule() {
    if (!band || ctx.state !== 'running') return;
    const tick = 15 / (mode === 'boss' ? 162 + stage * 3 : themes[stage].bpm);
    const now = ctx.currentTime;
    if (nextTime < now) nextTime = now + 0.008;
    while (nextTime < now + 0.135) {
      beat(nextTime, tick);
      nextTime += tick;
    }
  }

  function startTrack() {
    if (!ctx || !enabled || mode === 'off') return;
    band = bus();
    nextTime = 0;
    step = 0;
    schedule();
    timer = setInterval(schedule, 40);
  }

  function stopTrack() {
    clearInterval(timer);
    fade(band);
    band = null;
  }

  function music(nextStage, nextMode) {
    if (stage === nextStage && mode === nextMode) return;
    stopTrack();
    stage = nextStage;
    mode = nextMode;
    startTrack();
  }

  function enable(value) {
    if (enabled === value) return;
    enabled = value;
    if (!ctx) return;
    if (enabled) {
      effects = bus();
      startTrack();
    } else {
      stopTrack();
      fade(effects);
      last.clear();
    }
  }

  const cooldown = {
    shot: 0.075, laser: 0.095, spread: 0.09, missile: 0.12, hit: 0.064, kill: 0.08,
    boom: 0.18, hurt: 0.28, warning: 0.85, bomb: 0.4, launch: 0.5,
    clear: 1, gameover: 1, victory: 1
  };

  function sfx(name) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    if (now - (last.get(name) ?? -Infinity) < (cooldown[name] || 0.08)) return;
    last.set(name, now);
    const sweep = (wave, from, to, duration, gain, delay = 0) =>
      tone(effects, now + delay, wave, from, to, duration, gain);
    const jingle = (notes, length) => notes.forEach((midi, i) => {
      const duration = i === notes.length - 1 ? length * 3 : length;
      sweep('square', pitch(midi), pitch(midi), duration, 0.044, i * length);
      sweep('triangle', pitch(midi - 12), pitch(midi - 12), duration, 0.06, i * length);
    });

    switch (name) {
      case 'select': sweep('triangle', 620, 1080, 0.065, 0.1); break;
      case 'shot': sweep('square', 840, 240, 0.067, 0.025); break;
      case 'laser': sweep('triangle', 1550, 190, 0.125, 0.055); break;
      case 'spread':
        sweep('square', 570, 185, 0.079, 0.019);
        sweep('triangle', 870, 240, 0.079, 0.039, 0.02);
        break;
      case 'missile':
        hiss(effects, now, 2300, 0.17, 0.056);
        sweep('sawtooth', 150, 660, 0.14, 0.035);
        break;
      case 'hit': sweep('triangle', 260, 100, 0.04, 0.057); break;
      case 'kill':
        hiss(effects, now, 2800, 0.13, 0.095);
        sweep('sawtooth', 170, 45, 0.14, 0.06);
        break;
      case 'bomb':
        sweep('triangle', 930, 45, 0.59, 0.125);
        hiss(effects, now + 0.08, 1700, 0.8, 0.21);
        break;
      case 'boom':
        hiss(effects, now, 2100, 0.64, 0.2);
        sweep('sawtooth', 160, 38, 0.46, 0.09);
        sweep('sine', 100, 34, 0.54, 0.13, 0.095);
        break;
      case 'hurt':
        sweep('square', 320, 49, 0.39, 0.061);
        hiss(effects, now, 3700, 0.22, 0.11);
        break;
      case 'warning':
        for (let i = 0; i < 3; i++) sweep('square', 310, 620, 0.17, 0.053, i * 0.27);
        break;
      case 'pickup': jingle([72,76,79,84], 0.05); break;
      case 'launch': jingle([57,64,69,72,76,81], 0.07); break;
      case 'clear': jingle([60,67,72,76,74,79], 0.097); break;
      case 'victory': jingle([62,66,69,74,73,71,69,71,73,76,81,86], 0.128); break;
      case 'gameover': jingle([69,67,64,60,59,55,57,45], 0.17); break;
    }
  }

  return { enable, unlock, music, sfx };
})();
