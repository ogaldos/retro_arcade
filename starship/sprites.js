// Starship Pulse • native-resolution ship atlas, drawn on demand.
(() => {
  'use strict';

  // Five tones per material, from occlusion to glints.
  const metal = ['#151531', '#313255', '#545f85', '#829aca', '#bacff3'];
  const silver = ['#3e507c', '#758fbf', '#b9d1f6', '#eaf6ff', '#ffffff'];
  const ruby = ['#680d35', '#b31c36', '#f32c39', '#ff6941', '#ffc071'];
  const amber = ['#702436', '#bb4c16', '#f79317', '#ffdb46', '#fffbb0'];
  const jade = ['#114059', '#0a7c8b', '#00ccb1', '#75ffd8', '#eaffff'];
  const iris = ['#39246f', '#622eb1', '#9544e5', '#cc80ff', '#ffd4ff'];
  const pink = ['#680858', '#b6108b', '#fd40ae', '#ff85dd', '#ffe1fd'];
  const sky = ['#09246c', '#0754be', '#0fafff', '#72faff', '#ffffff'];
  const ink = '#08091f';

  // Hand-pixelled half hulls, each row starts on the centreline.
  // abcde = hull, ijklm = trim, 12345 = glass, ABCDE = steel.
  // ~ is plasma and * is a running light.
  const ships = {
    player: [silver, ruby, sky, [
      'm',
      'lk',
      'dk',
      'ed',
      'edd',
      'edb',
      'eda',
      'cda',
      '12bB',
      '342cB.....C',
      '4531cB....D',
      '3431db...CD',
      '2321edB..Dm',
      '121Bdca..Dl',
      '1ABcdkkaCck',
      'DDBedlkjdcki',
      'cebdecdkkeekk',
      'edcbaecklecdlk',
      'dec1Bcklddecdk',
      'cdb*Bkddecbbkij',
      'bbamfcdaaccaik',
      'CmaeebdDAAAA.i',
      'BkaEEDEk',
      '.iaBBADj',
      '..3333Ci',
      '..4554',
      '..3~~3',
      '...~~',
      '...~~',
      '...~',
    ]],
    wing: [silver, ruby, sky, [
      'l', 'ek', 'ed', '4da', '32c..l', '11dk.k', 'Bclddk',
      'bkeebj', 'dbabaij', 'caci', 'AAB', '55', '4~', '~~', '~',
    ]],
    scout: [ruby, amber, jade, [
      '.....~', '....~~', '.i..44', '.j.Clc', 'icBdkjb',
      'kddbkbk', 'mllccbcC', 'ecbedBblD', 'bCabcBcki',
      'A111bjbcj', '1542Aidkj', '3321j.Blj', '21Ai..Bkb',
      'iki....b', 'aj', 'i',
    ]],
    dart: [iris, pink, sky, [
      '~~', '3~....l', '44....j', 'CDA..kj', 'DEB.jlb',
      'ABcBleca', 'bcdcCec', 'cedBajbd', 'lcdcAkjca',
      'kkdbCAbdjb', 'kjBbb.Bckj', 'A12aA..Ckb', '5431...Aj', '342B',
      '12a', 'dkb', 'dl', 'ck', 'bj', 'a', 'i',
    ]],
    gunner: [amber, ruby, jade, [
      '......~~', '.....~~~', '..B..4~4', 'BBCACDDDB', 'dDCBbbcca',
      'cedabdecjD', 'cccbaklkjDB', 'mllcebbbccDC', 'jkibekkddbdeb',
      'BBAdcabaacckba', 'EDBbaABDCbbkca', 'AcddBCDDcbcjbb',
      '13edcAAABjbijA', '3541aeedckbiB', '4321bcccdbECA', '111ABadbbDDB',
      'iiABk.AaBCD', 'lkicj...BDC', 'caDb....BEB', 'DCa.....ACA', 'BA......BDB',
      'EC......AAA', 'DA', 'BA',
    ]],
    bomber: [jade, amber, pink, [
      '........~~', '...~...~~~~', '..~~~..~~3~', '..44~..4454',
      'aBCCBABCCCDb', 'beedbBEDDEkim',
      'ikledabcccddje', 'ddccbdmmillmjde', 'ceebbBccAbbcaaba',
      'bbbAADDAacdeedddc', 'ABCDECCeeedacccccd', 'dDBBAABCbbbalmlkaec',
      'BbddeAAaaaaCcbjjjdb', 'ccedcaaDEDAbdebbbcA',
      'dcaibCEEEeadAAABCi', 'cabkmBCCAadABDDDcA', 'AABljAdcCBd.Aabba',
      '121BkAABBBc..CDEB', '3432Abddedb..BccB', '45431Aacdb...aDA',
      '34312ibjba...ABA', '2111Blmjka...CD', 'AAABAbkaB....BC', 'bcdcA.ABB....AA',
      'cdea..DCD', 'abB...CBC', 'DCB...DAD', 'AC....CB', 'AA....AA',
      'CC', 'BA',
    ]],
    elite: [silver, ruby, pink, [
      '....~~.....~', '...~~~....~~~', '...3443...343',
      '.ADCDECA..ACB', 'AecbaaDc.Blkla', 'CdaBAlkcaBkbdk',
      'dbAleedkkCacdck', 'cckcedbcjkdcdej', 'aaaaecakjkcaca',
      'cceddbAabckAldk', 'klmkkicbbABaibdk', 'BikkjAklca.kicbil',
      'aABCakdbcc..llckj', 'ceecCacaa...kiiik',
      'bdceccba....jdac', 'dciAkmjd....cdaB', 'ckkcaakkc...DbC', 'kjiiia.ikb..BDB',
      'C111bk..jl..ABA', '2543B...al..CDB', '3431b...ab..ACB',
      '111Aci...B..ABA', 'mkcci.......BDB', 'lkcb........AB', 'kcab........AA',
      'ikC', 'lkA', 'jk', 'ik', 'bj', 'i',
    ]],
    cargo: [amber, silver, jade, [
      '..~~...~~', '.~~~~.~~~', '.3~44.434', 'BDEECABCDE',
      'Edeebaddcbc', 'cccccdbcccdB', 'babbabaccccdb', 'klllkkAEadddca',
      'AABBCCkcaaacdb', '11111BllaDDCca', '11511BllbC*Dca',
      '11511BllcDCBbc', '55555Bllbadcca', '11511Bllcaadcb', '11511BllACCCba',
      '11111BkiABCCca', 'BBDDDCjbAbcdb', 'kkkllkccikba', 'bccccbDkieA',
      'cdeddbAiij', 'abcaBC', '.CC.AD',
    ]],
  };

  // Armour facets for capital ships. A one-pixel bevel catches the light on
  // leading edges. Coordinates are integral, with no antialiasing between plates.
  function capital(ship, p, tick) {
    const hull = [ruby, amber, iris, ruby, silver][ship];
    const trim = [amber, jade, sky, amber, amber][ship];
    const power = [amber, jade, pink, ruby, iris][ship];
    const steel = metal;
    const dark = steel[0];
    const lamp = power[3 + (tick & 1)];

    function line(color, x, y, u, v) {
      const dx = Math.abs(u - x), sx = x < u ? 1 : -1;
      const dy = -Math.abs(v - y), sy = y < v ? 1 : -1;
      let error = dx + dy;
      while (true) {
        p(x, y, color);
        if (x === u && y === v) break;
        const twice = error * 2;
        if (twice >= dy) { error += dy; x += sx; }
        if (twice <= dx) { error += dx; y += sy; }
      }
    }

    function plate(material, points, shade = 2) {
      const edges = Array.from({length: points.length / 2}, (_, i) =>
        [points[i*2], points[i*2+1], points[(i*2+2) % points.length], points[(i*2+3) % points.length]]);
      const ys = edges.map(e => e[1]);
      const end = Math.max(...ys);
      for (let y = Math.min(...ys); y < end; y++) {
        const cuts = [];
        for (const [x0, y0, x1, y1] of edges) {
          if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y))
            cuts.push(x0 + (y - y0) * (x1 - x0) / (y1 - y0));
        }
        cuts.sort((a, b) => a - b);
        for (let i = 0; i < cuts.length; i += 2)
          for (let x = Math.ceil(cuts[i]); x < cuts[i + 1]; x++) p(x, y, material[shade]);
      }
      for (const [x, y, u, v] of edges) {
        if (x === 0 && u === 0) continue;
        const tone = u - x > v - y ? Math.min(4, shade + 2) : shade - 1;
        line(material[tone], x, y, u, v);
      }
    }

    function box(x, y, w, h, color) {
      for (let i = x; i < x + w; i++) line(color, i, y, i, y + h - 1);
    }

    function pod(mat, x, y, width, height, cut = 2, shade = 2) {
      const r = x + width - 1, b = y + height - 1;
      plate(mat, [x+cut,y, r-cut,y, r,y+cut, r,b-cut, r-cut,b, x+cut,b, x,b-cut, x,y+cut], shade);
      line(mat[shade - 1], r-1, y+cut, r-1, b-cut);
      line(mat[Math.min(4,shade + 1)], x+1,y+cut, x+1,b-cut);
    }

    function vents(x, y, w, n, mat = steel) {
      for (let i = 0; i < n; i++) {
        box(x, y + i * 3, w, 2, ink);
        box(x + 1, y + i * 3 + 2, w - 2, 1, mat[3]);
        p(x + w - 1, y + i * 3, i === tick ? lamp : mat[0]);
      }
    }

    function disc(x, y, radius, mat, shade) {
      for (let j = -radius; j <= radius; j++) {
        const w = Math.round(Math.sqrt(radius * radius - j * j));
        for (let i = -w; i <= w; i++) {
          const light = i + j < -radius * .54 ? 1 : i + j > radius * .4 ? -1 : 0;
          p(x + i, y + j, mat[shade + light]);
        }
      }
    }

    function core(x, y, r, color = power) {
      disc(x, y, r + 1, steel, 1);
      disc(x, y, r, steel, 3);
      disc(x, y, r - 1, steel, 1);
      disc(x, y, r - 2, color, 1);
      disc(x, y, r - 3, color, 2);
      disc(x, y, Math.max(1, r - 5 + (tick & 1)), color, 3);
      box(x, y - 2, 1, 4, color[4]);
      box(x - 1, y - 1, 3, 2, color[4]);
      if (r >= 8) {
        for (let i = 0; i < 16; i++) {
          const a = i * Math.PI / 8;
          const c = i % 4 === tick ? lamp : ink;
          p(x + Math.round((r - 1) * Math.cos(a)), y + Math.round((r - 1) * Math.sin(a)), c);
        }
      }
    }

    function cannon(x, y, length, mat = hull) {
      pod(steel, x - 4, y, 9, length, 2, 1);
      box(x - 2, y + 1, 2, length - 2, steel[3]);
      box(x - 2, y + 2, 1, length - 4, silver[3]);
      box(x, y + 1, 1, length - 2, dark);
      pod(mat, x - 6, y - 6, 13, 11, 3);
      vents(x - 3, y - 4, 7, 2);
      box(x - 3, y + length - 5, 7, 2, dark);
      box(x - 3, y + length - 4, 7, 1, trim[2]);
      box(x - 2, y + length - 1, 5, 1, power[2]);
      box(x - 1, y + length - 1, 3, 1, lamp);
    }

    function engine(x, y, mat = hull) {
      for (let i = -4; i <= 4; i++) {
        const h = 7 - Math.abs(i) + ((tick * 5 + i * i) % 4);
        box(x+i, y-h, 1, h, trim[1]);
        box(x+i, y-h+2, 1, h-1, trim[3]);
        box(x+i, y-2, 1, 3, trim[4]);
      }
      pod(steel, x - 7, y, 15, 11, 2, 1);
      for (let i = -5; i < 6; i += 2) box(x+i, y+1, 1, 6, steel[3]);
      pod(mat, x-8, y+5, 17, 26, 4);
      vents(x-4, y+8, 9, 4);
      box(x-6, y+22, 13, 2, mat[1]);
      box(x-5, y+23, 11, 1, mat[3]);
      box(x-3, y+26, 7, 1, trim[3]);
    }

    if (ship === 0) {
      // Manta. Forked red airfoil, swept into the turn.
      plate(steel, [0,-19, 24,-23, 45,-10, 63,12, 57,26, 37,9, 15,21, 0,28], 1);
      plate(hull, [18,-25, 38,-18, 60,2, 68,19, 67,33, 54,18, 30,5, 17,4]);
      plate(hull, [26,-21, 39,-16, 62,7, 48,0, 25,-10], 3);
      plate(trim, [43,-11, 60,3, 66,16, 54,6, 41,-3]);
      line(hull[0],39,-6,57,9);
      line(hull[4],39,-5,57,10);
      plate(hull, [35,-3, 51,6, 61,18, 59,27, 38,13], 1);
      for (let i = 0; i < 4; i++) {
        const x = 43+i*3;
        line(ink,x,4+i*2,x+2,11+i*2);
        line(trim[2],x+1,4+i*2,x+3,11+i*2);
      }
      box(65,20,2,4,lamp);
      for (let i=0;i<3;i++) {
        const x=59+i*2, y=12+i*3;
        line(silver[3],x,y,x+1,y+1);
        line(hull[0],x-1,y,x,y+1);
      }
      engine(18,-29);
      engine(33,-17,steel);
      cannon(34,12,17);
      plate(hull, [0,-27, 8,-27, 13,-19, 13,-4, 23,-10, 31,-3, 29,14, 17,22, 9,34, 0,37]);
      plate(trim, [0,-22, 6,-22, 10,-12, 8,-5, 0,-1]);
      vents(0,-18,6,3);
      plate(hull, [0,-4, 26,-9, 20,9, 11,20, 0,29], 1);
      plate(trim, [10,11, 27,-6, 27,1, 12,20, 5,25]);
      plate(steel, [0,5, 10,4, 9,22, 0,31]);
      box(0,22,3,5,steel[1]);
      line(trim[2],13,22,5,33);
      line(hull[4],13,23,5,34);
      line(trim[2],0,34,4,34);
      box(0,29,1,3,lamp);
      line(hull[0],25,12,16,21);
      p(21,17,trim[3]);
      for (let i=0;i<3;i++) box(14+i*4,-5-i,2,2,i===tick?lamp:trim[1]);
      core(0,7,12);
    } else if (ship === 1) {
      // Scorpion. Articulated arms with a suspended claw on each end.
      for (let i = 0; i < 3; i++) {
        const x=42-i*4, y=-29+i*6;
        plate(steel,[9,y+8, x,y, x-6,y+6, 12,y+16], 1);
        line(trim[2],15,y+10,x-5,y+3);
      }
      plate(steel,[0,-32, 13,-26, 26,-15, 26,7, 12,25, 0,31], 1);
      pod(steel,20,-11,33,14,4);
      for (let i=0;i<5;i++) box(26+i*3,-9,2,10,steel[1]);
      pod(hull,9,-21,17,29,6);
      vents(14,-17,7,4);
      disc(44,-5,11,steel,2);
      core(44,-5,7);
      plate(hull,[43,6, 53,-20, 60,-16, 66,7, 59,26, 44,41, 47,25, 54,7]);
      plate(hull,[56,-12, 63,6, 56,22, 51,26, 58,6], 3);
      plate(hull,[43,3, 48,7, 35,21, 36,31, 26,20, 29,13]);
      plate(steel,[37,11, 41,12, 36,18, 36,24, 33,20], 1);
      line(trim[3],64,7,55,26);
      disc(59,5,4,steel,2);
      disc(59,5,3,hull,2);
      box(58,4,3,2,trim[2]);
      line(hull[0],49,24,55,29);
      line(hull[0],47,27,53,32);
      line(hull[3],50,20,58,25);
      for(let i=0;i<3;i++) box(22+i*3,-5,2,2,trim[i===tick ? 4 : 1]);
      for (let i=0;i<3;i++) line(dark,53+i*2,-9+i*4,58+i*2,-13+i*4);
      cannon(18,15,20,steel);
      for (let i=0;i<4;i++) {
        const y=-33+i*7, w=6+i*3;
        pod(hull,-w,y,w*2+1,12,3);
        box(0,y+3,w-3,2,i===tick ? lamp : hull[0]);
      }
      plate(trim,[0,-41, 6,-34, 6,-27, 0,-30]);
      plate(hull,[0,-7, 12,-7, 18,1, 12,22, 5,34, 0,27]);
      plate(hull,[0,-4, 9,-4, 14,3, 8,25, 0,30],1);
      core(0,9,11);
      box(0,23,3,2,lamp);
    } else if (ship === 2) {
      // Pulsar. Needle prow, plasma channels and twin split lances.
      plate(steel,[0,-29, 48,-15, 58,9, 25,21, 0,24],1);
      engine(17,-32,steel);
      engine(36,-27);
      for (let i=0;i<3;i++) {
        const x=28+i*8,y=8-i*6;
        plate(hull,[x-12,y, x+9,y-7, x+6,y+12, x+1,y+22, x-1,y+11, x-11,y+17]);
        line(trim[3],x-8,y+7,x+5,y+1);
        line(dark,x-8,y+6,x+5,y);
        box(x,y+10,2,2,lamp);
      }
      plate(hull,[43,-10, 64,-29, 60,-8, 52,25, 48,9],1);
      plate(trim,[52,-9, 65,-31, 62,-16, 55,-5]);
      pod(steel,48,-12,10,22,3,1);
      vents(50,-9,6,4,hull);
      plate(hull,[58,-7, 65,-17, 67,-7, 66,15, 57,33]);
      plate(steel,[60,-5, 64,-10, 64,13, 60,22],1);
      for(let i=0;i<4;i++) box(61,-3+i*5,2,4,i===tick?lamp:power[1]);
      plate(hull,[0,-32, 14,-13, 33,-20, 28,-2, 10,17, 0,42]);
      plate(hull,[0,-28, 12,-9, 6,19, 0,35],1);
      plate(trim,[8,-4, 29,-17, 25,-7, 9,7]);
      line(trim[4],0,28,5,13);
      for (let i=0; i<3; i++) {
        const x=14+i*4, y=-5-i*2;
        line(steel[0],x,y,x-1,y+4);
        line(trim[4],x+1,y,x,y+4);
      }
      plate(steel,[0,-25, 6,-13, 0,-9],1);
      box(0,-19,2,6,trim[3]);
      core(0,0,10);
      cannon(20,11,14,steel);
    } else if (ship === 3) {
      // Caldera. Engine vanes open into the ribs of a firebird.
      for (let i=0;i<4;i++) {
        const x=63-i*8,y=6+i*4;
        plate(steel,[11,-2, x-7,-11, x+6,y-9, x-2,y+7, x-7,y+11, x-11,y-3, 11,9],1);
        plate(hull,[x-12,y-10, x+3,y-9, x-7,y+11, x-8,y+1]);
        line(trim[3],x-7,y+6,x-3,y-4);
      }
      plate(hull,[13,-14, 28,-26, 55,-37, 46,-26, 64,-27, 53,-15, 69,-14, 54,1, 22,14]);
      plate(hull,[22,-10, 31,-21, 47,-31, 39,-20, 57,-23, 43,-9, 62,-11, 43,0, 23,6],1);
      plate(trim,[25,-4, 39,-16, 35,-7, 54,-10, 25,4]);
      line(trim[4],25,-6,44,-26);
      line(trim[4],30,7,57,-6);
      engine(20,-19,steel);
      core(21,3,7,amber);
      plate(trim,[5,-5, 13,-27, 10,-41, 20,-29, 20,-20, 13,5]);
      line(hull[1],16,-25,13,-13);
      plate(hull,[0,-29, 12,-11, 18,9, 10,24, 9,36, 4,32, 0,41]);
      plate(hull,[0,-22, 11,-6, 11,12, 0,17],1);
      plate(steel,[0,3, 14,-7, 14,8, 6,19, 0,14],1);
      plate(trim,[3,6, 12,0, 9,9, 4,10],3);
      box(7,6,2,4,hull[0]);
      plate(trim,[10,18, 16,10, 12,27, 11,34]);
      plate(steel,[0,10, 7,17, 0,35],1);
      for (let i=0;i<3;i++) box(0,18+i*4,5-i,2,trim[i===tick ? 4 : 2]);
      core(0,-8,7);
    } else {
      // Bastion. Triple-core mobile station with concentric armoured rings.
      plate(steel,[0,-34, 25,-30, 59,-16, 68,14, 11,21, 0,34],1);
      engine(19,-33,steel);
      engine(45,-28,steel);
      for (let i=0;i<6;i++) box(33,-8+i*4,26,1,trim[i%4===tick?3:1]);
      pod(hull,48,-21,22,47,7);
      pod(steel,51,-17,16,38,5,1);
      for (let i=0;i<4;i++) box(54,-13+i*4,10,2,power[i===tick?4:2]);
      core(59,11,8);
      cannon(59,24,13,steel);
      cannon(37,13,18);
      pod(hull,27,-19,12,22,2);
      vents(29,-16,8,4);
      disc(0,-1,33,steel,2);
      disc(0,-1,30,hull,2);
      disc(0,-1,25,steel,1);
      disc(0,-1,23,trim,2);
      disc(0,-1,21,steel,1);
      for (let i=0;i<=16;i++) {
        const a=i*Math.PI/16, s=Math.sin(a), c=Math.cos(a);
        const x=Math.round(27*s), y=Math.round(27*c)-1;
        line(i%4===0 ? trim[1] : steel[1], x,y,Math.round(30*s),Math.round(30*c)-1);
        box(Math.round(19*s),Math.round(19*c)-1,2,2,i%4===tick ? lamp : power[2]);
      }
      plate(hull,[0,-40, 6,-34, 11,-16, 0,-10]);
      plate(trim,[0,-34, 4,-23, 0,-16]);
      plate(hull,[12,12, 27,19, 16,38, 6,30, 0,42, 0,14]);
      line(steel[1],8,20,14,32);
      line(trim[2],9,20,15,32);
      plate(hull,[12,15, 23,20, 17,33, 14,25],1);
      line(steel[1],15,17,21,21);
      line(trim[3],17,27,20,22);
      box(11,20,2,2,dark);
      plate(steel,[26,0, 29,0, 24,13, 21,14],1);
      line(power[3],25,6,23,11);
      pod(steel,0,22,5,10,1,1);
      box(0,23,2,6,lamp);
      core(0,-1,16);
      core(35,-7,6,amber);
    }
  }

  const frames = new Map();
  // Pack the palette in the machine's native byte order for a single upload
  // per frame. Thousands of tiny canvas draw calls can stall the first wave.
  const rgba = new Map();
  for (const hex of [ink, ...metal, ...silver, ...ruby, ...amber, ...jade, ...iris, ...pink, ...sky]) {
    const n = parseInt(hex.slice(1), 16);
    const bytes = new Uint8Array([n >> 16, n >> 8, n, 255]);
    rgba.set(hex, new Uint32Array(bytes.buffer)[0]);
  }

  function bake(kind, tick, bank, flash) {
    const craft = ships[kind];
    const radius = craft ? Math.max(...craft[3].map(row => row.length)) : 71;
    const halfHeight = craft ? Math.ceil(craft[3].length/2) + 1 : 44;
    const canvas = document.createElement('canvas');
    const width = canvas.width = radius*2 + 1;
    canvas.height = halfHeight*2 + 1;
    const ctx = canvas.getContext('2d');
    const frame = ctx.createImageData(width,canvas.height);
    const pixels = new Uint32Array(frame.data.buffer);
    function paint(x, y, color) {
      if (x < 0) return;
      const origin = (y + halfHeight) * width + radius;
      pixels[origin - x] = pixels[origin + x] = rgba.get(color);
    }
    if (craft) {
      const [hull, trim, glass, rows] = craft;
      const tones = [...hull, ...trim, ...glass, ...metal];
      const keys = 'abcdeijklm12345ABCDE';
      const palette = Object.fromEntries(tones.map((tone,i) => [keys[i],tone]));
      if (kind === 'player') {
        palette.m = amber[3];
        palette.f = amber[2];
      }
      palette['*'] = tick & 1 ? trim[4] : glass[3];
      const upright = kind === 'player' || kind === 'wing';
      rows.forEach((row, i) => {
        for (let x = 0; x < row.length; x++) {
          const y = i - Math.floor(rows.length/2);
          const glyph = row[x];
          if (glyph === '.') continue;
          if (glyph === '~') {
            const edge = upright ? rows.length - 1 - i : i;
            if (edge >= (tick & 1)) paint(x, y, glass[Math.min(4, 1 + edge + (tick >> 1))]);
          } else paint(x, y, palette[glyph]);
        }
      });
    } else {
      capital(Number(kind.slice(-1)), paint, tick);
    }

    // One ink pixel around the silhouette keeps projectiles readable over land.
    const mask = pixels.slice();
    const outline = rgba.get(ink);
    for (let i=0; i<mask.length; i++) {
      if (!mask[i]) continue;
      for (let j=i-width; j<=i+width; j+=width) {
        pixels[j-1] ||= outline;
        pixels[j] ||= outline;
        pixels[j+1] ||= outline;
      }
    }
    ctx.putImageData(frame, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    if (flash) {
      ctx.fillStyle = '#fff4dbbd';
      ctx.fillRect(0,0,width,canvas.height);
    }
    if (!bank) return canvas;
    // Foreshorten only the receding wing, keeping the nose at the hit centre.
    ctx.fillStyle = '#16206066';
    ctx.fillRect(bank < 0 ? 0 : radius+1, 0, radius,canvas.height);
    const turn = document.createElement('canvas');
    turn.width = width;
    turn.height = canvas.height;
    const out = turn.getContext('2d');
    out.imageSmoothingEnabled = false;
    const near = bank < 0 ? radius : 0;
    out.drawImage(canvas,near,0,radius+1,canvas.height, near,0,radius+1,canvas.height);
    const far = bank < 0 ? 0 : radius+1;
    const span = Math.round(radius * .72);
    out.drawImage(canvas,far,0,radius,canvas.height, bank < 0 ? radius-span : far,0,span,canvas.height);
    return turn;
  }

  function draw(ctx, kind, x, y, time, bank = 0, flash = false) {
    const tick = flash ? 0 : Math.floor(time*12) & 3;
    const lean = ships[kind] && Math.abs(bank) > .3 ? Math.sign(bank) : 0;
    const key = kind + ':' + tick + ':' + lean + ':' + Number(!!flash);
    if (!frames.has(key)) frames.set(key, bake(kind, tick, lean, flash));
    const frame = frames.get(key);
    ctx.drawImage(frame, Math.round(x) - (frame.width >> 1), Math.round(y) - (frame.height >> 1));
  }

  window.PulseSprites = { draw };
})();
