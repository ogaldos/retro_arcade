// Reuse the game's sprites and scenery. Only the requested preview needs a frame.
const previews = (() => {
  const A = window.ASTRO_ASSETS;
  const N = window.NEBULA_ASSETS;

  function drawScaled(ctx, img, cx, cy, scale) {
    const w = Math.round(img.width * scale);
    const h = Math.round(img.height * scale);
    ctx.drawImage(img, Math.round(cx - w / 2), Math.round(cy - h / 2), w, h);
  }

  function renderPreviewV1(ctx, t) {
    const W = 320, H = 200;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#09152b');
    g.addColorStop(1, '#1c2026');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 22; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#f472b6' : '#cbd5e1';
      ctx.fillRect((i * 47) % W, ((i * 31 + t * (16 + (i % 4) * 8)) % H), 2, 2);
    }
    drawScaled(ctx, A.PLANETS[7].canvas, 62, 68, 0.54);
    ctx.save();
    ctx.globalAlpha = 0.72;
    drawScaled(ctx, A.STATIONS[0].canvas, 250, 56 + Math.sin(t * 1.4) * 4, 0.54);
    ctx.restore();
    const f = Math.floor(t * 4) % 2;
    const sway = Math.sin(t * 1.8) * 18;
    drawScaled(ctx, f ? A.SPRITES.redJelly0 : A.SPRITES.redJelly1, 115 + sway, 68, 0.7);
    drawScaled(ctx, f ? A.SPRITES.goldJelly0 : A.SPRITES.goldJelly1, 165 + sway, 62, 0.7);
    drawScaled(ctx, A.SPRITES.ufo, 215 + sway, 72, 0.7);
    const sx = 160 + Math.sin(t * 1.5) * 60;
    const ly = 148 - ((t * 190) % 95);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(sx - 10, ly, 3, 12);
    ctx.fillRect(sx + 7, ly, 3, 12);
    drawScaled(ctx, A.SHIPS.interceptor.sprite, sx, 162, 0.76);
  }

  function renderPreviewV2(ctx, t) {
    const W = 320, H = 200;
    ctx.fillStyle = '#050814';
    ctx.fillRect(0, 0, W, H);
    const cx0 = 85, cw = 150;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#091833');
    g.addColorStop(1, '#18181b');
    ctx.fillStyle = g;
    ctx.fillRect(cx0, 0, cw, H);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx0, 1, cw, H - 2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx0 + 1, 1, cw - 2, H - 2);
    ctx.clip();
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i % 4 === 0 ? '#f472b6' : '#e2e8f0';
      ctx.fillRect(cx0 + 8 + (i * 23) % (cw - 16), (i * 29 + t * 24) % H, 2, 2);
    }
    drawScaled(ctx, A.PLANETS[0].canvas, cx0 + 36, 62, 0.5);
    drawScaled(ctx, A.STATIONS[1].canvas, cx0 + 118, 96, 0.42);
    drawScaled(ctx, A.SPRITES.bossDreadnought, cx0 + cw / 2 + Math.sin(t * 1.4) * 20, 48, 0.45);
    const sx = cx0 + cw / 2 + Math.cos(t * 1.7) * 38;
    drawScaled(ctx, A.SHIPS.vanguard.sprite, sx, 166, 0.72);
    ctx.restore();
  }

  function renderPreviewV3(ctx, t) {
    const W = 320, H = 200;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#090924');
    g.addColorStop(0.55, '#13133b');
    g.addColorStop(1, '#0c1c2e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalAlpha = 0.75;
    drawScaled(ctx, A.NEBULAE[0], 110, 95, 0.6);
    ctx.restore();
    drawScaled(ctx, A.SUNS[0].canvas, 272, 46, 0.45 + Math.sin(t * 2) * 0.015);
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#67e8f9' : (i % 3 === 1 ? '#fde047' : '#ffffff');
      ctx.fillRect((i * 41) % W, ((i * 23 + t * (18 + (i % 4) * 7)) % H), 2, 2);
    }
    drawScaled(ctx, A.PLANETS[1].canvas, 56, 62, 0.48);
    drawScaled(ctx, A.STATIONS[2].canvas, 178, 52 + Math.sin(t * 1.2) * 3, 0.42);
    ctx.save();
    ctx.globalAlpha = 0.88;
    drawScaled(ctx, A.COSMIC_ROBOTS[0].canvas, 266, 134 + Math.sin(t * 1.8) * 5, 0.55);
    ctx.restore();
    const f = Math.floor(t * 4.5) % 2;
    const sway = Math.sin(t * 2) * 18;
    drawScaled(ctx, f ? A.SPRITES.plasmaJelly0 : A.SPRITES.plasmaJelly1, 108 + sway, 98, 0.65);
    drawScaled(ctx, f ? A.SPRITES.mechBot0 : A.SPRITES.mechBot1, 166 + sway, 94, 0.65);
    const sx = 132 + Math.sin(t * 1.6) * 48;
    const ly = 148 - ((t * 210) % 90);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(sx - 9, ly, 3, 12);
    ctx.fillRect(sx + 6, ly, 3, 12);
    drawScaled(ctx, A.SHIPS.valkyrie.sprite, sx, 166, 0.7);
  }

  function renderPreviewV4(ctx, t) {
    const W = 320, H = 200;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#070414');
    g.addColorStop(0.55, '#0b1e34');
    g.addColorStop(1, '#120a21');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalAlpha = 0.72;
    drawScaled(ctx, N.NEBULAE[1], 110, 105, 0.58);
    ctx.restore();
    // Pixel Black Hole + Aurora Ice Planet + Jade Guardian Robot!
    drawScaled(ctx, N.CELESTIALS[2].canvas, 248, 56, 0.58 + Math.sin(t * 1.8) * 0.015);
    drawScaled(ctx, N.PLANETS[0].canvas, 54, 62, 0.45);
    ctx.save();
    ctx.globalAlpha = 0.85;
    drawScaled(ctx, N.ROBOTS[1].canvas, 266, 146 + Math.sin(t * 1.7) * 4, 0.62);
    ctx.restore();

    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#2dd4bf' : (i % 3 === 1 ? '#fde047' : '#ffffff');
      ctx.fillRect((i * 37) % W, ((i * 29 + t * (16 + (i % 4) * 6)) % H), 2, 2);
    }

    // New V4 Enemies + Boss Solaris
    const f = Math.floor(t * 4.2) % 2;
    const sway = Math.sin(t * 1.7) * 16;
    drawScaled(ctx, N.SPRITES.bossSolaris, 152 + sway * 0.6, 52, 0.48);
    drawScaled(ctx, f ? N.SPRITES.crabGuard0 : N.SPRITES.crabGuard1, 96 + sway, 102, 0.68);
    drawScaled(ctx, f ? N.SPRITES.voidSquid0 : N.SPRITES.voidSquid1, 154 + sway, 106, 0.68);
    drawScaled(ctx, f ? N.SPRITES.hexTurret0 : N.SPRITES.hexTurret1, 206 + sway, 102, 0.66);

    // Halcón MK-IV + Pulse Lasers
    const sx = 148 + Math.sin(t * 1.5) * 52;
    const ly = 148 - ((t * 200) % 90);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(sx - 9, ly, 3, 12);
    ctx.fillRect(sx + 6, ly, 3, 12);
    drawScaled(ctx, N.SHIPS.falcon.sprite, sx, 166, 0.72);
  }

  function renderPreviewV5(ctx, t) {
    PulseScenery.draw(ctx, 0, t * 52, t);
    const x = 145 + Math.cos(t * 1.7) * 55;
    const draw = PulseSprites.draw;
    draw(ctx, 'boss0', 160 + Math.sin(t * 1.7) * 60, 35, t);
    for (let i = 0; i < 6; i++) {
      const px = i < 3 ? 60 : 260;
      draw(ctx, 'scout', px + 27 * Math.sin(t * 2 + i), (t * 60 + i * 36) % 220 - 12, t);
    }
    for (const offset of [-28, 28]) {
      draw(ctx, 'wing', x + offset, 171, t);
      ctx.fillStyle = '#5cfdf4';
      ctx.fillRect(x + offset, 145 - (t * 225 % 82), 2, 8);
    }
    for (let y = 140 - t * 320 % 28; y > 64; y -= 28) {
      ctx.fillStyle = '#ffcb36';
      ctx.fillRect(x - 2, y, 4, 12);
      ctx.fillStyle = '#fff';
      ctx.fillRect(x - 1, y, 2, 10);
    }
    draw(ctx, 'player', x, 161, t, -Math.sin(t * 1.7));
  }

  return [renderPreviewV1, renderPreviewV2, renderPreviewV3, renderPreviewV4, renderPreviewV5];
})();
