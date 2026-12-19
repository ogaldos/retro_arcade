(() => {
  'use strict';
  const { Game, levels, items } = PulseGame;
  const audio = PulseAudio;
  const el = id => document.getElementById(id);
  const canvas = el('flight');
  const help = el('manual');
  const weapons = [...document.querySelectorAll('[data-weapon]')];
  const format = score => String(score).padStart(7, '0');
  const keys = {};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let best = Arcade.best(5);
  let game, paused = false, auto = true, weapon = 0, focus = false;
  let previousFrame, accumulator = 0, overAt = 0, lastMode;
  let pointer = null, target = null, pendingFire = false;
  let lastHud = '';

  for (const [i, level] of levels.entries()) {
    const row = document.createElement('li');
    row.innerHTML = '<canvas width="148" height="90"></canvas><div><small>Sector 0' +
      (i + 1) + '</small>' + level.name + '</div>';
    el('levels').append(row);
  }
  for (const [key, [name, color]] of Object.entries(items)) {
    const icon = document.createElement('span');
    icon.innerHTML = '<b style="color:' + color + '">' + key + '</b> ' + name.toLowerCase();
    el('items').append(icon);
  }
  PulseView.icons();

  const active = () => game && !game.over && !paused;
  const toggleSound = Arcade.bindSound(el('sound'), (enabled, interactive) => {
    audio.enable(enabled);
    if (enabled && interactive) audio.unlock();
  });

  function updateHud() {
    const p = game?.player;
    const stage = game?.stage ?? 0;
    const score = game?.score ?? 0;
    const combo = game?.multiplier ?? 1;
    const wings = p?.wings ?? 1;
    const values = [stage, score, combo, p?.lives, p?.bombs, wings, p?.shield, p?.power, weapon,
      focus, auto, paused, game?.mode, best].join('/');
    if (lastHud === values) return;
    lastHud = values;
    el('hud').hidden = !active();
    el('score').textContent = el('hud-score').textContent = format(score);
    el('best').textContent = format(Math.max(score, best));
    el('shield').hidden = !p?.shield;
    el('combo').textContent = combo > 1 ? '×' + combo : '';
    if (p && el('lives').childElementCount !== p.lives) {
      el('lives').replaceChildren();
      el('lives').setAttribute('aria-label', p.lives + ' vidas');
      for (let i = 0; i < p.lives; i++) {
        const life = document.createElement('canvas');
        life.width = life.height = 32;
        PulseSprites.draw(life.getContext('2d'), 'player', 16, 16, 0);
        el('lives').append(life);
      }
    }
    [...el('levels').children].forEach((li, i) => {
      li.className = i < stage || game?.mode === 'won' ? 'passed' : i === stage ? 'current' : '';
    });
    [...el('power').children].forEach((bar, i) => bar.classList.toggle('active', i < (p?.power ?? 1)));
    weapons.forEach((button, i) => button.setAttribute('aria-pressed', weapon === i));
    el('auto').setAttribute('aria-pressed', auto);
    el('formation').textContent = focus ? 'Cerrada' : 'Libre';
    el('wing').setAttribute('aria-label', 'Satélites en formación ' + (focus ? 'cerrada' : 'libre') + ' · ' + wings + ' de 2');
    const wing = el('wing').querySelector('canvas').getContext('2d');
    wing.clearRect(0, 0, 36, 18);
    for (let i = 0; i < 2; i++) {
      wing.globalAlpha = i < wings ? 1 : .22;
      PulseSprites.draw(wing, 'wing', 9 + i * 18, 9, 0);
    }
    el('bombs').textContent = '×' + (p?.bombs ?? 3);
    el('bomb').disabled = !active() || !p.bombs || !['level','boss'].includes(game.mode);
    el('pause').disabled = !game || game.over;
    el('pause').setAttribute('aria-label', paused ? 'Continuar' : 'Pausa');
    el('pause').title = paused ? 'Continuar (P)' : 'Pausa (P)';
  }

  function clearInput() {
    for (const key of Object.keys(keys)) keys[key] = false;
    pointer = target = null;
    pendingFire = false;
  }

  function music() {
    const mode = active() && ['level', 'boss'].includes(game.mode) ? game.mode : 'off';
    audio.music(game?.stage ?? 0, mode);
  }

  function start(stage = 0) {
    audio.unlock();
    clearInput();
    game = new Game(stage, weapon, audio.sfx);
    game.player.focus = focus;
    paused = false;
    lastMode = null;
    previousFrame = performance.now();
    accumulator = 0;
    el('intro').hidden = el('break').hidden = true;
    updateHud();
    music();
  }

  function showResult() {
    const won = game.mode === 'won';
    el('result-sector').textContent = 'SECTOR 0' + (game.stage + 1) + ' / 05';
    el('result-title').textContent = paused ? 'En pausa' : won ? '¡Victoria!' : 'Game over';
    el('result-score').textContent = game.score.toLocaleString('es-ES') + ' puntos · ' + game.kills + ' bajas';
    el('result-record').textContent = !paused && game.score > best ? '★ ¡Nuevo récord!' : 'Récord · ' + format(best);
    el('restart').hidden = !paused && (won || !game.stage);
    el('resume').textContent = paused ? 'Continuar' : won || !game.stage ? 'Jugar de nuevo' : 'Repetir sector';
    if (!paused && !won && game.stage) el('result-score').textContent += ' · Repetir reinicia los puntos';
    el('break').hidden = false;
    el('resume').focus({ preventScroll: true });
    clearInput();
    music();
  }

  function pause() {
    if (!active()) return;
    paused = true;
    showResult();
    updateHud();
  }

  function resume() {
    if (!paused) return;
    audio.unlock();
    clearInput();
    el('break').hidden = true;
    paused = false;
    previousFrame = performance.now();
    music();
    updateHud();
  }

  function play() {
    if (!game) start();
    else if (paused) resume();
    else if (game.over) start(game.mode === 'lost' ? game.stage : 0);
  }

  function select(index) {
    weapon = index;
    if (game) game.player.weapon = weapon;
    audio.unlock();
    audio.sfx('select');
    updateHud();
  }

  el('start').onclick = el('resume').onclick = play;
  el('restart').onclick = () => start();
  el('pause').onclick = () => paused ? resume() : pause();
  el('auto').onclick = () => { auto = !auto; updateHud(); };
  el('bomb').onclick = () => { if (active()) game.bomb(); };
  el('wing').onclick = () => {
    focus = !focus;
    if (game) game.player.focus = focus;
    audio.sfx('select');
    updateHud();
  };
  weapons.forEach((btn, i) => btn.onclick = () => select(i));
  el('guide').onclick = () => {
    pause();
    help.showModal();
  };
  el('expand').hidden = !document.fullscreenEnabled;
  el('expand').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { el('expand').hidden = true; }
  };
  Arcade.pauseOnBlur(keys, pause);
  window.addEventListener('pagehide', pause);
  window.addEventListener('keydown', e => {
    if (help.open || e.ctrlKey || e.metaKey || e.altKey) return;
    const code = e.code;
    if (code === 'Enter' && e.target.closest('button,a')) return;
    if (code === 'Space' || code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    keys[code] = true;
    if (code === 'KeyM') toggleSound();
    if (code === 'Escape' || code === 'KeyP') return el('pause').click();
    if (code === 'Space' || code === 'Enter') {
      if (!game?.over || performance.now() - overAt > 550) play();
      if (code === 'Space' && active()) pendingFire = true;
    }
    if (/^(Digit|Numpad)[1-3]$/.test(code)) select(Number(code.at(-1)) - 1);
    if (code === 'KeyE') select((weapon + 1) % weapons.length);
    if (code === 'KeyF') el('auto').click();
    if (code === 'KeyQ') el('wing').click();
    if (code === 'KeyX') el('bomb').click();
    if (/^(Arrow|Key[WASD])/.test(code)) target = null;
  });
  window.addEventListener('keyup', e => { keys[e.code] = false; });

  // Relative touch movement keeps the centre of the ship clear of the finger.
  function steer(e) {
    if (!active() || (pointer !== null && e.pointerId !== pointer)) return;
    if (e.pointerType !== 'mouse' && pointer === null) return;
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * 320 / r.width;
    const y = (e.clientY - r.top) * 432 / r.height;
    if (e.pointerType === 'mouse') target = { x, y };
    else if (!target?.touch) target = { touch: true, x: game.player.x, y: game.player.y, lastX: x, lastY: y };
    else {
      target.x = Math.min(306, Math.max(14, target.x + (x - target.lastX) * 1.3));
      target.y = Math.min(409, Math.max(34, target.y + (y - target.lastY) * 1.3));
      target.lastX = x;
      target.lastY = y;
    }
  }
  canvas.addEventListener('pointerdown', e => {
    if (!active()) return;
    if (e.button === 2) return game.bomb();
    if (pointer !== null) return;
    pointer = e.pointerId;
    pendingFire = true;
    canvas.setPointerCapture(pointer);
    steer(e);
  });
  canvas.addEventListener('pointermove', steer);
  canvas.addEventListener('lostpointercapture', e => {
    if (e.pointerId === pointer) { pointer = null; target = null; }
  });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  function tick(now) {
    const delta = Math.min(.1, Math.max(0, (now - (previousFrame ?? now)) / 1000));
    previousFrame = now;
    if (!game) {
      PulseView.attract(reduced.matches ? 0 : now / 1000);
    } else if (active()) {
      accumulator += delta;
      const input = {
        dx: Number(!!(keys.KeyD || keys.ArrowRight)) - Number(!!(keys.KeyA || keys.ArrowLeft)),
        dy: Number(!!(keys.KeyS || keys.ArrowDown)) - Number(!!(keys.KeyW || keys.ArrowUp)),
        slow: keys.ShiftLeft || keys.ShiftRight,
        fire: auto || pendingFire || keys.Space || pointer !== null,
        target
      };
      while (accumulator >= 1 / 60) {
        game.step(input);
        pendingFire = false;
        accumulator -= 1 / 60;
      }
      PulseView.render(game, input.slow);
      if (lastMode !== game.mode) {
        lastMode = game.mode;
        music();
        el('announcement').textContent = game.mode === 'warning' ? 'Alerta, ' + game.level.boss : game.level.name;
        if (game.over) {
          overAt = performance.now();
          showResult();
          Arcade.saveBest(5, game.score);
          best = Arcade.best(5);
        }
      }
      updateHud();
    }
    requestAnimationFrame(tick);
  }
  updateHud();
  requestAnimationFrame(tick);
})();
