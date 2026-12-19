// Starship Pulse • mapas de vuelo. Los fondos se construyen una sola vez por
// sector, sin imágenes externas. Las capas comparten la misma costura vertical.
window.PulseScenery = (() => {
  'use strict';
  const W = 320, H = 2048, VIEW = 432, START = 768;
  const TAU = Math.PI * 2;
  let seed;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const int = n => Math.floor(random() * n);
  function layer(w = W, h = H) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas.getContext('2d');
  }
  function rect(c, color, x, y, w, h) {
    c.fillStyle = color;
    c.fillRect(Math.floor(x), Math.floor(y), w, h);
  }
  function oval(c, color, x, y, rx, ry) {
    for (let i = -ry; i <= ry; i++) {
      const r = Math.round(rx * Math.sqrt(1 - i * i / (ry * ry)));
      rect(c, color, x - r, y + i, 2 * r + 1, 1);
    }
  }

  // Octavas de ruido periódico. Interpolamos tramos enteros de una pasada
  // para no calcular el mismo punto de la malla para cada píxel.
  function relief() {
    const result = new Float32Array(W * H);
    for (let size = 64, gain = 1; size >= 2; size /= 2, gain *= .56) {
      const cols = W / size + 1;
      const knots = new Float32Array(cols * H / size);
      for (let k = 0; k < knots.length; k++) knots[k] = (random() - .5) * gain;
      for (let y = 0; y < H; y++) {
        const top = Math.floor(y / size) * cols, bottom = (top + cols) % knots.length;
        const t = (y % size) / size;
        let a = knots[top] * (1 - t) + knots[bottom] * t;
        let index = y * W;
        for (let j = 1; j < cols; j++) {
          const b = knots[top + j] * (1 - t) + knots[bottom + j] * t;
          const step = (b - a) / size;
          for (let i = 0; i < size; i++) result[index++] += a + step * i;
          a = b;
        }
      }
    }
    return result;
  }

  function islands(field) {
    const peaks = new Float32Array(W * H);
    // El primer grupo enmarca la flota al despegar.
    const groups = [
      [287, 60, 82, 101], [217, 96, 29, 49], [192, 153, 20, 17],
      [3, 309, 81, 102], [65, 366, 47, 46], [111, 386, 15, 18],
      [295, 444, 37, 61], [188, 637, 81, 56], [16, 753, 90, 63],
      [89, 901, 53, 146], [246, 1031, 68, 51], [265, 1186, 43, 46],
      [61, -607, 141, 65], [279, -446, 119, 130], [128, -507, 38, 21],
      [-5, -318, 83, 136], [208, -207, 63, 48], [45, -52, 48, 69]
    ];
    for (const [cx, cy, rx, ry] of groups) {
      const width = Math.ceil(1.4 * rx), height = Math.ceil(1.4 * ry);
      for (let y = cy - height; y <= cy + height; y++) {
        const v = ((y - cy) / ry) ** 2;
        for (let x = Math.max(0, cx - width); x < Math.min(W, cx + width); x++) {
          const k = (START + y) * W + x;
          peaks[k] = Math.max(peaks[k], 1.4 - Math.sqrt(v + ((x - cx) / rx) ** 2));
        }
      }
    }
    for (let k = 0; k < peaks.length; k++) peaks[k] += field[k] * .64;
    return peaks;
  }

  // Paletas discretas de costa, estratos del cañón y corteza volcánica.
  function palette(hex) {
    const bytes = new Uint8ClampedArray(hex.length * 4);
    hex.forEach((v, i) => bytes.set([v >> 16, v >> 8 & 255, v & 255, 255], i * 4));
    return new Uint32Array(bytes.buffer);
  }
  function terrain(c, stage) {
    const field = relief();
    const land = stage === 0 ? islands(field) : field;
    const sea = palette([0x092054,0x0b2a66,0x0b3376,0x0d3d86,0x0a5091,0x096198,
      0x0b7c9d,0x18a1aa,0x39bfbb,0x9fe5d6,0xe0ca8c,0xa9905d,0x255663,
      0x136057,0x188260,0x42945c,0x75af57,0xa0bc66]);
    const rock = stage === 1 ?
      palette([0x16465b,0x237581,0x925247,0xb36a4e,0xd18d59,0x4c2639,
        0x6a2c3a,0x85353a,0xa1453a,0xbd5e40,0xda8252,0xedaa68]) :
      palette([0xffb837,0xf96823,0xcb331d,0x922534,0x701f37,0x20172e,
        0x2d1f39,0x42263f,0x5c3046,0x73304a,0x993443,0xe44c2d]);
    const img = c.createImageData(W, H);
    const pixels = new Uint32Array(img.data.buffer);
    for (let y = 0; y < H; y++) {
      const last = ((y + H - 2) % H) * W;
      const offset = Math.sin(y * TAU / 512) * .14 + Math.cos(y * TAU / 256) * .08;
      for (let x = 0; x < W; x++) {
        const k = y * W + x;
        const h = land[k];
        const shade = h - land[last + Math.max(x - 1, 0)];
        if (stage === 0) {
          const band = h < .28 ? Math.max(0, Math.floor(2.4 + h * 5)) :
            h < .35 ? 4 : h < .40 ? 5 : h < .45 ? 6 : h < .49 ? 7 :
            h < .515 ? 8 : h < .535 ? 9 : h < .575 ? 10 : h < .59 ? 11 :
            shade < -.073 ? 12 : Math.min(17, Math.max(13, Math.floor(14.9 + 25 * shade)));
          pixels[k] = sea[band];
        } else {
          // Un río de agua o de lava entre mesetas escalonadas.
          const level = Math.abs((x / W - .5 + offset) * 1.45 + h * .54);
          let band;
          if (level < .034) band = level < .022 ? 0 : 1;
          else if (level < .06) band = 2;
          else if (level < .12) band = 3;
          else {
            const ledge = (level - .12) % .175;
            band = ledge < .02 ? 5 : ledge < .06 ? 6 + Math.floor(ledge * 100) % 2 :
              ledge < .073 ? 11 : Math.min(10, Math.max(5, Math.floor(8 + shade * 25 + h * 3)));
          }
          pixels[k] = rock[band];
        }
      }
    }
    c.putImageData(img, 0, 0);
    if (stage !== 0) return;
    const trees = Array.from({ length: 6 }, (_, index) => {
      const t = layer(9, 9);
      const r = 1 + index % 3;
      oval(t, '#134342', 4, 5, r, r);
      oval(t, index < 3 ? '#14704b' : '#377844', 3, 3, r, r);
      rect(t, index < 3 ? '#62a646' : '#a0b456', 4 - r, 3 - r, r + 1, 1);
      return t.canvas;
    });
    for (let i = 0; i < 14500; i++) {
      const x = int(W), y = int(H), h = land[y * W + x];
      if (h < .48) {
        rect(c, i % 2 ? '#6fdcf127' : '#08093d37', x, y, int(6) + 1, 1);
      } else if (h > .64) {
        c.drawImage(trees[int(3) + (i % 3 ? 0 : 3)], x - 3, y - 3);
      }
    }
  }

  // Pistas, puentes e instalaciones con techos escalonados.
  function block(c, x, y, w, h, metal) {
    rect(c, '#070d28a3', x + 4, y + 6, w, h);
    rect(c, '#151632', x - 1, y - 1, w + 2, h + 4);
    rect(c, metal, x, y, w, h);
    rect(c, '#97b5c5', x, y, w, 1);
    rect(c, '#a7bcd1', x, y, 1, h);
    rect(c, '#273651', x + w - 2, y + 1, 2, h - 1);
    rect(c, '#293557', x + 3, y + 3, w - 7, h - 6);
    for (let j = y + 4; j < y + h - 4; j += 3) rect(c, metal, x + 4, j, w - 9, 1);
  }
  function runway(c, x, y) {
    rect(c, '#293345', x, y, 20, 102);
    rect(c, '#63717c', x + 2, y, 16, 102);
    rect(c, '#36405a', x + 3, y + 2, 14, 98);
    for (let i = 0; i < 98; i += 9) {
      rect(c, '#97adb5', x + 9, y + i + 3, 1, 4);
      rect(c, '#fac771', x + 1, y + i + 2, 1, 2);
    }
    for (let i = 0; i < 4; i++) {
      rect(c, '#acb9be', x + 5 + i * 3, y + 91, 2, 7);
      block(c, x + 22, y + i * 19, 13, 14, '#62708c');
    }
  }
  function vessel(c, x, y, carrier) {
    const r = carrier ? 11 : 4;
    for (let i = 0; i < r * 9; i++) {
      const s = Math.min(r, 1 + Math.floor(i / 2.4));
      rect(c, '#082047', x - s + 3, y + i + 3, 2 * s, 1);
      rect(c, '#92b8c5', x - s, y + i, 2 * s, 1);
      if (s > 1) rect(c, '#526485', x - s + 1, y + i, 2 * s - 2, 1);
      if (int(4)) {
        const spread = Math.floor(i * .15) + int(3);
        rect(c, '#6ddbf0a0', x - r - spread, y + i + 4, 2, 1);
        rect(c, '#94e9f99c', x + r + spread, y + i + 4, 2, 1);
      }
    }
    for (let i = 0; i < 140; i++) {
      rect(c, '#8ef8ff48', x - r + int(2 * r), y + r * 9 + int(3 * r), 1, int(5) + 1);
    }
    if (carrier) {
      rect(c, '#28354f', x - 9, y + 21, 12, 72);
      rect(c, '#c49f67', x - 8, y + 22, 1, 70);
      for (let i = 0; i < 8; i++) rect(c, '#afb7bf', x - 3, y + 24 + i * 9, 1, 5);
      block(c, x + 4, y + 49, 10, 23, '#67849c');
      oval(c, '#8aa5b7', x + 8, y + 52, 4, 4);
      rect(c, '#de9550', x + 7, y + 50, 2, 3);
    } else {
      rect(c, '#192c55', x - 2, y + 10, 4, 20);
      rect(c, '#8dabc2', x - 2, y + 16, 4, 5);
    }
  }

  function reactor(c, x, y, radius, glow) {
    oval(c, '#08071dd9', x + 5, y + 8, radius, radius);
    for (const [i, color] of ['#131532','#637494','#263351','#13192e',glow,'#141632','#364567'].entries()) {
      oval(c, color, x, y, radius - i * 2, radius - i * 2);
    }
    for (let i = 0; i < 12; i++) {
      const dx = Math.cos(i * TAU / 12), dy = Math.sin(i * TAU / 12);
      rect(c, '#25263b', x + dx * (radius - 6) - 2, y + dy * (radius - 6) - 2, 5, 5);
      if (radius > 32) {
        for (let r = 11; r < radius - 14; r += 3) {
          rect(c, i % 2 ? '#0e2843' : '#5875a4', x + dx * r - 1, y + dy * r - 1, 3, 3);
        }
      }
    }
    oval(c, '#19203d', x, y, 8, 8);
    oval(c, glow, x, y, 5, 5);
    oval(c, '#eefaff', x - 2, y - 2, 2, 2);
  }

  function facilities(c, stage) {
    if (stage === 0) {
      for (const [x, y] of [[266, 12], [20, 251], [271, -464], [67, 863]]) runway(c, x, START + y);
      for (const [x, y] of [[102, 79], [142, -358], [224, 812], [98, 1092]]) {
        vessel(c, x, START + y, true);
        vessel(c, x - 32, START + y - 24, false);
        vessel(c, x + 32, START + y + 40, false);
        vessel(c, x - 38, START + y + 88, false);
      }
      return;
    }
    if (stage === 3) {
      // Chimeneas de basalto y calderas incandescentes.
      for (let y = 88; y < H - 80; y += 146) {
        const x = int(2) ? 256 + int(64) : int(62);
        for (let i = 0; i < 8; i++) {
          const cx = x + int(85) - 42, cy = y + int(62) - 31;
          const h = 16 + int(38);
          oval(c, '#120f2699', cx + 9, cy + 14, 14, 13);
          for (let k = 0; k < h; k++) {
            const w = 5 + Math.floor(12 * k / h);
            rect(c, '#160f23', cx - w, cy - h + k, w * 2, 1);
            rect(c, '#53233b', cx - w, cy - h + k, Math.floor(w * .7), 1);
            rect(c, '#782741', cx - w + 1, cy - h + k, 1, 1);
          }
          oval(c, '#cd3b30', cx, cy - h, 5, 3);
          oval(c, '#561832', cx, cy - h, 4, 2);
          rect(c, '#ff762b', cx - 2, cy - h, 4, 1);
        }
      }
      return;
    }
    for (let y = 120; y < H - 50; y += 326) {
      const x = int(2) ? 231 : 37;
      rect(c, '#25162a9a', 0, y + 8, W, 14);
      rect(c, '#4e4256', 0, y, W, 13);
      rect(c, '#8d8692', 0, y, W, 2);
      rect(c, '#2b2838', 0, y + 10, W, 3);
      for (let j = 0; j < W; j += 16) {
        rect(c, '#292338', j, y, 3, 13);
        rect(c, '#e99d5d', j, y + 2, 2, 2);
      }
      for (let i = 0; i < 5; i++) block(c, x + i * 15 - 33, y - 27, 13, 18, '#686079');
      reactor(c, x, y + 4, 22, '#43bcd8');
      if (y % 4 === 0) {
        for (let j = -2; j < 3; j++) {
          const cx = x + j * 13;
          rect(c, '#392139', cx - 2, y + 26, 4, 21);
          oval(c, '#4b3546', cx, y + 49, 6, 8);
          oval(c, '#938693', cx, y + 44, 6, 6);
          oval(c, '#beb3a7', cx - 1, y + 43, 4, 4);
          rect(c, '#656078', cx - 2, y + 42, 3, 3);
        }
      }
    }
  }

  function city(c) {
    rect(c, '#0f1232', 0, 0, W, H);
    const lights = ['#ff67ce','#a67bff','#40d4ef','#fa8449'];
    for (let i = 0; i < 8300; i++) {
      const x = int(W), y = int(H);
      rect(c, int(2) ? '#1d2049' : '#2c2657', x, y, 4 + int(13), 4 + int(18));
      rect(c, lights[int(4)], x, y, 1 + int(2), 1);
    }
    // Vías de tránsito suspendidas, con carriles de neón.
    for (let x = 26; x < W; x += 113) {
      rect(c, '#09122a', x, 0, 16, H);
      rect(c, '#344581', x + 5, 0, 2, H);
      rect(c, '#344581', x + 10, 0, 2, H);
      for (let y = 0; y < H; y += 14) {
        rect(c, '#54a2e8', x + 3, y, 1, 4);
        rect(c, '#d24ea4', x + 13, y, 1, 6);
      }
    }
    for (let y = 0; y < H; y += 512) {
      for (let x = 0; x < W; x++) {
        const yy = y + 145 + Math.floor(x * .5);
        rect(c, '#101632', x, yy, 1, 13);
        rect(c, '#8150af', x, yy + 2, 1, 2);
        rect(c, '#694a98', x, yy + 9, 1, 2);
      }
    }
    for (let row = H - 64; row >= 16; row -= 64) {
      for (let x = -26; x < W; x += 56) {
        if (int(4) === 0 || (x === 142 && int(3))) continue;
        const w = 28 + int(18), h = 22 + int(15);
        const light = lights[int(4)];
        const depth = 11 + int(24);
        for (let j = depth; j > 0; j--) {
          const left = x + Math.floor(j * .4);
          rect(c, '#0e1028', left, row + j, w, h);
          rect(c, '#272454', left, row + j + h - 1, w, 1);
          if (j % 4 === 1) {
            for (let k = 2; k < w - 3; k += 4) {
              if (int(4)) rect(c, light, left + k, row + j + h - 1, 2, 1);
            }
          }
        }
        rect(c, '#46447d', x, row, w, h);
        rect(c, '#272153', x + 2, row + 2, w - 4, h - 4);
        rect(c, light, x, row, w, 1);
        rect(c, light, x, row, 1, h);
        block(c, x + 6, row + 3, w - 10, h - 10, '#464678');
        rect(c, light, x + 8, row + 6, w - 16, 2);
        if (!int(3)) {
          rect(c, '#6876bb', x + 9, row - 9, 2, 14);
          rect(c, '#fe75af', x + 9, row - 10, 2, 2);
        }
      }
    }
    for (let y = 180; y < H; y += 358) reactor(c, int(2) ? 58 : 266, y, 40, '#26bed9');
    rect(c, '#0a052a18', 0, 0, W, H);
    // El tren elevado sigue un corredor libre entre las torres.
    for (const x of [33, 263]) {
      rect(c, '#080921c2', x - 10, 0, 22, H);
      rect(c, '#643887', x - 7, 0, 14, H);
      rect(c, '#251e47', x - 5, 0, 10, H);
      rect(c, '#9651df', x + 5, 0, 1, H);
      for (let j = 0; j < H; j += 64) {
        rect(c, '#a08eff', x - 8, j, 2, 4);
        rect(c, '#a08eff', x + 6, j, 2, 4);
      }
    }
  }

  function trains(c) {
    for (let y = 92; y < H - 110; y += 370) {
      for (const x of [33, 263]) {
        const pos = y + (x === 263 ? 73 : 0);
        for (let j = pos; j < pos + 84; j += 18) {
          rect(c, '#182139', x - 4, j, 8, 17);
          rect(c, '#7587bf', x - 3, j + 1, 6, 15);
          rect(c, '#39457a', x - 2, j + 2, 4, 13);
          rect(c, '#40dcff', x - 3, j + 3, 1, 8);
        }
        rect(c, '#ff5c84', x - 2, pos, 4, 2);
        rect(c, '#8eeeee', x - 2, pos + 88, 4, 2);
      }
    }
  }

  function space(c) {
    rect(c, '#060928', 0, 0, W, H);
    for (let j = 0; j < 5; j++) {
      const x = j % 2 ? 300 : 14, y = 173 + j * 405;
      const aura = c.createRadialGradient(x, y, 1, x, y, 170);
      aura.addColorStop(0, j % 2 ? '#0c547f' : '#572683');
      aura.addColorStop(1, '#060928');
      rect(c, aura, x - 170, y - 170, 340, 340);
    }
    for (let i = 0; i < 2450; i++) {
      rect(c, i % 2 ? '#88a4ec78' : '#bda2ff80', int(W), int(H), 1, 1);
    }
    // Limbo atmosférico y cordilleras, en franjas de color.
    const texture = relief();
    for (let i = 0; i < 90; i++) {
      const x = int(W), y = int(H);
      rect(c, '#7b8acf', x - 2, y, 5, 1);
      rect(c, '#7b8acf', x, y - 2, 1, 5);
      rect(c, '#f2f4ff', x, y, 1, 1);
    }
    for (let cy = 702; cy < H; cy += 850) {
      const cx = cy > 800 ? -91 : 388;
      const colors = ['#0f1743','#162659','#1c376d','#224782','#245895','#4c7ca9','#61adc6','#a5d6dc'];
      for (let y = cy - 189; y <= cy + 189; y++) {
        for (let x = 0; x < W; x++) {
          const d = Math.hypot(x - cx, y - cy);
          if (d >= 190) continue;
          const shade = Math.pow(d / 190, 5) * 5 + texture[y * W + x] * 4;
          rect(c, colors[d > 187 ? 7 : d > 184 ? 6 : Math.max(0, Math.min(5, Math.floor(shade + 1)))], x, y, 1, 1);
        }
      }
    }
  }

  function fortress(c) {
    for (let y = 78; y < H - 60; y += 222) {
      const x = int(2) ? 18 : 258;
      for (let j = 0; j < 2; j++) {
        const panelX = j ? x + 48 : x - 77;
        rect(c, '#2e3f73', panelX, y - 8, 77, 42);
        for (let k = 0; k < 7; k++) {
          for (let m = 0; m < 4; m++) {
            rect(c, '#151c52', panelX + k * 11, y - 8 + m * 11, 10, 10);
            rect(c, '#3a5190', panelX + k * 11, y - 8 + m * 11, 10, 1);
          }
        }
      }
      for (let j = 0; j < 4; j++) block(c, x + j * 16 - 10, y - 60 + int(25), 14, 109, '#3e5279');
      reactor(c, x + 24, y, 28, '#a573ff');
    }
    for (let cy = 328; cy < H - 170; cy += 837) {
      const cx = cy > 400 ? 308 : 8;
      for (const [radius, color] of [[163,'#28396a'],[154,'#0e1339'],[136,'#5266a4'],[103,'#293461']]) {
        c.beginPath();
        c.arc(cx, cy, radius, 0, TAU);
        c.strokeStyle = color;
        c.lineWidth = 12;
        c.stroke();
      }
      for (let i = 0; i < 60; i++) {
        const a = i * TAU / 60;
        const x = cx + Math.cos(a) * 137, y = cy + Math.sin(a) * 137;
        block(c, x - 8, y - 8, 18, 18, '#415489');
        if (i % 5 === 0) reactor(c, x, y, 17, '#59bfeb');
      }
    }
  }

  function clouds(stage) {
    const c = layer(W, H / 2);
    // Sombras y copos en un plano superior, con huecos para ver la superficie.
    for (let i = 0; i < 12; i++) {
      const x = i % 2 ? 8 + int(70) : W - int(88);
      const y = 50 + i * 81;
      const pieces = [];
      for (let j = 0; j < 24; j++) {
        const dx = int(108) - 54;
        pieces.push([x + dx, y + int(15) - dx * .28, 4 + int(21), 4 + int(11)]);
      }
      for (const [a,b,w,h] of pieces) oval(c, '#0d1742', a + 8, b + 19, w, h);
      for (const [a,b,w,h] of pieces) oval(c, '#95b0c9', a, b, w, h);
      for (const [a,b,w,h] of pieces) oval(c, stage === 3 ? '#bb6b65' : '#edf9ff', a - 3, b - 5, w, h);
    }
    return c.canvas;
  }

  let active, base, overlay, sparks;
  function build(stage) {
    seed = 814 + stage * 253;
    const c = layer();
    if (stage === 2) city(c);
    else if (stage === 4) space(c);
    else {
      terrain(c, stage);
      facilities(c, stage);
    }
    base = c.canvas;
    overlay = null;
    if (stage === 4) {
      const station = layer();
      fortress(station);
      overlay = station.canvas;
    } else if (stage === 2) {
      const traffic = layer();
      trains(traffic);
      overlay = traffic.canvas;
    } else overlay = clouds(stage);
    sparks = Array.from({ length: 92 }, () => [int(W), int(VIEW), random()]);
    active = stage;
  }

  function scroll(c, canvas, offset) {
    const h = canvas.height;
    const y = ((START - Math.floor(offset)) % h + h) % h;
    const first = Math.min(h - y, VIEW);
    c.drawImage(canvas, 0, y, W, first, 0, 0, W, first);
    if (first < VIEW) c.drawImage(canvas, 0, 0, W, VIEW - first, 0, first, W, VIEW - first);
  }

  function draw(c, stage, distance, time) {
    if (active !== stage) build(stage);
    c.save();
    c.imageSmoothingEnabled = false;
    scroll(c, base, stage === 4 ? distance * .38 : distance);
    if (stage === 2) {
      scroll(c, overlay, distance + 62 * time);
    } else {
      c.globalAlpha = stage === 4 ? .88 : .24;
      scroll(c, overlay, distance * (stage === 4 ? 1 : 1.54));
    }
    c.globalAlpha = 1;
    rect(c, stage === 3 ? '#11051e40' : '#040d302b', 0, 0, W, VIEW);
    const color = ['#acecff','#ffcc8f','#79eaff','#ff9249','#daeaff'][stage];
    for (const [x,y,t] of sparks) {
      c.globalAlpha = .25 + .22 * Math.sin(time * 4 + x);
      const pos = (y + distance * (1.3 + t * 1.5)) % VIEW;
      rect(c, color, x, pos, 1, 1 + Math.floor(t * 3));
    }
    c.restore();
  }

  return { draw };
})();
