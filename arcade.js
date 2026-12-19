// Shared by the launcher and all games, including when opened via file://.
window.Arcade = (() => {
  const scoreKeys = [
    'astro_pixel_storm_highscore_v1',
    'astro_vanguardia_hi',
    'astro_cosmos_ultra_highscore_v3',
    'nebula_citadel_zero_highscore_v4',
    'starship_pulse_highscore_v5'
  ];
  const soundKey = 'astro_arcade_sound';
  const fallback = new Map();

  function read(key) {
    if (fallback.has(key)) return fallback.get(key);
    try { return localStorage.getItem(key); }
    catch { return null; }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, value);
      fallback.delete(key);
    } catch {
      // Storage may be disabled or full. Keep the current session playable.
      fallback.set(key, value);
    }
  }

  function best(version) {
    const score = Number(read(scoreKeys[version - 1]));
    return Number.isSafeInteger(score) && score > 0 ? score : 0;
  }

  function saveBest(version, score) {
    if (score > best(version)) write(scoreKeys[version - 1], String(score));
  }

  function bindSound(button, apply = () => {}) {
    let enabled = read(soundKey) !== 'off';
    function update(interactive = false) {
      button.setAttribute('aria-pressed', String(enabled));
      button.setAttribute('aria-label', 'Sonido');
      button.title = enabled ? 'Silenciar (M)' : 'Activar sonido (M)';
      apply(enabled, interactive);
    }
    function toggle() {
      enabled = !enabled;
      write(soundKey, enabled ? 'on' : 'off');
      update(true);
    }
    button.addEventListener('click', toggle);
    window.addEventListener('pageshow', () => {
      enabled = read(soundKey) !== 'off';
      update();
    });
    update();
    return toggle;
  }

  function bindGameSound(button, audio) {
    return bindSound(button, (enabled, interactive) => {
      audio.enabled = enabled;
      if (enabled && interactive) audio.unlock();
      button.textContent = enabled ? 'SFX' : 'MUTE';
      button.classList.toggle('active', enabled);
    });
  }

  function pauseOnBlur(keys, pause) {
    function release() {
      for (const key of Object.keys(keys)) keys[key] = false;
      pause();
    }
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) release();
    });
  }

  // The wide games use object-fit: contain. Ignore the letterbox margins when
  // converting a screen position to the game's coordinate system.
  function bindPilot(canvas, pointer, isPlaying, special) {
    const pad = document.createElement('div');
    pad.className = 'pilot-pad';
    pad.textContent = 'Desliza para pilotar';
    canvas.parentElement.append(pad);

    function move(event) {
      if (!isPlaying() || !event.isPrimary) return;
      const surface = event.currentTarget;
      const rect = surface.getBoundingClientRect();
      let x = (event.clientX - rect.left) / rect.width;
      let y = (event.clientY - rect.top) / rect.height;
      if (surface === canvas) {
        const scale = Math.min(rect.width / canvas.width, rect.height / canvas.height);
        x = .5 + (x - .5) * rect.width / (scale * canvas.width);
        y = .5 + (y - .5) * rect.height / (scale * canvas.height);
      } else {
        if (!pad.hasPointerCapture(event.pointerId)) return;
        pad.style.setProperty('--x', x * 100 + '%');
        pad.style.setProperty('--y', y * 100 + '%');
      }
      pointer.x = x * canvas.width;
      pointer.y = y * canvas.height;
      pointer.active = true;
    }

    for (const surface of [canvas, pad]) {
      surface.addEventListener('pointermove', move);
      surface.addEventListener('pointerdown', event => {
        if (!isPlaying() || !event.isPrimary) return;
        if (event.button === 2) return special();
        surface.setPointerCapture(event.pointerId);
        pointer.firing = pointer.tap = true;
        move(event);
      });
      surface.addEventListener('lostpointercapture', event => {
        if (event.isPrimary) pointer.firing = false;
      });
    }
    canvas.addEventListener('contextmenu', event => event.preventDefault());
  }

  return { best, saveBest, bindSound, bindGameSound, pauseOnBlur, bindPilot };
})();
