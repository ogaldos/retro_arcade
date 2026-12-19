const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../starship/flight.js'), 'utf8');
const idle = { dx: 0, dy: 0, fire: false };

// Run the same 60 Hz simulation as the browser with repeatable enemy cooldowns.
function flight(weapon = 0, seed = 9747) {
  const math = Object.create(Math);
  math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const window = {};
  vm.runInNewContext(source, { window, Math: math });
  return new window.PulseGame.Game(0, weapon);
}

for (const [weapon, name] of ['abanico', 'láser', 'misiles'].entries()) {
  test('Campaña completa con ' + name, () => {
    const g = flight(weapon, weapon === 1 ? 9748 : 9747);
    const bosses = new Set();
    const phaseTwo = new Set();
    // Alternate sweeping the waves and tracking the boss using only player inputs.
    while (!g.over && g.time < 420) {
      const b = g.boss;
      if (b) {
        bosses.add(b.kind);
        if (b.angry) phaseTwo.add(b.kind);
        if (b.y >= 25 && g.player.invuln <= 0) g.bomb();
      }
      const target = b ? { x: b.x, y: 144 } : { x: 160 + 123 * Math.sin(1.7 * g.time), y: 355 };
      g.step({ ...idle, fire: true, target });
    }
    assert.equal(g.mode, 'won');
    assert.equal(bosses.size, 5);
    assert.deepEqual(phaseTwo, bosses);
    assert.ok(g.score >= 75000);
  });

  test('El disparo automático sin pilotar no gana con ' + name, () => {
    const g = flight(weapon);
    while (!g.over && g.time < 420) g.step({ ...idle, fire: true });
    assert.equal(g.mode, 'lost');
    assert.equal(g.player.lives, 0);
  });
}

test('Los refuerzos tienen límites y el escudo absorbe un impacto', () => {
  const g = flight();
  const p = g.player;
  for (const kind of 'PPPPSSBBBL') g.collect({ x: p.x, y: p.y, kind });
  assert.deepEqual([p.power, p.wings, p.bombs, p.lives], [4, 2, 5, 4]);
  assert.equal(g.score, 3000);
  p.invuln = 0;
  g.hurt();
  g.hurt();
  assert.equal(p.shield, false);
  assert.equal(p.lives, 4);
  p.invuln = 0;
  g.hurt();
  assert.deepEqual([p.power, p.wings, p.lives], [3, 1, 3]);
});

test('Nova limpia el fuego enemigo y no consume dos bombas seguidas', () => {
  const g = flight();
  g.fan(g.player, 0, 5, 1, 100);
  g.beams.push({ x: g.player.x, age: 1 });
  g.bomb();
  g.bomb();
  assert.equal(g.threats.length + g.beams.length, 0);
  assert.equal(g.player.bombs, 2);
  assert.ok(g.nova > 0);
});
