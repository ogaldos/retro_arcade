// Fixed 60 Hz simulation. Positions are in native pixels, speeds in pixels/second.
window.PulseGame = (() => {
  'use strict';
  const dt = 1 / 60;
  const tau = 2 * Math.PI;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const aim = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);
  const levels = [
    { name: 'Atolón Zafiro', boss: 'Manta real', waves: 'VCLRGVDLTCRG' },
    { name: 'Cañón Rojo', boss: 'Escorpio', waves: 'LDCRVBGTDRCLE' },
    { name: 'Ciudad Neón', boss: 'Espectro', waves: 'TCRLVEDGBCTDGE' },
    { name: 'Caldera', boss: 'Leviatán', waves: 'DGCETBRVDGLCTEB' },
    { name: 'Órbita final', boss: 'Némesis', waves: 'EVCDBTRLGEDCBTEG' }
  ];
  const types = {
    scout:  { hp: 2,  r: 9,  points: 100 },
    dart:   { hp: 3,  r: 9,  points: 150 },
    gunner: { hp: 9,  r: 13, points: 300 },
    bomber: { hp: 22, r: 17, points: 600 },
    elite:  { hp: 15, r: 15, points: 450 },
    cargo:  { hp: 4,  r: 13, points: 200 }
  };
  const items = {
    P: ['POTENCIA', '#ff9752'], S: ['SATÉLITE', '#c5a1ff'], B: ['BOMBA', '#ff759b'],
    D: ['ESCUDO', '#52edff'], M: ['MEDALLA', '#ffd438'], L: ['VIDA', '#78ff83']
  };

  function wingPosition(player, side) {
    const width = player.focus ? 15 : 30;
    return { x: clamp(player.x + side * width, 7, 313), y: player.y + (player.focus ? 16 : 6) };
  }

  class Game {
    constructor(stage = 0, weapon = 0, sound = () => {}) {
      this.sound = sound;
      this.time = this.score = this.streak = this.kills = this.shake = this.nova = 0;
      this.nextLife = 50000;
      this.player = {
        x: 160, y: 362, bank: 0, weapon, lives: 3, bombs: 3, wings: 1, focus: false,
        power: 1, shield: true, invuln: 0, cooldown: 0, support: 0
      };
      this.enter(stage);
    }

    enter(stage) {
      this.stage = stage;
      this.level = levels[stage];
      this.wave = this.distance = 0;
      this.nextWave = .85;
      this.boss = null;
      this.enemies = [];
      this.shots = [];
      this.threats = [];
      this.drops = [];
      this.fx = [];
      this.beams = [];
      this.streak = this.chain = this.nova = 0;
      Object.assign(this.player, { x: 160, y: 362, invuln: 1.7, bombs: Math.max(2, this.player.bombs) });
      this.setMode('level');
      this.sound('launch');
    }

    setMode(mode) {
      this.mode = mode;
      this.elapsed = 0;
    }

    get over() { return this.mode === 'won' || this.mode === 'lost'; }
    get multiplier() { return Math.min(5, 1 + Math.floor(this.streak / 4)); }

    addPoints(points) {
      this.score += points;
      if (this.score >= this.nextLife) {
        this.nextLife += 50000;
        this.player.lives = Math.min(6, this.player.lives + 1);
        this.label(this.player, '1 UP', '#86ff9d');
        this.sound('pickup');
      }
    }

    label(at, text, color) {
      this.fx.push({ x: clamp(at.x, 40, 280), y: Math.max(36, at.y - 14), vx: 0, vy: -26, life: .85, text, color });
    }

    burst(at, count, color = '#ff873b') {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * tau, speed = 16 + Math.random() * 72;
        this.fx.push({ x: at.x, y: at.y, vx: speed * Math.cos(a), vy: speed * Math.sin(a),
          color: [color, '#fffac2', color, '#ffd456'][i % 4], life: .12 + Math.random() * .32 });
      }
      if (count > 5) this.fx.push({ x: at.x, y: at.y, vx: 0, vy: 5, ring: true, life: .32, color });
    }

    drop(at, kind) {
      this.drops.push({ x: clamp(at.x, 18, 302), y: Math.max(10, at.y), kind, age: 0 });
    }

    collect(drop) {
      const p = this.player;
      const [text, color] = items[drop.kind];
      let bonus = 0;
      switch (drop.kind) {
        case 'P': if (p.power < 4) p.power++; else bonus = 1000; break;
        case 'S': if (p.wings < 2) p.wings++; else bonus = 1000; break;
        case 'B': if (p.bombs < 5) p.bombs++; else bonus = 1000; break;
        case 'D': if (p.shield) bonus = 1000; else p.shield = true; break;
        case 'M': bonus = 300 * this.multiplier; break;
        case 'L': if (p.lives < 6) p.lives++; else bonus = 2000; break;
      }
      this.addPoints(bonus);
      this.label(drop, bonus ? '+' + bonus : text, color);
      this.burst(drop, 6, color);
      this.sound('pickup');
    }

    spawnWave(code) {
      const side = this.wave % 2 ? 1 : -1;
      const spawn = (kind, x, y, dir = side, pattern = 'plunge', drop = null) => {
        const { hp, r } = types[kind];
        this.enemies.push({ kind, x, y, x0: x, age: 0, dir, pattern, drop, flash: 0, r,
          hp: hp + Math.floor(hp * this.stage * .09), cooldown: .5 + Math.random() * .85 });
      };
      switch (code) {
        case 'V':
          for (let i = -2; i <= 2; i++) spawn('scout', 160 + i * 41, -16 - Math.abs(i) * 28, side, 'plunge', i === 0 ? 'P' : null);
          break;
        case 'C':
          spawn('cargo', 160, -16, side, 'freight', this.wave < 8 ? 'S' : 'D');
          for (const k of [-1, 1]) spawn('scout', 160 + k * 65, -44, k);
          break;
        case 'L': case 'R':
          for (let i = 0; i < 6; i++) spawn('scout', code === 'L' ? -12 : 332, -16 - i * 33, code === 'L' ? 1 : -1, 'swoop', i === 5 ? 'M' : null);
          break;
        case 'D':
          for (let i = 0; i < 5; i++) spawn('dart', 160 + side * (i - 2) * 58, -16 - i * 35, side, 'dive');
          break;
        case 'G':
          for (const k of [-1, 1]) spawn('gunner', 160 + k * 84, -20, k, 'hover', k === side ? 'B' : null);
          break;
        case 'E':
          spawn('elite', 160, -28, side, 'ace', 'P');
          for (const k of [-1, 1]) spawn('dart', 160 + k * 90, -76, k, 'dive');
          break;
        case 'B':
          spawn('bomber', 160 - side * 60, -26, side, 'hover', 'D');
          break;
        case 'T':
          for (let i = 0; i < 4; i++) {
            spawn('scout', 42, -20 - i * 52, 1, 'cross');
            spawn('scout', 278, -20 - i * 52, -1, 'cross');
          }
      }
    }

    fan(origin, angle, count, spacing, speed, big = false) {
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * spacing;
        this.threats.push({ x: origin.x, y: origin.y, vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed, r: big ? 4 : 2.7 });
      }
    }

    moveEnemy(e) {
      e.age += dt;
      const t = e.age;
      const speed = 1 + this.stage * .07;
      switch (e.pattern) {
        case 'freight':
          e.x = e.x0 + 55 * Math.sin(t * 1.65) * e.dir;
          e.y += 52 * dt;
          break;
        case 'swoop':
          e.y += 96 * speed * dt;
          e.x = e.x0 + e.dir * 260 * Math.sin(Math.max(0, e.y + 18) / 125);
          break;
        case 'dive':
          if (e.y > 55 && e.vx === undefined) e.vx = clamp((this.player.x - e.x) * .55, -66, 66);
          e.x += (e.vx || 0) * dt;
          e.y += 134 * speed * dt;
          break;
        case 'hover': case 'ace':
          e.x = e.x0 + Math.sin(t * 1.37) * e.dir * (e.pattern === 'ace' ? 120 : 37);
          e.y += (e.y < 98 ? 75 : t < 5.3 ? 9 : 110) * dt;
          break;
        case 'cross':
          e.y += 105 * speed * dt;
          e.x = e.x0 + e.dir * 236 * (1 - Math.cos(Math.max(0, e.y) / 86)) / 2;
          break;
        default:
          e.x = e.x0 + e.dir * Math.sin(t * 2.4) * 27;
          e.y += 74 * speed * dt;
      }
      if (e.y < 16 || e.y > this.player.y - 45 || e.kind === 'cargo') return;
      e.cooldown -= dt;
      if (e.cooldown > 0) return;
      const gun = { x: e.x, y: e.y + e.r };
      const target = aim(gun, this.player);
      if (e.kind === 'bomber') this.fan(gun, Math.PI / 2, 9, .29, 75, true);
      else if (e.kind === 'gunner') this.fan(gun, target, 3, .32, 90);
      else if (e.kind === 'elite') this.fan(gun, target, 5, .25, 115);
      else this.fan(gun, e.kind === 'dart' ? Math.PI / 2 : target, 1, 0, 76 + 8 * this.stage);
      e.cooldown = (e.kind === 'scout' ? 3.25 : e.kind === 'elite' ? 1.12 : 2) / speed;
    }

    spawnBoss() {
      const hp = [305, 390, 485, 565, 670][this.stage];
      this.boss = { x: 160, y: -50, hp, max: hp, kind: 'boss' + this.stage, r: 36,
        flash: 0, beat: 0, cooldown: 2.4, angry: false };
      this.setMode('boss');
    }

    moveBoss() {
      const b = this.boss, t = this.elapsed;
      const travel = Math.max(0, t - 1.8);
      b.x = 160 + 80 * Math.sin(travel * (.83 + this.stage * .08));
      b.y = Math.min(76, -50 + t * 70) + Math.sin(travel * 2.04) * 14;
      if (b.hp <= b.max / 2 && !b.angry) {
        b.angry = true;
        this.burst(b, 28);
        this.sound('warning');
        this.label(b, 'FASE 2', '#ff8d8d');
      }
      b.cooldown -= dt;
      if (b.cooldown > 0) return;
      const beat = b.beat++, rage = Number(b.angry);
      const [offset, tip] = [[34,28], [18,34], [20,24], [21,3], [59,36]][this.stage];
      const left = { x: b.x - offset, y: b.y + tip }, right = { x: b.x + offset, y: b.y + tip };
      const center = { x: b.x, y: b.y + 26 };
      const track = gun => this.fan(gun, aim(gun, this.player), 3 + rage * 2, .26, 107, true);
      const ring = n => this.fan(center, beat * .27, n, tau / n, 77 + rage * 14);
      const beam = x => this.beams.push({ x, age: 0 });
      switch (this.stage) {
        case 0:
          if (beat % 3 === 2) track(center);
          else this.fan(beat % 2 ? left : right, Math.PI / 2, 7 + rage * 2, .265, 85 + rage * 15);
          break;
        case 1:
          if (beat % 4 === 3) { beam(this.player.x); if (rage) beam(320 - this.player.x); }
          else { track(beat % 2 ? left : right); this.fan(center, Math.PI / 2, 3, .52, 83); }
          break;
        case 2:
          ring(12 + rage * 4);
          if (beat % 3 === 2) track(center);
          break;
        case 3:
          if (beat % 4 === 0) { beam(left.x); beam(right.x); }
          else {
            for (const gun of [left, right]) this.fan(gun, Math.PI / 2 + .46 * Math.sin(beat), 5 + rage * 2, .31, 99);
          }
          break;
        case 4:
          if (beat % 5 === 0) {
            for (let i = 0; i < 3 + rage; i++) beam(28 + (i * 74 + beat * 13) % 264);
          } else if (beat % 2) { track(left); track(right); }
          else ring(16 + rage * 4);
      }
      b.cooldown = [1.18, 1.15, .95, .96, .91][this.stage] * (rage ? .78 : 1);
    }

    target(point) {
      let closest = this.boss, best = Infinity;
      for (const e of this.enemies) {
        if (e.hp <= 0 || e.y > point.y + 8 || e.y < -8) continue;
        const d = dist(point, e);
        if (d < best) { closest = e; best = d; }
      }
      return closest;
    }

    shoot() {
      const p = this.player;
      const shot = (at, kind, angle, speed, damage) => {
        this.shots.push({ x: at.x, y: at.y - 10, angle, kind, speed, damage, pierced: [] });
      };
      const up = -Math.PI / 2;
      if (p.cooldown <= 0) {
        p.cooldown = [.15, .1, .4][p.weapon];
        switch (p.weapon) {
          case 0:
            for (let i = -p.power; i <= p.power; i++) {
              shot(p, 'spread', up + i * .145, 353, i === 0 ? 1.65 : 1);
            }
            break;
          case 1:
            for (const d of [-1, 1]) shot({ x: p.x + 5 * d, y: p.y }, 'laser', up, 480, 1.18 + p.power * .55);
            break;
          case 2:
            for (let i = 0; i <= p.power; i++) shot(p, 'missile', up + (i - p.power / 2) * .38, 264, 2.4);
        }
        this.sound(['spread','laser','missile'][p.weapon]);
      }
      if (p.support <= 0 && p.wings) {
        p.support = .225;
        for (let i = 0; i < p.wings; i++) {
          const wing = wingPosition(p, i ? 1 : -1);
          const target = this.target(wing);
          shot(wing, 'wing', p.focus || !target ? up : aim(wing, target), 326, 1.25);
        }
      }
    }

    hit(e, damage) {
      if (e.hp <= 0) return;
      e.hp -= damage;
      e.flash = .055;
      if (e.hp > 0) {
        this.sound('hit');
        return;
      }
      this.burst(e, e.r + 4);
      if (e === this.boss) {
        this.sound('boom');
        this.boss = null;
        this.beams = [];
        this.threats = [];
        this.shots = [];
        this.shake = .55;
        this.addPoints(5000 * (this.stage + 1));
        this.setMode('clear');
        return;
      }
      this.sound(e.r >= 15 ? 'boom' : 'kill');
      this.kills++;
      this.streak++;
      this.chain = 2.1;
      const points = types[e.kind].points * this.multiplier;
      this.addPoints(points);
      this.label(e, '+' + points, '#fff3ae');
      const gift = e.drop || (this.kills % 39 === 0 ? 'L' : this.kills % 13 === 0 ? 'P' : this.kills % 4 === 0 ? 'M' : null);
      if (gift) this.drop(e, gift);
    }

    moveShot(s) {
      if (s.kind === 'missile') {
        const target = this.target(s);
        if (target && s.y > target.y) {
          const delta = aim(s, target) - s.angle;
          s.angle += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -.06, .06);
        }
      }
      s.x += Math.cos(s.angle) * s.speed * dt;
      s.y += Math.sin(s.angle) * s.speed * dt;
      if (s.y < -20 || s.y > 440 || s.x < -8 || s.x > 328) return false;
      const b = this.boss;
      if (b && b.y >= 25 && Math.abs(s.x - b.x) < 62 && Math.abs(s.y - b.y) < (Math.abs(s.x - b.x) < 32 ? 32 : 19)) {
        this.hit(b, s.damage);
        return false;
      }
      for (const e of this.enemies) {
        if (e.hp <= 0 || e.y < 0 || dist(e, s) > e.r + 3 || s.pierced.includes(e)) continue;
        this.hit(e, s.damage);
        if (s.kind !== 'laser') return false;
        s.pierced.push(e);
      }
      return true;
    }

    bomb() {
      const p = this.player;
      if (!p.bombs || this.nova > 0 || !['level','boss'].includes(this.mode)) return;
      p.bombs--;
      this.nova = .84;
      this.shake = .24;
      p.invuln = Math.max(p.invuln, 1.7);
      this.sound('bomb');
      this.threats = [];
      this.beams = [];
      for (const e of this.enemies) if (e.y > -8) this.hit(e, 40);
      if (this.boss && this.boss.y >= 25) this.hit(this.boss, 30);
    }

    hurt() {
      const p = this.player;
      if (p.invuln > 0) return;
      this.streak = 0;
      this.shake = .33;
      this.sound('hurt');
      this.burst(p, 22, '#52deff');
      this.threats = [];
      this.beams = [];
      p.invuln = 2.3;
      if (p.shield) {
        p.shield = false;
        this.label(p, 'SIN ESCUDO', '#9bf3ff');
      } else {
        p.power = Math.max(1, p.power - 1);
        p.wings = Math.max(0, p.wings - 1);
        p.lives--;
        if (!p.lives) {
          this.setMode('lost');
          this.sound('gameover');
        } else {
          p.bombs = Math.max(p.bombs, 2);
          this.label(p, '-1 VIDA', '#ff91a9');
        }
      }
    }

    step(input) {
      if (this.over) return;
      this.elapsed += dt;
      this.time += dt;
      this.distance += dt * (this.boss ? 18 : 46 + this.stage * 4);
      this.shake = Math.max(0, this.shake - dt);
      this.nova = Math.max(0, this.nova - dt);
      this.fx = this.fx.filter(f => {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.life -= dt;
        return f.life > 0;
      });
      const p = this.player;
      if (this.mode === 'clear') {
        if (this.elapsed < .84 && Math.floor(this.elapsed * 60) % 5 === 0) this.burst({ x: 65 + Math.random() * 190, y: 40 + Math.random() * 94 }, 15);
        if (this.elapsed >= .85 && this.elapsed < .85 + dt) this.sound(this.stage === 4 ? 'victory' : 'clear');
        if (this.elapsed > 1.75) p.y -= 300 * dt;
        if (this.elapsed > 3.45) {
          if (this.stage === levels.length - 1) this.setMode('won');
          else this.enter(this.stage + 1);
        }
        return;
      }

      p.invuln = Math.max(0, p.invuln - dt);
      p.cooldown -= dt;
      p.support -= dt;
      this.chain -= dt;
      if (this.chain <= 0) this.streak = 0;
      const speed = input.slow ? 89 : 187;
      const len = Math.max(1, Math.hypot(input.dx, input.dy));
      const vx = input.target ? clamp((input.target.x - p.x) * 14, -365, 365) : input.dx * speed / len;
      const vy = input.target ? clamp((input.target.y - p.y) * 14, -365, 365) : input.dy * speed / len;
      p.bank += (clamp(vx / 155, -1, 1) - p.bank) * .24;
      p.x = clamp(p.x + vx * dt, 14, 306);
      p.y = clamp(p.y + vy * dt, 34, 409);

      if (this.mode === 'level' && this.elapsed >= this.nextWave) {
        if (this.wave === this.level.waves.length) {
          this.setMode('warning');
          this.enemies = [];
          this.threats = [];
          this.sound('warning');
        } else {
          this.spawnWave(this.level.waves[this.wave++]);
          this.nextWave += this.wave === this.level.waves.length ? 6.4 : 3.22 - .17 * this.stage;
        }
      }
      if (this.mode === 'warning' && this.elapsed > 2.45) this.spawnBoss();
      if (this.boss) {
        this.boss.flash -= dt;
        this.moveBoss();
      }
      for (const e of this.enemies) {
        e.flash -= dt;
        if (e.hp > 0) this.moveEnemy(e);
      }
      if (input.fire) this.shoot();
      this.shots = this.shots.filter(s => this.moveShot(s));
      if (this.mode === 'clear') { this.shots = []; return; }
      this.enemies = this.enemies.filter(e => e.hp > 0 && e.y < 465);
      this.beams = this.beams.filter(beam => (beam.age += dt) < 1.45);
      this.threats = this.threats.filter(b => {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        return b.y > -12 && b.y < 446 && b.x > -12 && b.x < 332 && !this.nova;
      });
      this.drops = this.drops.filter(d => {
        d.age += dt;
        const near = dist(d, p);
        if (near < 17) { this.collect(d); return false; }
        if (near < 54) {
          d.x += (p.x - d.x) * .12;
          d.y += (p.y - d.y) * .12;
        } else {
          d.y += 51 * dt;
          d.x = clamp(d.x + Math.cos(d.age * 4) * 22 * dt, 13, 307);
        }
        return d.y < 445;
      });

      const boss = this.boss;
      if (this.threats.some(b => dist(b, p) < b.r + 3.3) ||
          this.beams.some(b => b.age >= 1 && Math.abs(p.x - b.x) < 10) ||
          this.enemies.some(e => dist(e, p) < e.r + 3) ||
          (boss && Math.abs(p.x - boss.x) < 60 && Math.abs(p.y - boss.y) < 27)) this.hurt();
    }
  }

  return { Game, levels, items, wingPosition };
})();
