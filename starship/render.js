window.PulseView = (() => {
  'use strict';
  const { wingPosition, items } = PulseGame;
  const { draw: sprite } = PulseSprites;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const c = document.getElementById('flight').getContext('2d', { alpha: false });
  c.imageSmoothingEnabled = false;
  const ink = '#080823';
  const gold = '#ffdb4d';

  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function text(value, x, y, size, color) {
    c.font = size + 'px "Press Start 2P",monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 2.5;
    c.strokeStyle = ink;
    c.strokeText(value, Math.round(x), Math.round(y));
    c.fillStyle = color;
    c.fillText(value, Math.round(x), Math.round(y));
  }
  function circle(x, y, radius, color, width = 1) {
    c.beginPath();
    c.arc(x, y, radius, 0, Math.PI * 2);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }

  function bolt(s) {
    const {x, y, kind} = s;
    if (kind === 'laser') {
      rect(x - 3, y - 10, 7, 24, '#00e9ff55');
      rect(x - 1, y - 10, 3, 21, '#02efff');
      rect(x, y - 10, 1, 21, 'white');
    } else if (kind === 'missile') {
      c.save();
      c.translate(Math.round(x), Math.round(y));
      c.rotate(s.angle + Math.PI / 2);
      for (let i = 4; i > 0; i--) {
        rect(-1, i * 4, 3, 3, '#77ff8f88');
      }
      rect(-2, -4, 5, 10, ink);
      rect(-1, -4, 3, 9, '#6dff5e');
      rect(-1, -2, 3, 4, 'white');
      rect(0, -5, 1, 2, '#caff6c');
      c.restore();
    } else {
      const color = kind === 'wing' ? '#b77cff' : '#ffae21';
      rect(x - 2, y - 2, 5, 6, color);
      rect(x - 1, y - 4, 3, 8, color);
      rect(x - 1, y - 3, 3, 5, '#fffedd');
    }
  }

  function hostile(b) {
    const r = Math.round(b.r);
    const x = b.x, y = b.y;
    rect(x - r - 1, y - r + 1, 2*r + 3, 2*r - 1, '#4d003d');
    rect(x - r + 1, y - r - 1, 2*r - 1, 2*r + 3, '#4d003d');
    rect(x - r, y - r + 1, 2*r + 1, 2*r - 1, '#ff245a');
    rect(x - r + 1, y - r, 2*r - 1, 2*r + 1, '#ff245a');
    rect(x - r + 2, y - r + 2, 2*r - 3, 2*r - 3, '#fffad4');
  }

  function capsule(d, t) {
    const color = items[d.kind][1];
    const x = d.x, y = d.y;
    rect(x - 10, y - 8, 21, 17, ink);
    rect(x - 8, y - 10, 17, 21, ink);
    rect(x - 9, y - 7, 19, 15, color);
    rect(x - 7, y - 9, 15, 19, color);
    rect(x - 7, y - 7, 15, 15, ink);
    rect(x - 6, y - 9, 5, 1, 'white');
    text(d.kind, x + .5, y + 1, 9, color);
    if (Math.sin(t * 9) > .3) {
      rect(x + 7, y - 12, 1, 6, 'white');
      rect(x + 5, y - 10, 5, 1, 'white');
    }
  }

  function squadron(p, t, precise) {
    if (p.shield) {
      circle(p.x, p.y, 19 + Math.sin(t * 5), '#42eaffad', 1.5);
      circle(p.x, p.y, 21 + Math.sin(t * 5), '#78fcff59');
    }
    for (let i = 0; i < p.wings; i++) {
      const wing = wingPosition(p, i ? 1 : -1);
      sprite(c, 'wing', wing.x, wing.y, t, p.bank);
    }
    c.globalAlpha = p.invuln > 0 && !reduced.matches && Math.floor(t * 10) % 2 ? .54 : 1;
    sprite(c, 'player', p.x, p.y, t, p.bank);
    c.globalAlpha = 1;
    if (precise) circle(p.x, p.y, 5, '#3afaff', 2);
    rect(p.x - 2, p.y - 2, 5, 5, '#2d1542');
    rect(p.x - 1, p.y - 1, 3, 3, 'white');
  }

  function beam(b) {
    if (b.age < 1) {
      rect(b.x - 8, 0, 17, 432, '#ff417440');
      for (let y = -8; y < 432; y += 14) rect(b.x, y + Math.floor(b.age * 85) % 14, 1, 8, '#ff9fa4');
      text('!', b.x, 294, 10, '#ffc14e');
    } else {
      rect(b.x - 10, 0, 21, 432, '#ff0b5b66');
      rect(b.x - 7, 0, 15, 432, '#ff2474');
      rect(b.x - 3, 0, 7, 432, '#fff7b2');
    }
  }

  function messages(g) {
    const b = g.boss;
    if (g.mode === 'level') {
      rect(8, 18, 304, 2, '#0f0a2da8');
      rect(8, 18, Math.round(304 * g.wave / g.level.waves.length), 2, '#ffdc5e');
    }
    if (b) {
      rect(5, 17, 310, 12, '#08051aca');
      text(g.level.boss.toUpperCase(), 51, 24, 7, b.angry ? '#ff9770' : '#ffffff');
      rect(99, 21, 212, 5, '#61365e');
      const w = Math.ceil(212 * b.hp / b.max);
      rect(99, 21, w, 5, b.angry ? '#ff5b24' : '#ff347a');
      rect(99, 21, w, 1, '#ffdaca');
    }
    let top, bottom, color = gold;
    if (g.mode === 'level' && g.elapsed < 2) {
      top = 'SECTOR 0' + (g.stage + 1);
      bottom = g.level.name;
    } else if (g.mode === 'warning') {
      top = '¡ALERTA!';
      bottom = g.level.boss;
      color = '#ff6489';
    } else if (g.mode === 'clear' && g.elapsed > .65) {
      top = 'SECTOR SUPERADO';
      bottom = '+' + (5000 * (g.stage + 1)) + ' PTS';
    }
    if (!top) return;
    rect(43, 171, 234, 49, '#08051ee5');
    rect(43, 170, 234, 1, color);
    rect(43, 220, 234, 1, color);
    text(top, 160, 187, 11, color);
    text(bottom.toUpperCase(), 160, 206, 8, 'white');
  }

  function render(g, precise) {
    c.save();
    if (g.shake > 0 && !reduced.matches) {
      const offset = Math.round(Math.sin(g.time * 155) * g.shake * 7);
      c.translate(offset, -offset);
    }
    PulseScenery.draw(c, g.stage, g.distance, g.time);
    for (const e of g.enemies) sprite(c, e.kind, e.x, e.y, g.time, e.vx / 72 || 0, e.flash > 0);
    for (const b of g.beams) beam(b);
    const boss = g.boss;
    if (boss) sprite(c, boss.kind, boss.x, boss.y, g.time, 0, boss.flash > 0);
    for (const s of g.shots) bolt(s);
    for (const f of g.fx) {
      if (f.text) text(f.text, f.x, f.y, 7, f.color);
      else if (f.ring) circle(f.x, f.y, 2 + (.32 - f.life) * 68, f.color, f.life * 11);
      else rect(f.x, f.y, Math.ceil(11 * f.life), Math.ceil(11 * f.life), f.color);
    }
    for (const d of g.drops) capsule(d, g.time);
    if (g.nova) {
      const radius = (.84 - g.nova) * 630;
      for (const factor of [1, .84, .66]) circle(g.player.x, g.player.y, radius * factor, '#7cfaffaa', 7);
      circle(g.player.x, g.player.y, radius, '#fff', 3);
    }
    if (g.player.lives) squadron(g.player, g.time, precise);
    for (const b of g.threats) hostile(b);
    c.restore();
    messages(g);
  }

  function attract(t) {
    PulseScenery.draw(c, 0, t * 38, t);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const y = (t * 74 + 500 - i * 36) % 500 - 24;
        const x = 160 + side * (114 + Math.cos(y * .025) * 21 - i * 6);
        sprite(c, i ? 'scout' : 'dart', x, y, t);
      }
    }
    const p = { x: 160 + 33 * Math.sin(t * 1.6), y: 370 + 6 * Math.sin(t * 3), wings: 2, bank: .5 * Math.cos(t * 1.6) };
    squadron(p, t, false);
  }

  function icons() {
    const draw = (canvas, kind) => {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      sprite(ctx, kind, canvas.width / 2, canvas.height / 2, 0);
    };
    document.querySelectorAll('#levels canvas').forEach((el, i) => draw(el, 'boss' + i));
    document.querySelectorAll('[data-weapon] canvas').forEach((canvas, i) => {
      const ctx = canvas.getContext('2d');
      for (const k of i === 0 ? [-1,0,1] : [-1,1]) {
        ctx.fillStyle = [gold, '#55e9ff', '#81fa93'][i];
        const x = 14 + k * 5;
        if (!i) {
          for (let j = 0; j < 3; j++) ctx.fillRect(x - 1 + k * j * 2, 16 - j * 6 + Math.abs(k), 3, 4);
        } else if (i === 1) {
          ctx.fillRect(x - 2, 2, 4, 21);
          ctx.fillStyle = '#fff';
          ctx.fillRect(x - 1, 2, 2, 16);
        } else {
          const y = 5 + k * 3;
          ctx.fillRect(x - 1, y, 3, 13);
          ctx.fillRect(x - 3, y + 8, 7, 4);
          ctx.fillStyle = '#fff';
          ctx.fillRect(x - 2, y + 3, 5, 6);
          ctx.fillStyle = '#ff9528';
          ctx.fillRect(x - 1, y + 14, 3, 2);
        }
      }
    });
  }

  return { render, attract, icons };
})();
