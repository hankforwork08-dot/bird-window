/**
 * 鳥類外觀設定
 * ------------------------------------------------------------------
 * 只描述「長什麼樣」：體型比例與羽色。由 model.js 讀取後生成 3D 模型。
 *
 * 羽色函式的座標
 *   body(t,a)    t 0 尾端 → 1 胸前；a 0 背 → 1 腹
 *   head(x,y,z)  頭部單位球方向；x 取絕對值（左右對稱）、y 上、z 前
 *   neck(v,a)    v 0 接身體 → 1 接頭；a 0 後頸 → 1 喉
 *   wing(u,v)    u 0 肩 → 1 翼尖；v 0 上緣 → 1 下緣
 */
export const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
export const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const H = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j);
  return (H(i, j) * (1 - u) + H(i + 1, j) * u) * (1 - v) + (H(i, j + 1) * (1 - u) + H(i + 1, j + 1) * u) * v;
};
/** 橢圓形色塊遮罩：中心 1、邊緣外 0 */
export const spot = (x, y, cx, cy, rx, ry, soft = .35) => 1 - ss(1 - soft, 1 + soft, Math.hypot((x - cx) / rx, (y - cy) / ry));
/** 羽毛鱗片：回傳 0(中央)–1(邊緣) */
export const scale = (p, q, n, m) => {
  const row = Math.floor(q * m), f = q * m - row, x = p * n + (row % 2) * .5;
  const cx = x - Math.floor(x) - .5; return ss(.62, .95, Math.hypot(cx * 1.5, f - .12));
};
/** 背腹雙色身體 */
export const duo = (back, belly, line = .5, soft = .14, extra) => {
  back = hex(back); belly = hex(belly);
  return (t, a) => { const c = mix(back, belly, ss(line - soft, line + soft, a + (noise(t * 22, a * 9) - .5) * .1)); return extra ? extra(c, t, a) : c; };
};
export const flat = h => { h = hex(h); return () => h; };
export const wingOf = (cov, prim, edge, extra) => {
  cov = hex(cov); prim = hex(prim); edge = hex(edge);
  return (u, v) => {
    let c = mix(cov, prim, ss(.42, .6, u));
    if (u < .5) c = mix(c, edge, scale(v, u, 5, 9) * .45);
    else { const f = (v * 7 + u * 1.2) % 1; c = mix(c, edge, ss(.78, .95, f) * .75); }
    return extra ? extra(c, u, v) : c;
  };
};
export const band = (u, c, w = .035) => 1 - ss(w * .6, w, Math.abs(u - c));
export const W = [1, 1, 1], K = hex(0x15140f);

export const LOOKS = {
  sparrow: {
    R: .335, hr: .265, neck: .1, lean: .35, pitch: 26, tail: { len: .42, w: .085, n: 6, spread: .2, shape: 'notch', col: 0x6b4d35 },
    leg: .17, legCol: 0xc08a72, bill: { len: .15, w: .062, h: .066, col: 0x24201c, curve: .02 },
    body: duo(0x9a6a42, 0xe6ddcd, .47, .1, (c, t, a) => {
      if (a < .4) c = mix(c, hex(0x2e2018), ss(.62, .8, Math.sin(a * 62) * .5 + .5) * ss(.35, .5, t) * (1 - ss(.86, .97, t)) * .85);
      return mix(c, hex(0xb99c7a), spot(t, a, .45, .6, .35, .13) * .6);
    }),
    neck_: (v, a) => a < .3 ? hex(0x9a6a42) : a < .72 ? hex(0xf0e9dc) : mix(hex(0xd8cdbb), K, ss(.45, .7, v)),
    head: (x, y, z) => {
      let c = hex(0xf5f0e6);
      c = mix(c, hex(0x7d4427), ss(.2, .3, y + (z < 0 ? .12 * -z : -.02)));
      c = mix(c, K, spot(z, y, -.06, -.24, .25, .22));
      c = mix(c, K, (1 - ss(.1, .2, Math.abs(y - .12))) * ss(.52, .66, z));
      return mix(c, K, ss(.26, .4, z) * ss(.24, .36, -y) * (1 - ss(.36, .52, x)));
    },
    wing: wingOf(0x8d5a36, 0x4a3526, 0xcaa77c, (c, u, v) => mix(c, hex(0xf3ebdc), Math.max(band(u, .3), band(u, .44, .025)))),
    fly: { cov: 0x8d5a36, sec: 0x5b412e, prim: 0x4a3526 },
  },
  whiteeye: {
    R: .315, hr: .262, neck: .09, lean: .4, pitch: 22, tail: { len: .4, w: .07, n: 6, spread: .16, shape: 'notch', col: 0x6f7f34 },
    leg: .15, legCol: 0x6f7680, bill: { len: .17, w: .036, h: .036, col: 0x30322f, curve: .05 }, eyeRing: [0xffffff, 1.62],
    body: duo(0x92a83a, 0xe9e8df, .5, .12, (c, t, a) => mix(c, hex(0xf0d53a), ss(.82, .95, t) * ss(.5, .7, a) + spot(t, a, .1, 1, .16, .4) * .8)),
    neck_: (v, a) => mix(hex(0x98ae3c), hex(0xf3d73c), ss(.45, .62, a)),
    head: (x, y, z) => {
      let c = mix(hex(0xf5da3e), hex(0x9bb13c), ss(-.2, .06, y + -z * .22));
      c = mix(c, hex(0xc9cc3c), ss(.6, .85, z) * .6);
      return mix(c, K, spot(z, y, .82, .06, .15, .07) * .8);
    },
    wing: wingOf(0x8da23a, 0x5c652f, 0xb9c95c), fly: { cov: 0x8da23a, sec: 0x6c7a33, prim: 0x555c30 },
  },
  bulbul: {
    R: .295, hr: .235, neck: .14, lean: .28, pitch: 40, tail: { len: .62, w: .085, n: 6, spread: .2, shape: 'notch', col: 0x6c7347 },
    leg: .16, legCol: 0x26241f, bill: { len: .19, w: .045, h: .048, col: 0x1b1a18, curve: .05 }, crest: { type: 'puff', col: 0xffffff, z: -.45 },
    body: duo(0x868c76, 0xf2f0e8, .5, .12, (c, t, a) => mix(c, hex(0xb9b5a6), ss(.68, .84, t) * ss(.45, .7, a) * .8)),
    neck_: (v, a) => mix(hex(0x868c76), hex(0xf5f3ec), ss(.5, .62, a)),
    head: (x, y, z) => {
      let c = hex(0x1c1b19);
      c = mix(c, hex(0xf8f6f0), ss(-.02, .1, y) * ss(.08, .2, -z + (y - .2) * .1) * (1 - ss(.985, 1, y)));
      c = mix(c, hex(0xf8f6f0), ss(.3, .42, -y) * ss(-.3, .1, z));
      c = mix(c, hex(0x868c76), ss(.35, .6, -z) * ss(.12, .28, -y));
      return mix(c, hex(0xe9e6dc), spot(z, y, .05, -.12, .13, .1));
    },
    wing: wingOf(0x868b63, 0x6b7040, 0xb3b75c), fly: { cov: 0x868b63, sec: 0x7b8145, prim: 0x5f6340 },
  },
  blackbulbul: {
    R: .285, hr: .225, neck: .14, lean: .3, pitch: 36, tail: { len: .72, w: .09, n: 6, spread: .24, shape: 'notch', col: 0x1d1e22 },
    leg: .14, legCol: 0xd8322a, bill: { len: .24, w: .045, h: .046, col: 0xe03a2c, curve: .05 }, crest: { type: 'shag', col: 0x1a1b1f, z: -.15 },
    gloss: .55, body: duo(0x202126, 0x35363b, .6, .3, (c, t, a) => mix(c, hex(0x54565c), scale(a * 2, t, 7, 14) * .4)),
    neck_: flat(0x1e1f23), head: flat(0x1b1c20),
    wing: wingOf(0x24252a, 0x2b2d32, 0x81848b), fly: { cov: 0x24252a, sec: 0x33353b, prim: 0x202126 },
  },
  myna: {
    R: .315, hr: .235, neck: .16, lean: .22, pitch: 34, groundPitch: 28, tail: { len: .42, w: .095, n: 6, spread: .22, shape: 'square', col: 0x17181b, tip: 0xf4f1e6 },
    leg: .27, legCol: 0xd9a23a, bill: { len: .24, w: .046, h: .055, col: 0xefe6c6, curve: .03 }, crest: { type: 'front', col: 0x131417, z: .6 },
    iris: 0xe08a2a, gloss: .5,
    body: duo(0x1a1b1f, 0x292a2e, .7, .3, (c, t, a) => mix(c, W, spot(t, a, .06, 1, .1, .3) * scale(a * 2, t, 8, 18) * .9)),
    neck_: flat(0x17181b), head: flat(0x141518),
    wing: wingOf(0x1d1e22, 0x17181b, 0x3a3b41, (c, u, v) => mix(c, hex(0xf6f3ea), spot(u, v, .56, .84, .1, .22))),
    fly: { cov: 0x1d1e22, sec: 0x1d1e22, prim: 0x17181b, patch: 0xffffff },
  },
  redcollareddove: {
    R: .315, hr: .195, neck: .17, lean: .3, pitch: 20, groundPitch: 14, tail: { len: .56, w: .1, n: 7, spread: .16, shape: 'round', col: 0x70686a, tip: 0xeceae6 },
    leg: .12, legCol: 0x5a3b3c, bill: { len: .15, w: .034, h: .034, col: 0x1f1c1c, curve: .03 },
    body: duo(0xa8505a, 0xc98a90, .6, .25, (c, t, a) => mix(mix(c, hex(0x86878f), (1 - ss(.16, .3, t)) * (1 - ss(.4, .6, a))), hex(0xe9e4e2), (1 - ss(.1, .24, t)) * ss(.6, .8, a))),
    neck_: (v, a) => { const c = mix(hex(0xb86a74), hex(0x9aa0ae), ss(.55, .9, v)); return a < .52 && Math.abs(v - .46) < .14 ? hex(0x141416) : c; },
    head: (x, y) => mix(hex(0xb4b6c0), hex(0x8d94a5), ss(-.3, .4, y)),
    wing: wingOf(0xa04a52, 0x3c3638, 0xc07a7c), fly: { cov: 0xa04a52, sec: 0x6a6468, prim: 0x383336 },
    female: {
      body: duo(0x9a8270, 0xc9b6a6, .6, .25, (c, t, a) => mix(c, hex(0x8a8583), (1 - ss(.16, .3, t)) * (1 - ss(.4, .6, a)))),
      neck_: (v, a) => a < .52 && Math.abs(v - .46) < .14 ? hex(0x1a1818) : hex(0xb8a496), head: (x, y) => mix(hex(0xc4b4a8), hex(0xa6978c), ss(-.3, .4, y)),
      wing: wingOf(0x907663, 0x3f3833, 0xb39c88), fly: { cov: 0x907663, sec: 0x6d625a, prim: 0x3b3531 },
    },
  },
  spotteddove: {
    R: .295, hr: .178, neck: .22, lean: .3, pitch: 20, groundPitch: 14, tail: { len: .82, w: .1, n: 8, spread: .15, shape: 'grad', col: 0x6a5c50, tip: 0xf1eee8 },
    leg: .12, legCol: 0xc0454a, bill: { len: .15, w: .03, h: .031, col: 0x2a2526, curve: .03 },
    body: duo(0x907a66, 0xc79f97, .52, .14, (c, t, a) => {
      if (a < .5) c = mix(c, hex(0xb59d85), scale(a * 2, t, 5, 12) * .55);
      return mix(c, hex(0xd8d0c8), (1 - ss(.1, .28, t)) * ss(.6, .85, a));
    }),
    neck_: (v, a) => {
      if (a < .62) { // 珍珠頸斑：黑底白點
        const p = a * 11, q = v * 5.4, r = Math.floor(q), d = Math.hypot(p + (r % 2) * .5 - Math.floor(p + (r % 2) * .5) - .5, q - r - .5);
        return mix(hex(0x1b1a1c), hex(0xfbfaf6), 1 - ss(.24, .34, d));
      }
      return hex(0xcda29a);
    },
    head: (x, y, z) => mix(hex(0xcbb0ab), hex(0xa7a3a8), ss(0, .5, y + z * .2)),
    wing: wingOf(0x8d7661, 0x4c433d, 0xc3aa8f, (c, u, v) => u < .45 ? mix(c, hex(0x4a3d33), spot(v * 5 % 1, u * 9 % 1, .5, .45, .22, .3) * .6) : c),
    fly: { cov: 0x8d7661, sec: 0x6e6057, prim: 0x4a413b },
  },
  treepie: {
    R: .27, hr: .21, neck: .14, lean: .3, pitch: 34, tail: { len: 1.28, w: .1, n: 8, spread: .13, shape: 'grad', col: 0x18181b, base: 0x8d8f93 },
    leg: .16, legCol: 0x26241f, bill: { len: .22, w: .055, h: .075, col: 0x1a1918, curve: .08 },
    body: duo(0x8c6b50, 0xa9a29a, .5, .15, (c, t, a) => {
      c = mix(c, hex(0xe6e3dd), (1 - ss(.16, .26, t)) * (1 - ss(.4, .6, a)));
      return mix(c, hex(0xa3582e), (1 - ss(.1, .24, t)) * ss(.62, .8, a));
    }),
    neck_: (v, a) => mix(hex(0xa3a5a8), hex(0x6e5a4b), ss(.5, .7, a)),
    head: (x, y, z) => mix(mix(hex(0xa9adb2), hex(0x5a483b), ss(.1, .4, -y)), hex(0x17161a), ss(.12, .34, z + y * .12 - Math.max(0, -y) * .2)),
    wing: wingOf(0x1c1c20, 0x141417, 0x33343a, (c, u, v) => mix(c, W, spot(u, v, .56, .72, .055, .17))),
    fly: { cov: 0x1c1c20, sec: 0x18181b, prim: 0x141417, patch: 0xffffff },
  },
  barbet: {
    R: .335, hr: .285, neck: .08, lean: .32, pitch: 44, tail: { len: .38, w: .09, n: 6, spread: .16, shape: 'round', col: 0x2f8a55 },
    leg: .1, legCol: 0x6d7a70, bill: { len: .24, w: .085, h: .095, col: 0x22252a, curve: .06 }, bristle: true,
    body: duo(0x2f8f3c, 0x8cc354, .52, .2, (c, t, a) => {
      c = mix(c, hex(0xc3dd6a), scale(a * 2, t, 7, 14) * .18);
      return mix(c, hex(0xd3322b), spot(t, a, .97, .8, .07, .3));
    }),
    neck_: (v, a) => a < .5 ? hex(0x3a9a48) : v < .4 ? hex(0xd3322b) : hex(0x2d84c4),
    head: (x, y, z) => {
      let c = hex(0x3c9d46);
      c = mix(c, hex(0x2f86c8), spot(z, y, .05, -.2, .5, .32));                 // 藍頰
      c = mix(c, hex(0xf2c62c), ss(.24, .4, z) * ss(.18, .3, -y));             // 黃喉
      c = mix(c, hex(0x2a7fc0), ss(.55, .7, y) * (1 - ss(.35, .55, z)) * ss(-.65, -.4, z)); // 藍頂
      c = mix(c, hex(0xf0bd2c), ss(.42, .56, y) * ss(.34, .5, z));             // 黃額
      c = mix(c, hex(0x141414), (1 - ss(.06, .11, Math.abs(y - .4))) * ss(-.15, .05, z)); // 黑眉
      return mix(c, hex(0xd42d26), spot(z, y, .88, .08, .13, .16));           // 紅眼先
    },
    wing: wingOf(0x2c8b3c, 0x236f4a, 0x73b958), fly: { cov: 0x2c8b3c, sec: 0x277a45, prim: 0x24463a },
  },
  nightheron: {
    R: .285, hr: .15, neck: .4, neckR: .52, lean: .42, pitch: 34, groundPitch: 28, tail: { len: .26, w: .1, n: 6, spread: .16, shape: 'round', col: 0x4d2f24 },
    leg: .34, legCol: 0x7c8456, legR: 1.35, bill: { len: .25, w: .042, h: .05, col: 0x4c4c44, curve: .03 }, iris: 0xe9c531, crest: { type: 'back', col: 0x17161a, z: -.6 },
    body: duo(0x7c4329, 0xd8b48a, .62, .12, (c, t, a) => {
      if (a > .5) return mix(c, hex(0x4a2a1c), ss(.55, .8, Math.sin(a * 46 + noise(t * 9, a * 5) * 3) * .5 + .5) * .7);
      return mix(c, hex(0x3f2318), noise(t * 40, a * 60) * .45);
    }),
    neck_: (v, a) => {
      const c = mix(hex(0xa9562f), hex(0xe6c39a), ss(.62, .84, a));
      return a > .74 ? mix(c, hex(0x3a2118), ss(.1, .5, Math.sin(a * 60 + Math.sin(v * 22) * .5)) * .75) : c;
    },
    head: (x, y, z) => {
      let c = mix(hex(0xb4603a), hex(0xeed6b4), ss(.35, .6, -y));
      c = mix(c, hex(0x18171b), ss(.3, .42, y + -z * .15));
      return mix(c, hex(0x86a9a8), spot(z, y, .82, .05, .26, .15));
    },
    wing: wingOf(0x743d25, 0x3a2a26, 0xa2643f, (c, u, v) => mix(c, hex(0x2d1a13), noise(u * 60, v * 26) * .5)),
    fly: { cov: 0x743d25, sec: 0x4a332b, prim: 0x2b2424 },
  },
  woodpecker: {
    R: .28, hr: .235, neck: .1, lean: .15, pitch: 62, tail: { len: .42, w: .07, n: 6, spread: .1, shape: 'point', col: 0x1d1a18 },
    leg: .08, legCol: 0x5d5a50, bill: { len: .26, w: .042, h: .042, col: 0x4c4a48, curve: 0 }, iris: 0x7a4a34,
    body: duo(0x1f1c1a, 0xe5d9c4, .48, .06, (c, t, a) => {
      if (a < .47) return mix(c, hex(0xf6f2ea), ss(.5, .72, Math.sin(t * 62) * .5 + .5) * ss(.14, .22, t));
      return mix(c, hex(0x4a3a2e), ss(.6, .82, Math.sin(a * 58) * .5 + .5) * ss(.4, .6, noise(t * 18, a * 30)) * .8);
    }),
    neck_: (v, a) => a < .42 ? hex(0x2b2624) : a < .55 ? hex(0xf2ece0) : hex(0xe9dfce),
    head: (x, y, z) => {
      let c = hex(0xf3ede1);
      c = mix(c, hex(0x7d7c7c), ss(.5, .6, y));
      c = mix(c, hex(0x4b382e), (1 - ss(.14, .22, Math.abs(y - .04))) * (1 - ss(.45, .6, z)));
      return c;
    },
    maleHead: (c, x, y, z) => mix(c, hex(0xd8261f), spot(z, y, -.42, .52, .2, .11) * ss(.3, .5, x)),
    wing: wingOf(0x211d1b, 0x1c1917, 0x2c2724, (c, u, v) => mix(c, hex(0xf5f0e6), ss(.55, .75, Math.sin(u * 48) * .5 + .5) * ss(.1, .2, u) * ss(.12, .2, Math.abs((v * 4) % 1 - .5) + .1))),
    fly: { cov: 0x211d1b, sec: 0x2a2522, prim: 0x1c1917, bars: 0xf5f0e6 },
  },
  munia: {
    R: .335, hr: .27, neck: .08, lean: .32, pitch: 30, tail: { len: .38, w: .075, n: 6, spread: .12, shape: 'point', col: 0x7d5a38 },
    leg: .13, legCol: 0x7c8088, bill: { len: .17, w: .088, h: .1, col: 0x3b3e44, curve: .01 },
    body: duo(0x83522f, 0xf4efe4, .46, .07, (c, t, a) => {
      if (a > .44) return mix(c, hex(0x5c3a24), scale(a * 2, t, 9, 13) * ss(.12, .3, t) * (1 - ss(.98, 1.02, a + (.5 - t) * .5)));
      return mix(c, hex(0xa87449), noise(t * 6, a * 60) * .4);
    }),
    neck_: (v, a) => mix(hex(0x83522f), hex(0x5e2f1b), ss(.45, .6, a)),
    head: (x, y, z) => mix(hex(0x7d4a2a), hex(0x54271a), ss(-.1, .5, z + -y * .4)),
    wing: wingOf(0x7f4e2d, 0x5d3a24, 0xa87449), fly: { cov: 0x7f4e2d, sec: 0x6a4329, prim: 0x553522 },
  },
  drongo: {
    R: .26, hr: .21, neck: .13, lean: .2, pitch: 54, tail: { len: .98, w: .1, n: 8, spread: .06, shape: 'fork', col: 0x15171d },
    leg: .1, legCol: 0x1b1a1a, bill: { len: .21, w: .056, h: .056, col: 0x131313, curve: .07 }, gloss: .32, iris: 0x4a1a14,
    body: duo(0x181b24, 0x20232c, .6, .3, (c, t, a) => mix(c, hex(0x3b4a6b), scale(a * 2, t, 8, 15) * .35)),
    neck_: flat(0x181b24), head: (x, y, z) => mix(hex(0x171a22), hex(0x2a3450), ss(.3, .9, y) * .5),
    wing: wingOf(0x1a1d26, 0x17191f, 0x39435c), fly: { cov: 0x1a1d26, sec: 0x20232b, prim: 0x17191f },
  },
  goshawk: {
    R: .285, hr: .19, neck: .13, lean: .15, pitch: 60, tail: { len: .74, w: .115, n: 8, spread: .2, shape: 'round', col: 0x7a675a, bars: 0x2f2620 },
    leg: .14, legCol: 0xe0b32e, legR: 1.6, bill: { len: .1, w: .056, h: .07, col: 0x2a2b2e, curve: .085, cere: 0xb9c25a }, iris: 0xf0a81e, crest: { type: 'back', col: 0x55504f, z: -.7 },
    vent: 0xffffff, brow: true, frontal: .2,
    body: duo(0x6d5648, 0xf6f1e8, .47, .05, (c, t, a) => {
      if (a < .47) return mix(c, hex(0x8d7362), scale(a * 2, t, 5, 11) * .4);
      const chest = ss(.66, .76, t), st = ss(.55, .8, Math.sin(a * 52 + noise(t * 8, a * 8) * 2) * .5 + .5), br = ss(.5, .72, Math.sin(t * 74) * .5 + .5);
      return mix(c, hex(0x9a5a38), (chest * st + (1 - chest) * br) * ss(.24, .32, t) * .9);
    }),
    neck_: (v, a) => a > .94 ? hex(0x3a302b) : a > .6 ? hex(0xf7f3ea) : hex(0x6a5e59),
    head: (x, y, z) => {
      let c = mix(hex(0xf5f1ea), hex(0x77706f), ss(-.32, -.12, y - Math.max(0, z) * .1));
      return mix(c, hex(0x35302e), (1 - ss(.05, .1, x)) * ss(.3, .5, -y));
    },
    wing: wingOf(0x68523f, 0x493a31, 0x94796a), fly: { cov: 0x6b5445, sec: 0xb7a694, prim: 0xc9baa8, bars: 0x4a3a30, broad: 1.35, finger: true },
  },
  brownshrike: {
    R: .295, hr: .255, neck: .1, lean: .22, pitch: 48, tail: { len: .66, w: .07, n: 6, spread: .12, shape: 'round', col: 0xa2532c },
    leg: .16, legCol: 0x3a3a40, bill: { len: .16, w: .062, h: .076, col: 0x232326, curve: .1 },
    body: duo(0x957260, 0xfaf3e6, .5, .1, (c, t, a) => mix(mix(c, hex(0xe9b478), spot(t, a, .55, .62, .4, .22) * .8), hex(0xb0603a), (1 - ss(.12, .26, t)) * (1 - ss(.4, .6, a)))),
    neck_: (v, a) => mix(hex(0x95786a), hex(0xfcf8ef), ss(.48, .62, a)),
    head: (x, y, z) => {
      let c = mix(hex(0xfcf8ef), hex(0x9b8c86), ss(.28, .38, y));
      c = mix(c, W, (1 - ss(.03, .07, Math.abs(y - .32))) * ss(-.3, .1, z));
      return mix(c, hex(0x17130f), (1 - ss(.13, .19, Math.abs(y - .1))) * ss(-.55, -.3, z));
    },
    wing: wingOf(0x7d5c48, 0x4b382d, 0xc09c80), fly: { cov: 0x7d5c48, sec: 0x614a3c, prim: 0x4b382d },
    female: { body: duo(0x957260, 0xf6ecdb, .5, .1, (c, t, a) => a > .5 ? mix(mix(c, hex(0xe6b985), .4 * spot(t, a, .55, .62, .4, .22)), hex(0x7a5a44), scale(a * 2, t, 9, 14) * .4 * ss(.4, .6, t)) : c) },
  },
  longtailedshrike: {
    R: .28, hr: .235, neck: .1, lean: .22, pitch: 46, tail: { len: .98, w: .075, n: 8, spread: .1, shape: 'grad', col: 0x1b1918, outer: 0xb9713a },
    leg: .15, legCol: 0x232327, bill: { len: .17, w: .066, h: .084, col: 0x1b1b1d, curve: .12 },
    body: duo(0xc06a2e, 0xfbf5ea, .52, .12, (c, t, a) => {
      c = mix(c, hex(0x9da1a6), ss(.72, .92, t) * (1 - ss(.36, .5, a)));
      return mix(c, hex(0xd98645), spot(t, a, .4, .64, .4, .2) * .8);
    }),
    neck_: (v, a) => mix(hex(0xa3a7ac), hex(0xffffff), ss(.48, .62, a)),
    head: (x, y, z) => {
      let c = mix(W, hex(0xa6abb1), ss(.18, .3, y));
      c = mix(c, hex(0x121114), (1 - ss(.17, .24, Math.abs(y - .1))) * ss(-.6, -.35, z));
      return mix(c, hex(0x121114), ss(.55, .68, z) * ss(-.12, 0, y) * (1 - ss(.72, .82, y)));
    },
    wing: wingOf(0x29262a, 0x18171a, 0x8c6a4e, (c, u, v) => mix(c, W, spot(u, v, .57, .6, .05, .16))),
    fly: { cov: 0x29262a, sec: 0x211f22, prim: 0x18171a, patch: 0xffffff },
  },
  thrush: {
    R: .315, hr: .22, neck: .13, lean: .3, pitch: 34, groundPitch: 32, tail: { len: .5, w: .085, n: 6, spread: .16, shape: 'square', col: 0x5a4a3c },
    leg: .25, legCol: 0xcf9d62, bill: { len: .2, w: .045, h: .045, col: 0x4a4136, lower: 0xe0b04a, curve: .04 },
    body: duo(0x7d6447, 0xd97a35, .47, .1, (c, t, a) => mix(c, hex(0xfbf6ec), Math.max(spot(t, a, .34, 1, .34, .2), (1 - ss(.08, .22, t)) * ss(.6, .8, a)))),
    neck_: (v, a) => mix(hex(0x6e5a45), mix(hex(0xd97a35), hex(0x5e4e40), ss(.4, .9, v)), ss(.45, .62, a)),
    head: (x, y) => mix(hex(0x554639), hex(0x6d5a48), ss(-.3, .4, y)),
    wing: wingOf(0x78603f, 0x574633, 0x9a8060), fly: { cov: 0x78603f, sec: 0x665239, prim: 0x4f402f },
    female: {
      body: duo(0x84704f, 0xd89a62, .47, .1, (c, t, a) => mix(c, hex(0xfaf5ea), Math.max(spot(t, a, .34, 1, .38, .26), (1 - ss(.08, .22, t)) * ss(.6, .8, a)))),
      neck_: (v, a) => mix(hex(0x84704f), a > .8 ? hex(0xefe5d2) : hex(0xcf9c6c), ss(.45, .62, a)),
      head: (x, y, z) => mix(mix(hex(0xb09a7e), hex(0x857052), ss(-.3, .1, y)), hex(0xefe5d2), ss(.55, .7, -y) * ss(-.1, .2, z)),
    },
  },
  scopsowl: {
    R: .325, hr: .31, neck: .06, lean: .06, pitch: 72, tail: { len: .3, w: .09, n: 6, spread: .16, shape: 'round', col: 0x7a624b, bars: 0x453527 },
    leg: .06, legCol: 0xd9c4a4, legR: 2, bill: { len: .1, w: .05, h: .07, col: 0x9a917c, curve: .08, down: .5 }, iris: 0xd6552a, eyeR: 1.6, frontal: 1, crest: { type: 'ears', col: 0x6e5641 },
    body: duo(0x7c644c, 0xd9c6a6, .52, .14, (c, t, a) => {
      c = mix(c, hex(0x4e3c2c), noise(t * 44, a * 34) * .45);
      return mix(c, hex(0x2f2219), ss(.72, .9, Math.sin(a * 44) * .5 + .5) * ss(.42, .62, noise(t * 14, a * 20)) * .85);
    }),
    neck_: flat(0xd6c09a),
    head: (x, y, z) => {
      let c = mix(hex(0x7e664d), hex(0x46362a), noise(x * 18 + 9, y * 18 + z * 14 + 40) * .7);
      c = mix(c, hex(0xd9c39c), ss(.52, .7, -z) * (1 - ss(.2, .45, Math.abs(y + .15))));       // 淡色領斑
      const d = Math.hypot(x - .42, (y - .02) * .95), face = ss(.12, .3, z) * (1 - ss(.5, .56, d));
      c = mix(c, mix(hex(0xd8c6a8), hex(0xa8906f), ss(.2, .5, d)), face);
      c = mix(c, hex(0x35281e), (1 - ss(.03, .07, Math.abs(d - .56))) * ss(.1, .3, z));
      return mix(c, hex(0xeadcc2), ss(.55, .75, z) * (1 - ss(.08, .2, Math.abs(x - Math.max(0, y) * .55))));
    },
    wing: wingOf(0x7a6249, 0x5b4735, 0xa88d6c, (c, u, v) => mix(mix(c, hex(0x3b2c20), noise(u * 40, v * 26) * .6), hex(0xefe0c2), spot(u * 7 % 1, v, .5, .1, .3, .08))),
    fly: { cov: 0x7a6249, sec: 0x6e5842, prim: 0x5b4735, bars: 0xc9b08a, broad: 1.2 },
  },
  mallard: {
    R: .285, hr: .175, neck: .24, neckR: .5, lean: .22, pitch: 6, tail: { len: .22, w: .09, n: 6, spread: .16, shape: 'point', col: 0xe5e2da }, curl: true,
    leg: .1, legCol: 0xe8792a, legR: 1.7, web: true, bill: { len: .26, w: .075, h: .05, col: 0xd9c33c, curve: -.04, duck: true }, gloss: .55,
    body: (t, a) => {
      let c = mix(hex(0x8a7d70), hex(0xcfccc4), ss(.25, .45, a)); c = mix(c, hex(0x9c9992), noise(t * 90, a * 14) * .4);
      c = mix(c, hex(0x5a3022), ss(.74, .8, t + a * .04)); return mix(c, hex(0x17191a), 1 - ss(.1, .15, t));
    },
    neck_: (v, a) => v < .16 ? hex(0x5a3022) : v < .32 ? hex(0xfaf8f2) : mix(hex(0x0f5a3c), hex(0x178a58), ss(.3, .7, a)),
    head: (x, y, z) => mix(hex(0x0e5a3e), hex(0x1f9a5e), ss(-.4, .6, y + noise(x * 3, z * 3) * .4)),
    wing: wingOf(0xa09a92, 0x6b625a, 0xc4bfb6, (c, u, v) => mix(mix(c, W, spot(u, v, .6, .78, .15, .17)), hex(0x3a55b8), spot(u, v, .6, .78, .11, .11))),
    fly: { cov: 0x958d85, sec: 0x3f58b0, prim: 0x6b625a },
    female: {
      curl: false, tail: { len: .22, w: .09, n: 6, spread: .16, shape: 'point', col: 0xb99c74 },
      bill: { len: .26, w: .075, h: .05, col: 0xc9763a, curve: -.04, duck: true }, gloss: .8,
      body: duo(0x7a5c3f, 0xc9aa80, .6, .2, (c, t, a) => mix(c, hex(0x3d2c1e), (1 - scale(a * 2, t, 6, 11)) * .6)),
      neck_: (v, a) => mix(hex(0xb4956c), hex(0x5a4430), noise(v * 24, a * 40) * .6),
      head: (x, y, z) => { let c = mix(hex(0xcdb18a), hex(0x4c3827), ss(.42, .55, y)); return mix(c, hex(0x3d2c20), (1 - ss(.06, .12, Math.abs(y - .1)))); },
      wing: wingOf(0x7f6144, 0x5a4633, 0xc7a97f, (c, u, v) => mix(mix(c, W, spot(u, v, .6, .78, .15, .17)), hex(0x3a55b8), spot(u, v, .6, .78, .11, .11))),
      fly: { cov: 0x7f6144, sec: 0x3f58b0, prim: 0x5a4633 },
    },
  },

  /* ================= 溪流 ================= */
  swift: {
    R: .23, hr: .2, neck: .04, lean: .5, pitch: 8, tail: { len: .34, w: .08, n: 6, spread: .07, shape: 'fork', col: 0x211d1c }, long: 1.15,
    leg: .03, legCol: 0x2a2522, bill: { len: .06, w: .05, h: .03, col: 0x191716, curve: .03 },
    body: (t, a) => mix(hex(0x2a2523), hex(0xf4f1ea), 1 - ss(.05, .08, Math.abs(t - .2) - .02)),
    neck_: (v, a) => a > .62 ? hex(0xeeeae2) : hex(0x2a2523), head: (x, y, z) => mix(hex(0x2c2624), hex(0xeeeae2), ss(.35, .5, -y) * ss(-.4, 0, z)),
    wing: wingOf(0x29231f, 0x1f1b19, 0x3f3732), fly: { cov: 0x2c2623, sec: 0x342d2a, prim: 0x211c1a, sickle: true },
  },
  whitewagtail: {
    R: .27, hr: .215, neck: .11, lean: .3, pitch: 18, groundPitch: 14, tail: { len: .95, w: .06, n: 6, spread: .05, shape: 'square', col: 0x17171a, outer: 0xffffff },
    leg: .2, legCol: 0x1c1b1c, bill: { len: .17, w: .032, h: .034, col: 0x1a1a1c, curve: .02 },
    body: duo(0x3a3d43, 0xfbfaf6, .46, .06, (c, t, a) => mix(c, hex(0x17171a), spot(t, a, .9, .86, .12, .28))),
    neck_: (v, a) => a < .42 ? hex(0x1a1a1d) : v < .35 && a > .7 ? hex(0x17171a) : hex(0xfaf9f5),
    head: (x, y, z) => { let c = hex(0xfbfaf6); c = mix(c, hex(0x17171a), ss(.3, .42, y - z * .3) * (1 - ss(.45, .6, z))); c = mix(c, hex(0x17171a), ss(.5, .65, -z)); return mix(c, hex(0x17171a), (1 - ss(.06, .1, Math.abs(y - .13))) * ss(-.7, -.5, z) * (1 - ss(.8, .92, z))); },
    wing: wingOf(0x3a3d43, 0x202125, 0xe9e8e4, (c, u, v) => mix(c, hex(0xffffff), Math.max(band(u, .27), band(u, .42)) * .95)), fly: { cov: 0x4a4d53, sec: 0xc9c9c6, prim: 0x2a2b2f },
    female: { body: duo(0x8d9197, 0xfbfaf6, .46, .06, (c, t, a) => mix(c, hex(0x1f1f22), spot(t, a, .9, .88, .1, .24))) },
  },
  greywagtail: {
    R: .255, hr: .205, neck: .11, lean: .3, pitch: 16, groundPitch: 12, tail: { len: 1.2, w: .058, n: 6, spread: .045, shape: 'square', col: 0x1d1d20, outer: 0xffffff },
    leg: .17, legCol: 0xb58f78, bill: { len: .18, w: .03, h: .032, col: 0x26262a, curve: .02 },
    body: duo(0x7d848b, 0xf6e04e, .47, .07, (c, t, a) => mix(mix(c, hex(0xb9c24a), (1 - ss(.16, .3, t)) * (1 - ss(.35, .5, a))), hex(0xf4d22a), (1 - ss(.1, .3, t)) * ss(.55, .75, a))),
    neck_: (v, a) => a < .5 ? hex(0x7f868d) : mix(hex(0xf6e04e), hex(0xfaf8f2), ss(.35, .6, v)),
    head: (x, y, z) => { let c = mix(hex(0xfaf8f2), hex(0x7f868d), ss(-.16, -.02, y - Math.max(0, z) * .1)); return mix(c, hex(0xffffff), (1 - ss(.03, .07, Math.abs(y - .34))) * ss(-.4, -.1, z)); },
    wing: wingOf(0x3c3d41, 0x1d1d20, 0x9a9da0), fly: { cov: 0x55585d, sec: 0xd6d6d2, prim: 0x222326 },
  },
  kingfisher: {
    R: .31, hr: .275, neck: .06, lean: .2, pitch: 52, tail: { len: .2, w: .08, n: 6, spread: .12, shape: 'round', col: 0x1f6fb0 }, long: 1.35,
    leg: .06, legCol: 0xd9482a, bill: { len: .46, w: .045, h: .058, col: 0x1d1d20, curve: 0 }, gloss: .5,
    body: duo(0x18a0cc, 0xe07a2c, .44, .05, (c, t, a) => a < .2 ? mix(c, hex(0x5fe0ee), ss(.25, .6, t) * (1 - ss(.1, .18, a))) : c),
    neck_: (v, a) => a < .2 ? hex(0x2ac0de) : a < .45 ? hex(0xfaf6ea) : v > .4 && a > .7 ? hex(0xfbf8ee) : hex(0xe07a2c),
    head: (x, y, z) => {
      let c = mix(hex(0x1a7f9c), hex(0x7fe6ea), scale(x * .5 + .5, y * .5 + .5 + z * .2, 13, 13) * .75);
      c = mix(c, hex(0xe07a2c), (1 - ss(.13, .18, Math.abs(y - .1))) * ss(-.42, -.3, z));
      c = mix(c, hex(0xfbf8ee), spot(z, y, -.55, .02, .22, .22)); c = mix(c, hex(0x1f8fb0), spot(z, y, .15, -.3, .5, .13));
      return mix(c, hex(0xfbf8ee), ss(.42, .55, -y) * ss(-.3, 0, z));
    },
    wing: wingOf(0x157a94, 0x135c74, 0x6fe2e6), fly: { cov: 0x1a90ac, sec: 0x17708a, prim: 0x1c4f60 },
    female: { bill: { len: .46, w: .045, h: .058, col: 0x1d1d20, lower: 0xe06a34, curve: 0 } },
  },
  plainprinia: {
    R: .29, hr: .225, neck: .1, lean: .25, pitch: 34, tail: { len: 1.0, w: .055, n: 8, spread: .06, shape: 'grad', col: 0x9a7f5c, tip: 0xeadfc8 },
    leg: .19, legCol: 0xc79a78, bill: { len: .15, w: .034, h: .036, col: 0x3a332c, curve: .03 }, iris: 0xb06a30,
    body: duo(0x9c8462, 0xf0e4c8, .5, .14), neck_: (v, a) => mix(hex(0x9c8462), hex(0xf3e9d2), ss(.45, .62, a)),
    head: (x, y, z) => { let c = mix(hex(0xefe3c8), hex(0x92795a), ss(.2, .36, y)); return mix(c, hex(0xf6edd8), (1 - ss(.05, .1, Math.abs(y - .26))) * ss(-.1, .15, z)); },
    wing: wingOf(0x93795a, 0x7a6146, 0xc9ae82), fly: { cov: 0x93795a, sec: 0x866c4e, prim: 0x705941 },
  },
  yellowprinia: {
    R: .29, hr: .23, neck: .1, lean: .25, pitch: 34, tail: { len: .95, w: .055, n: 8, spread: .06, shape: 'grad', col: 0x8b8a5c },
    leg: .19, legCol: 0xc98f60, bill: { len: .15, w: .034, h: .036, col: 0x232324, curve: .03 }, iris: 0xb85a2a,
    body: duo(0x81864f, 0xf0d95e, .5, .1, (c, t, a) => mix(c, hex(0xfaf5e4), ss(.76, .9, t) * ss(.5, .65, a))),
    neck_: (v, a) => mix(hex(0x7d8573), hex(0xfbf8ec), ss(.45, .6, a)),
    head: (x, y, z) => mix(hex(0xfbf8ec), hex(0x7f8890), ss(-.14, .04, y)),
    wing: wingOf(0x7d824d, 0x6b6e42, 0xa9ac6c), fly: { cov: 0x7d824d, sec: 0x73784a, prim: 0x5f6240 },
  },
  moorhen: {
    R: .31, hr: .17, neck: .2, neckR: .58, lean: .36, pitch: 14, groundPitch: 16, tail: { len: .22, w: .09, n: 6, spread: .16, shape: 'round', col: 0x2a231d }, long: 1.45,
    leg: .24, legCol: 0xa9b43a, legR: 1.5, toe: 1.6, bill: { len: .17, w: .046, h: .06, col: 0xd8261f, tip: 0xf0cf36, tipAt: .5, curve: .03 }, shield: 0xd8261f, vent: 0xffffff, iris: 0x8a2a1e,
    body: duo(0x45392c, 0x3a3f48, .4, .1, (c, t, a) => mix(c, hex(0xffffff), (1 - ss(.018, .034, Math.abs(a - .53 - Math.sin(t * 30) * .006))) * ss(.2, .3, t) * (1 - ss(.7, .8, t)))),
    neck_: flat(0x2b2f37), head: flat(0x22252c),
    wing: (u, v) => mix(mix(hex(0x4e4131), hex(0x3a3026), ss(.4, .7, u)), hex(0xffffff), ss(.86, .93, v) * ss(.1, .2, u) * (1 - ss(.7, .82, u))), fly: { cov: 0x4a3e30, sec: 0x3a3128, prim: 0x2c2722 },
  },
  waterhen: {
    R: .3, hr: .175, neck: .2, neckR: .58, lean: .3, pitch: 20, groundPitch: 20, tail: { len: .22, w: .09, n: 6, spread: .14, shape: 'round', col: 0x34363b }, long: 1.45,
    leg: .32, legCol: 0xc7b13c, legR: 1.4, toe: 1.6, bill: { len: .21, w: .042, h: .056, col: 0xb9bf4a, curve: .03 }, vent: 0xa84a22, iris: 0x7a2c20,
    body: duo(0x3f444b, 0xfbfaf5, .5, .035, (c, t, a) => mix(c, hex(0xb04e24), (1 - ss(.14, .28, t)) * ss(.58, .7, a))),
    neck_: (v, a) => mix(hex(0x3f444b), hex(0xfcfbf7), ss(.38, .45, a)),
    head: (x, y, z) => mix(hex(0xfcfbf7), hex(0x3f444b), ss(.0, .07, y - .34 + Math.max(0, -z - .05) * 1.4 + Math.max(0, z - .5) * .6)),
    wing: wingOf(0x43484f, 0x34373d, 0x5f656d), fly: { cov: 0x43484f, sec: 0x3b3f46, prim: 0x2f3238 },
  },
  littleegret: egret({ cm: 60, neck: .74, leg: .66, bill: { len: .4, w: .032, h: .036, col: 0x18181a, curve: .01 }, legCol: 0x1a1a1b, toeCol: 0xf0cf2e, crest: { type: 'plume', col: 0xffffff, len: .55, tilt: .7 }, lore: 0xd8d27a }),
  greategret: egret({ cm: 90, neck: 1.12, s: .17, leg: .8, long: 2.15, bill: { len: .42, w: .036, h: .044, col: 0xf0b92c, curve: .01 }, legCol: 0x1a1a1b, lore: 0xc9cf6a, gape: true }),
  cattleegret: egret({ cm: 50, R: .265, neck: .42, s: .07, leg: .5, long: 1.55, hr: .165, bill: { len: .27, w: .036, h: .046, col: 0xf0b32c, curve: .02 }, legCol: 0x2c2d2a, lore: 0xe8c04a, buff: 0xe8a04e, crest: { type: 'back', col: 0xe8a04e, z: -.4 } }),
  greyheron: {
    ...egret({ cm: 95, neck: 1.02, s: .15, leg: .78, long: 2.1, bill: { len: .43, w: .038, h: .048, col: 0xe0a93a, curve: .01 }, legCol: 0x7a6a4a, lore: 0xd9c66a, crest: { type: 'plume', col: 0x17181c, len: .55, tilt: .55 } }),
    body: duo(0x8b939c, 0xf2f1ec, .56, .08, (c, t, a) => mix(c, hex(0x1d1f25), spot(t, a, .8, .62, .16, .1))),
    neck_: (v, a) => { const c = mix(hex(0xc9ccd0), hex(0xf7f6f2), ss(.3, .7, a)); return a > .86 && a < .96 ? mix(c, hex(0x2a2c33), ss(.35, .6, Math.sin(v * 95) * .5 + .5) * (1 - ss(.75, .9, v)) * .8) : c; },
    head: (x, y, z) => mix(hex(0xfbfaf6), hex(0x16171b), (1 - ss(.12, .2, Math.abs(y - .42))) * ss(-1, -.95, -Math.abs(z)) * (1 - ss(.3, .5, z)) * ss(.2, .4, x) + ss(.6, .75, -z) * ss(.05, .25, y)),
    wing: wingOf(0x8f979f, 0x4a4f57, 0xb9bfc5, (c, u, v) => mix(c, hex(0x1d1f25), spot(u, v, .06, .7, .1, .3))), fly: { cov: 0x939ba3, sec: 0x5a6068, prim: 0x2c2f35, broad: 1.25, finger: true }, tail: { len: .24, w: .1, n: 6, spread: .16, shape: 'round', col: 0x8b939c }, gloss: .86,
  },
  grebe: {
    R: .34, hr: .185, neck: .16, neckR: .6, lean: .2, pitch: 4, tail: { len: .08, w: .08, n: 5, spread: .3, shape: 'round', col: 0xc9b9a2 }, long: 1.2,
    leg: .06, legCol: 0x4c5a48, bill: { len: .16, w: .04, h: .048, col: 0x1d1c1c, tip: 0xe9e2c0, tipAt: .82, curve: 0 }, iris: 0xe8d48a,
    body: duo(0x4a382b, 0x9a7f66, .55, .2, (c, t, a) => mix(mix(c, hex(0x2c211a), noise(t * 26, a * 40) * .5), hex(0xd6c7ae), (1 - ss(.08, .22, t)) * .8)),
    neck_: (v, a) => mix(hex(0x2c211c), hex(0x9a3f22), ss(.25, .45, a)),
    head: (x, y, z) => { let c = mix(hex(0x9a3f22), hex(0x231c1a), ss(.08, .22, y + z * .1)); c = mix(c, hex(0x231c1a), ss(.5, .65, z) * ss(.05, .2, -y)); return mix(c, hex(0xf0e8b4), spot(z, y, .86, -.12, .16, .13)); },
    wing: wingOf(0x4e3c2f, 0x3b2d24, 0x6d5643), fly: { cov: 0x4e3c2f, sec: 0xd8cfc0, prim: 0x3b2d24 },
  },
  spotbill: {
    R: .285, hr: .175, neck: .24, neckR: .5, lean: .22, pitch: 6, tail: { len: .22, w: .09, n: 6, spread: .16, shape: 'point', col: 0x4a3a2c },
    leg: .1, legCol: 0xe07a2c, legR: 1.7, web: true, bill: { len: .26, w: .075, h: .05, col: 0x1b1b1c, tip: 0xf4c42c, tipAt: .74, curve: -.04, duck: true },
    body: duo(0x574434, 0xb79c7c, .6, .22, (c, t, a) => mix(mix(c, hex(0xd6bf9c), scale(a * 2, t, 6, 11) * .75), hex(0x2a211b), (1 - ss(.08, .2, t)) * .8)),
    neck_: (v, a) => mix(hex(0xd9c9ac), hex(0x8a7256), noise(v * 24, a * 40) * .45),
    head: (x, y, z) => { let c = mix(hex(0xf0e6cf), hex(0x3a2c21), ss(.4, .5, y)); c = mix(c, hex(0x2c211a), (1 - ss(.055, .1, Math.abs(y - .12)))); return mix(c, hex(0x2c211a), (1 - ss(.05, .1, Math.abs(y + .3 + z * .06))) * ss(-.35, .1, z)); },
    wing: wingOf(0x5c4838, 0x3f3128, 0xb99f7e, (c, u, v) => mix(mix(mix(c, hex(0xffffff), spot(u, v, .6, .2, .16, .13)), W, spot(u, v, .6, .8, .13, .15)), hex(0x2f8f6a), spot(u, v, .6, .8, .1, .1))), fly: { cov: 0x5c4838, sec: 0x2f8f6a, prim: 0x3f3128, patch: 0xf4f0e6 },
  },
  blackcrowned: {
    R: .32, hr: .2, neck: .3, neckR: .62, sCurve: .05, lean: .3, pitch: 40, groundPitch: 30, tail: { len: .24, w: .1, n: 6, spread: .16, shape: 'round', col: 0x9aa0a6 }, long: 1.6,
    leg: .3, legCol: 0xd8b84c, legR: 1.4, toe: 1.2, bill: { len: .29, w: .044, h: .056, col: 0x1b1c1f, curve: .035 }, iris: 0xc81e1e, eyeR: 1.25, crest: { type: 'plume', col: 0xffffff, len: .5, tilt: .95 },
    body: duo(0x9ba1a8, 0xf8f6ef, .5, .1, (c, t, a) => mix(c, hex(0x1b222c), ss(.38, .5, t) * (1 - ss(.24, .34, a)))),
    neck_: (v, a) => mix(hex(0x8f959c), hex(0xfaf8f2), ss(.3, .5, a)),
    head: (x, y, z) => mix(hex(0xfbf9f3), hex(0x1b222c), ss(.18, .28, y + Math.max(0, -z) * .32 - Math.max(0, z - .5) * .1)),
    wing: wingOf(0x9ba1a8, 0x868c93, 0xbcc1c6), fly: { cov: 0x9ba1a8, sec: 0x90969d, prim: 0x7b8188, broad: 1.2 },
    juvenile: {
      iris: 0xe08a2a, crest: null, legCol: 0x9a9a5c, bill: { len: .29, w: .044, h: .056, col: 0x6d6a4a, curve: .035 }, tail: { len: .24, w: .1, n: 6, spread: .16, shape: 'round', col: 0x6e5643 },
      body: duo(0x6e5643, 0xe6d8bf, .5, .12, (c, t, a) => a > .5 ? mix(c, hex(0x7a5f48), ss(.55, .8, Math.sin(a * 52) * .5 + .5) * .7) : mix(c, hex(0xf4ead4), spot(a * 18 % 1, t * 14 % 1, .5, .5, .24, .24) * .9)),
      neck_: (v, a) => mix(hex(0xd8c7aa), hex(0x7a5f48), ss(.4, .75, Math.sin(a * 60) * .5 + .5) * .8), head: (x, y, z) => mix(hex(0xd8c7aa), hex(0x6a523f), ss(.25, .6, noise(x * 24 + 9, z * 5 + 20)) * ss(-.5, .2, y) * .85),
      wing: wingOf(0x6e5643, 0x5a4636, 0x8f7458, (c, u, v) => mix(c, hex(0xfaf2e0), spot(u * 9 % 1, (v * 5 + Math.floor(u * 9) % 2 * .5) % 1, .5, .5, .26, .28))), fly: { cov: 0x6e5643, sec: 0x66503d, prim: 0x5a4636, broad: 1.2 },
    },
  },
  /* ================= 海邊 ================= */
  kentish: wader({ R: .33, hr: .215, neck: .12, leg: .3, legCol: 0x2c2b2c, long: 1.28, eyeR: 1.15, bill: { len: .15, w: .034, h: .036, col: 0x17171a, curve: .01 },
    body: duo(0xb39a7c, 0xfdfcf8, .47, .05, (c, t, a) => mix(c, hex(0x2b2523), spot(t, a, .87, .56, .07, .1))), neck_: (v, a) => a < .34 ? hex(0xb39a7c) : hex(0xfdfcf8),
    head: (x, y, z) => { let c = mix(hex(0xfdfcf8), hex(0xb89a76), ss(.24, .34, y + Math.max(0, z - .55) * -.6)); c = mix(c, hex(0x231f1e), spot(z, y, .5, .62, .14, .2) + (1 - ss(.07, .12, Math.abs(y - .08))) * ss(-.3, -.1, z) * (1 - ss(.92, .98, z))); return c; },
    wing: wingOf(0xab9274, 0x5a4a3c, 0xd2bfa4), fly: { cov: 0xab9274, sec: 0x8a7560, prim: 0x4c4038, patch: 0xffffff } }),
  stilt: wader({ R: .25, hr: .15, neck: .42, neckR: .5, leg: 1.12, legCol: 0xe88a94, legR: .82, toe: 1.1, long: 2.05, iris: 0xb8242a, bill: { len: .42, w: .02, h: .022, col: 0x17171a, curve: -.01 },
    body: duo(0x1a1d22, 0xfdfcf9, .4, .04), neck_: flat(0xfcfbf8), head: (x, y, z) => mix(hex(0xfcfbf8), hex(0x4a4c52), ss(.35, .55, y) * ss(-.7, .1, -z) * .7),
    wing: wingOf(0x181b20, 0x131519, 0x2a3038), fly: { cov: 0x181b20, sec: 0x15171b, prim: 0x121417 } }),
  avocet: wader({ R: .26, hr: .15, neck: .4, neckR: .5, leg: .66, legCol: 0x8a9fb4, legR: 1, web: true, long: 1.95, bill: { len: .52, w: .024, h: .024, col: 0x17171a, curve: -.15 },
    body: duo(0xfdfcf9, 0xfdfcf9, .5, .1, (c, t, a) => mix(c, hex(0x1a1b1f), (1 - ss(.03, .05, Math.abs(a - .24))) * ss(.3, .4, t) * (1 - ss(.82, .9, t)))), neck_: (v, a) => mix(hex(0xfcfbf8), hex(0x18181b), (1 - ss(.24, .34, a)) * ss(.4, .55, v)),
    head: (x, y, z) => mix(hex(0xfcfbf8), hex(0x18181b), ss(.16, .28, y - z * .08)),
    wing: (u, v) => mix(hex(0xfaf9f5), hex(0x1a1b1f), Math.max(ss(.6, .68, u), band(v, .3, .13) * ss(.06, .14, u), band(v, .78, .1) * ss(.2, .3, u))), fly: { cov: 0xf6f5f1, sec: 0xfaf9f6, prim: 0x1a1b1f } }),
  spoonbill: { ...egret({ cm: 75, R: .26, hr: .14, neck: .62, s: .08, leg: .6, long: 2.0, bill: { len: .62, w: .046, h: .036, col: 0x1b1c1f, curve: .02, spoon: true }, legCol: 0x1c1c1e, lore: 0x1b1c1f, crest: { type: 'back', col: 0xf6ecc8, z: -.6 } }), iris: 0x9a2a22,
    head: (x, y, z) => mix(hex(0xfbfaf6), hex(0x1b1c1f), ss(.34, .5, z + Math.abs(y) * -.12)) },
  turnstone: wader({ R: .335, hr: .205, neck: .12, leg: .19, legCol: 0xe8762c, legR: 1.4, long: 1.3, bill: { len: .19, w: .048, h: .05, col: 0x1b1b1d, curve: -.02 },
    body: duo(0xa85c30, 0xfdfcf8, .5, .05, (c, t, a) => { if (a < .5) c = mix(c, hex(0x2b2320), ss(.5, .7, noise(t * 13, a * 12)) * .95); return mix(c, hex(0x1c1a1b), spot(t, a, .86, .74, .13, .3)); }),
    neck_: (v, a) => a > .55 ? mix(hex(0x1c1a1b), hex(0xfbfaf5), ss(.55, .8, v) * (1 - ss(.7, .8, a))) : hex(0xf6f3ec),
    head: (x, y, z) => { let c = hex(0xfbfaf5); c = mix(c, hex(0x4a3a30), ss(.55, .7, y) * ss(.35, .6, noise(x * 16, z * 9 + 7))); c = mix(c, hex(0x1c1a1b), (1 - ss(.1, .17, Math.abs(z - .42 + y * .2))) * ss(.3, .5, x) * (1 - ss(.2, .32, y))); return mix(c, hex(0x1c1a1b), ss(.3, .5, -y) * ss(-.3, .1, z) * ss(.2, .4, x) + (1 - ss(.05, .1, Math.abs(y - .2))) * ss(.6, .75, z)); },
    wing: wingOf(0xa35a30, 0x2c2523, 0x33291f, (c, u, v) => mix(c, hex(0x2b2320), ss(.52, .7, noise(u * 14, v * 9)) * .9)), fly: { cov: 0x9a5630, sec: 0x3b302a, prim: 0x28221f, patch: 0xffffff } }),
  dunlin: wader({ R: .32, hr: .195, neck: .14, leg: .27, legCol: 0x232324, long: 1.45, bill: { len: .33, w: .03, h: .034, col: 0x17171a, curve: .07 },
    body: duo(0x9a938a, 0xfdfcf8, .5, .08, (c, t, a) => mix(mix(c, hex(0x716a62), (1 - scale(a * 2, t, 6, 11)) * (a < .5) * .35), hex(0xa79f95), spot(t, a, .9, .75, .16, .3) * .6)),
    neck_: (v, a) => mix(hex(0x9a938a), hex(0xd6d0c7), ss(.5, .8, a)), head: (x, y, z) => mix(mix(hex(0xf4f1ea), hex(0x968f86), ss(-.2, .15, y)), hex(0xf0ece4), (1 - ss(.05, .1, Math.abs(y - .3))) * ss(.1, .3, z)),
    wing: wingOf(0x938c83, 0x4d4843, 0xcfc9c0), fly: { cov: 0x8a837b, sec: 0x6a645d, prim: 0x3e3a37, patch: 0xffffff } }),
  greenshank: wader({ R: .275, hr: .16, neck: .32, neckR: .52, leg: .56, legCol: 0x98a585, long: 1.75, bill: { len: .44, w: .034, h: .038, col: 0x4e5358, tip: 0x1f2022, tipAt: .5, curve: -.045 },
    body: duo(0x85868a, 0xfdfcf9, .47, .06, (c, t, a) => a < .5 ? mix(c, hex(0xd8d8d6), scale(a * 2, t, 6, 12) * .6) : c), neck_: (v, a) => mix(mix(hex(0xb7b8ba), hex(0x7f8084), ss(.5, .8, Math.sin(a * 70) * .5 + .5) * .7), hex(0xfdfcf9), ss(.5, .7, a)),
    head: (x, y, z) => mix(hex(0xfbfaf6), mix(hex(0xb5b6b8), hex(0x6c6d72), noise(x * 24, z * 16 + 9)), ss(0, .22, y)), wing: wingOf(0x7a7b80, 0x45464b, 0xc3c3c2), fly: { cov: 0x6f7075, sec: 0x5c5d62, prim: 0x3a3b40 } }),
  whimbrel: wader({ R: .285, hr: .16, neck: .34, neckR: .52, leg: .46, legCol: 0x7f8a92, long: 1.85, bill: { len: .56, w: .034, h: .04, col: 0x3a322d, lower: 0x9a7566, curve: .19 },
    body: duo(0x7d6a53, 0xefe6d4, .55, .12, (c, t, a) => a < .5 ? mix(c, hex(0xd8c6a4), scale(a * 2, t, 6, 12) * .6) : mix(c, hex(0x6a5744), ss(.62, .8, Math.sin(t * 60 + a * 20) * .5 + .5) * ss(.4, .6, t) * .7)),
    neck_: (v, a) => mix(hex(0xe6d9c0), hex(0x6a5642), ss(.5, .75, Math.sin(a * 64) * .5 + .5) * .75),
    head: (x, y, z) => { let c = hex(0xe9dec8); c = mix(c, hex(0x44372c), ss(.42, .52, y) * ss(.1, .2, x)); return mix(c, hex(0x4d3f33), (1 - ss(.06, .12, Math.abs(y - .1))) * .85); },
    wing: wingOf(0x776450, 0x4a3d33, 0xcdb996), fly: { cov: 0x776450, sec: 0x6a5848, prim: 0x423830, bars: 0xb5a184 } }),
  commonsand: wader({ R: .295, hr: .185, neck: .14, leg: .24, legCol: 0x9a9a78, long: 1.5, tail: { len: .36, w: .08, n: 6, spread: .12, shape: 'round', col: 0x7d6c56, tip: 0xffffff }, bill: { len: .26, w: .032, h: .036, col: 0x5a5148, curve: .01 },
    body: duo(0x836f58, 0xfefdfa, .5, .035, (c, t, a) => mix(c, hex(0xa08d78), spot(t, a, .92, .72, .1, .26) * .9)), neck_: (v, a) => mix(hex(0x836f58), hex(0xf4f0e8), ss(.6, .75, a)),
    head: (x, y, z) => { let c = mix(hex(0xf6f3ec), hex(0x86735c), ss(-.25, .05, y)); c = mix(c, hex(0xfaf8f2), (1 - ss(.05, .1, Math.abs(y - .3))) * ss(-.1, .2, z)); return mix(c, hex(0x5c4c3c), (1 - ss(.04, .09, Math.abs(y - .1))) * ss(.4, .6, z)); },
    wing: wingOf(0x7f6b54, 0x54463a, 0xa9957a), fly: { cov: 0x7f6b54, sec: 0x6b5a48, prim: 0x4a3f36, patch: 0xffffff } }),
  gull: { R: .28, hr: .185, neck: .18, neckR: .66, lean: .3, pitch: 10, groundPitch: 14, long: 1.5, tail: { len: .32, w: .1, n: 7, spread: .1, shape: 'square', col: 0xfdfcfa },
    leg: .2, legCol: 0xc93a30, legR: 1.2, web: true, bill: { len: .23, w: .034, h: .044, col: 0xc8382e, tip: 0x3a1614, tipAt: .74, curve: .035 },
    body: duo(0xb4bdc8, 0xfefefc, .44, .05, (c, t) => mix(c, W, Math.max(1 - ss(.1, .2, t), ss(.84, .92, t)))), neck_: flat(0xfefefc),
    head: (x, y, z) => { let c = hex(0xfefefc); c = mix(c, hex(0x3a3b40), spot(z, y, -.32, .04, .13, .16)); return mix(c, hex(0x8a8c92), spot(z, y, .1, .72, .12, .2) * .5); },
    wing: wingOf(0xb2bbc6, 0x17181b, 0xdfe4e8, (c, u, v) => u > .62 ? mix(c, W, spot(u * 9 % 1, v, .8, .5, .16, .5) * .7) : c), fly: { cov: 0xb2bbc6, sec: 0xbcc4ce, prim: 0x1b1c20, patch: 0xffffff } },
  teal: duck({ bill: { len: .22, w: .062, h: .048, col: 0x33363c, curve: -.04, duck: true }, legCol: 0x6d7078,
    body: (t, a) => { let c = mix(hex(0xa7a9ac), hex(0xe9e4d8), ss(.6, .85, a)); c = mix(c, hex(0x6d6f74), ss(.45, .7, Math.sin(t * 150 + a * 30) * .5 + .5) * (1 - ss(.6, .85, a)) * .6); c = mix(c, mix(hex(0xe9d9b8), hex(0x3a2f26), 1 - ss(.24, .4, Math.hypot(a * 16 % 1 - .5, t * 15 % 1 - .5))), ss(.8, .86, t)); c = mix(c, hex(0xf0d06a), spot(t, a, .15, .68, .08, .16)); return mix(c, hex(0x17181a), Math.max(1 - ss(.05, .08, t), band(t, .245, .03) * ss(.5, .6, a))); },
    neck_: (v, a) => mix(hex(0xe9d9b8), hex(0x8f4422), ss(.18, .3, v)), head: (x, y, z) => { const e = y - .12 - Math.max(0, -z) * -.1, g = 1 - ss(.2, .26, Math.abs(e)), b = 1 - ss(.25, .31, Math.abs(e)), k = 1 - ss(.45, .62, z); let c = hex(0x94461f); c = mix(c, hex(0xe8c98a), b * k); return mix(c, hex(0x1a8a60), g * k); },
    wing: wingOf(0x9a9c9f, 0x6c655d, 0xc9c9c6, (c, u, v) => mix(c, hex(0x1d9a62), spot(u, v, .58, .8, .12, .1))), fly: { cov: 0x8a857e, sec: 0x1d9a62, prim: 0x5f5850 },
    female: femaleDuck(0x33363c, { len: .22, w: .062, h: .048, curve: -.04, duck: true }, 0x1d9a62) }),
  shoveler: duck({ bill: { len: .38, w: .07, h: .06, col: 0x1b1c1f, curve: .02, duck: true, flare: .95 }, legCol: 0xe8742a, iris: 0xe8c22e,
    body: (t, a) => { let c = mix(hex(0x3a3632), hex(0x9a4a22), ss(.36, .44, a)); c = mix(c, W, ss(.68, .74, t)); c = mix(c, W, spot(t, a, .25, .62, .07, .18)); return mix(c, hex(0x17191a), 1 - ss(.12, .17, t)); },
    neck_: (v) => mix(W, hex(0x0f5a44), ss(.2, .3, v)), head: (x, y, z) => mix(hex(0x0c4a3c), hex(0x1f9a66), ss(-.4, .6, y + noise(x * 3, z * 3) * .4)),
    wing: wingOf(0x7fa6cc, 0x3e3833, 0xb9d2e6, (c, u, v) => mix(mix(c, hex(0x33302c), ss(.5, .7, 1 - v) * ss(.2, .4, u)), hex(0x1f8a5c), spot(u, v, .6, .8, .12, .1))), fly: { cov: 0x86acd0, sec: 0x1f8a5c, prim: 0x3e3833, patch: 0xf4f4f0 },
    female: femaleDuck(0xb0703c, { len: .38, w: .07, h: .06, curve: .02, duck: true, flare: .95 }, 0x2f7a5c) }),
  osprey: { R: .285, hr: .19, neck: .15, lean: .12, pitch: 56, long: 1.6, tail: { len: .5, w: .115, n: 8, spread: .2, shape: 'round', col: 0x8a7866, bars: 0x4a3c30 }, leg: .16, legCol: 0xb9c0c2, legR: 1.7, iris: 0xf0c22c, brow: true, frontal: .15,
    bill: { len: .12, w: .052, h: .07, col: 0x1d1e22, curve: .1, cere: 0x9aa3a8 }, crest: { type: 'back', col: 0xf2ece0, z: -.65 },
    body: duo(0x54443a, 0xfdfbf6, .46, .04, (c, t, a) => mix(c, hex(0x7a5f4a), spot(t, a, .83, .8, .07, .34) * ss(.35, .6, noise(t * 24, a * 26)) * .85)), neck_: (v, a) => mix(hex(0x5a4a3f), hex(0xfbf8f1), Math.max(ss(.38, .5, a), ss(.6, .9, v) * .8)),
    head: (x, y, z) => mix(hex(0xfbf8f1), hex(0x3a2d26), Math.max((1 - ss(.13, .2, Math.abs(y - .08))) * (1 - ss(.62, .75, z)) * ss(.25, .4, x), spot(z, y, 0, .95, .3, .12) * .6)),
    wing: wingOf(0x4e4036, 0x352b25, 0x7a6858), fly: { cov: 0x574840, sec: 0xcfc3b2, prim: 0x6a5c50, bars: 0x4a3d33, broad: 1.3, finger: true } },

  /* ================= 高山林下 ================= */
  hillpartridge: { R: .37, hr: .185, neck: .16, neckR: .56, lean: .4, pitch: 22, groundPitch: 22, long: 1.32, tail: { len: .16, w: .1, n: 6, spread: .2, shape: 'round', col: 0x6a5c3e }, leg: .24, legCol: 0xd8443a, legR: 1.7, bill: { len: .13, w: .046, h: .056, col: 0x34302c, curve: .05 }, iris: 0x5a2a1e,
    body: duo(0x7d7148, 0x8d959a, .52, .1, (c, t, a) => { if (a < .5) c = mix(c, hex(0x1f1b14), ss(.72, .88, Math.sin(t * 58) * .5 + .5) * .9); else c = mix(c, hex(0xf4f1e6), ss(.7, .85, Math.sin(a * 60) * .5 + .5) * spot(t, a, .46, .62, .26, .12) * .9); return mix(c, hex(0xe6e0d0), (1 - ss(.14, .3, t)) * ss(.6, .85, a) * .8); }),
    neck_: (v, a) => { const c = a > .45 ? mix(hex(0xfaf7ee), hex(0x1b1a18), (1 - ss(.08, .14, Math.abs(v - .42)))) : hex(0x6f6a50); return c; },
    head: (x, y, z) => { let c = mix(hex(0xfaf7ee), hex(0x7f8078), ss(.42, .54, y)); c = mix(c, hex(0x191816), (1 - ss(.15, .22, Math.abs(y - .06 + z * .05))) * ss(-.9, -.6, z)); c = mix(c, hex(0x191816), (1 - ss(.05, .09, Math.abs(y + .48))) * ss(-.4, 0, z)); return mix(c, hex(0xc84a40), spot(z, y, .52, .1, .2, .15) * .8); },
    wing: wingOf(0x8a6a44, 0x6a5232, 0x9aa0a0, (c, u, v) => mix(c, hex(0x2a221a), ss(.6, .8, Math.sin(u * 46) * .5 + .5) * .75)), fly: { cov: 0x8a6a44, sec: 0x6f5636, prim: 0x4f3f2a, broad: .9 } },
  swinhoe: { R: .3, hr: .15, neck: .3, neckR: .6, lean: .34, pitch: 12, groundPitch: 14, long: 2.0, gloss: .34, tail: { len: .98, w: .13, n: 9, spread: .1, shape: 'grad', col: 0x14182c, mid: 0xfafaf6, arch: -.16 }, leg: .34, legCol: 0xc83a34, legR: 1.7, toe: 1.2, wattle: 0xd8241f, crest: { type: 'back', col: 0xfbfaf5, z: -.35 }, bill: { len: .14, w: .042, h: .052, col: 0xd8d2b4, curve: .06 }, iris: 0xc8542a,
    body: (t, a) => { let c = mix(hex(0x1a2a6a), hex(0x14182e), ss(.3, .7, a)); c = mix(c, hex(0x3a62c8), scale(a * 2, t, 6, 13) * .5); return mix(c, hex(0xfbfaf6), spot(t, a, .74, .06, .16, .26)); },
    neck_: (v, a) => mix(hex(0x18235a), hex(0x10142a), a), head: (x, y, z) => mix(hex(0x12152a), hex(0xd8241f), spot(z, y, .42, -.02, .5, .5)),
    wing: wingOf(0x1c4a4a, 0x1a1c26, 0x2f8a7a, (c, u, v) => mix(c, hex(0x8a2a22), spot(u, v, .14, .3, .13, .32))), fly: { cov: 0x1c3a5a, sec: 0x1a2036, prim: 0x1c1b20 },
    female: { cm: 50, gloss: .86, long: 1.55, crest: null, wattle: 0, neck: .24, tail: { len: .5, w: .11, n: 8, spread: .12, shape: 'round', col: 0x8a4a28, bars: 0x4a2a1a }, body: hen(0x8a5a36, 0xb9875a), neck_: (v, a) => mix(hex(0x9a7a56), hex(0xc8aa84), ss(.4, .8, a)),
      head: (x, y, z) => mix(mix(hex(0xb08a62), hex(0x7a5236), ss(.2, .5, y)), hex(0xc8443a), spot(z, y, .4, .06, .32, .28) * .9), wing: wingOf(0x8a5836, 0x7a4a2c, 0xd8b482, (c, u, v) => mix(c, hex(0x3a2418), ss(.6, .8, noise(u * 24, v * 12)) * .7)), fly: { cov: 0x8a5836, sec: 0x7a4a2c, prim: 0x5a3a26 } } },
  mikado: { R: .275, hr: .135, neck: .3, neckR: .6, lean: .34, pitch: 12, groundPitch: 13, long: 2.75, gloss: .32, tail: { len: 1.9, w: .12, n: 9, spread: .055, shape: 'grad', col: 0x15151c, bars: 0xf4f2ec, fine: true, arch: -.06 }, leg: .32, legCol: 0x6a6a5a, legR: 1.6, toe: 1.2, wattle: 0xd62a22, bill: { len: .13, w: .038, h: .048, col: 0x4a4a44, curve: .06 }, iris: 0x7a3a22,
    body: (t, a) => { let c = mix(hex(0x1a2142), hex(0x15151e), ss(.5, .8, a)); return mix(c, hex(0x4a5fc0), scale(a * 2, t, 7, 14) * .7); }, neck_: (v, a) => mix(hex(0x1c2352), hex(0x2a2a5e), noise(v * 10, a * 14)), head: (x, y, z) => mix(hex(0x161a38), hex(0xd62a22), spot(z, y, .42, .02, .44, .4)),
    wing: wingOf(0x1a1f3c, 0x17171e, 0x4a5aa8, (c, u, v) => mix(c, hex(0xf6f4ee), band(u, .5, .03) + band(u, .72, .02))), fly: { cov: 0x1a1f3c, sec: 0x1c1c26, prim: 0x17171c },
    female: { cm: 52, gloss: .86, long: 1.7, wattle: 0, neck: .24, tail: { len: .68, w: .1, n: 8, spread: .08, shape: 'grad', col: 0x7d6240, bars: 0x3a2c1c }, body: hen(0x776144, 0xa89474), neck_: (v, a) => mix(hex(0x7d6a4c), hex(0xb39f7e), ss(.4, .8, a)),
      head: (x, y, z) => mix(mix(hex(0xa8926e), hex(0x6a5438), ss(.2, .5, y)), hex(0xc04a3c), spot(z, y, .42, .1, .22, .18) * .8), wing: wingOf(0x776044, 0x6a4a30, 0xc8b48c, (c, u, v) => mix(c, hex(0x2e2418), ss(.58, .78, noise(u * 24, v * 12)) * .7)), fly: { cov: 0x776044, sec: 0x6a5238, prim: 0x4e3d2a } } },
  collaredrobin: { R: .335, hr: .265, neck: .1, lean: .34, pitch: 32, groundPitch: 30, tail: { len: .46, w: .075, n: 6, spread: .14, shape: 'square', col: 0x26211f }, leg: .27, legCol: 0x4a3c34, bill: { len: .12, w: .038, h: .04, col: 0x1b1a1b, curve: .02 },
    body: duo(0x3a322e, 0xe6d3ac, .54, .1, (c, t, a) => mix(c, hex(0xe2622a), Math.max(spot(t, a, .9, .8, .16, .5), spot(t, a, .72, .2, .2, .07)))), neck_: (v, a) => mix(hex(0xe2622a), hex(0x1b1a1d), ss(.5, .7, v)),
    head: (x, y, z) => mix(hex(0x1b1a1d), hex(0xfbfaf4), (1 - ss(.045, .085, Math.abs(y - .36 - Math.max(0, -z) * -.12))) * ss(-.86, -.7, z) * (1 - ss(.8, .9, z))), wing: wingOf(0x3b322d, 0x2a2523, 0x6a5444), fly: { cov: 0x3b322d, sec: 0x342c28, prim: 0x2a2523 },
    female: { body: duo(0x6f6a55, 0xd8c49a, .52, .12, (c, t, a) => mix(c, hex(0xc08a4a), spot(t, a, .8, .8, .2, .4) * .5)), neck_: (v, a) => mix(hex(0x77725c), hex(0xc2a676), ss(.5, .7, a)), head: (x, y, z) => mix(mix(hex(0xb9ab88), hex(0x6a6656), ss(-.25, 0, y)), hex(0xefe8d4), (1 - ss(.045, .085, Math.abs(y - .34))) * ss(-.5, -.2, z)), wing: wingOf(0x6a6450, 0x4f4a3c, 0x9a917a), fly: { cov: 0x6a6450, sec: 0x5f5a48, prim: 0x4a4538 } } },
  whitetailedrobin: { R: .31, hr: .225, neck: .12, lean: .32, pitch: 34, groundPitch: 30, gloss: .5, tail: { len: .66, w: .085, n: 7, spread: .16, shape: 'round', col: 0x12152a, flash: 0xffffff }, leg: .26, legCol: 0x2c2728, bill: { len: .16, w: .042, h: .044, col: 0x17171a, curve: .03 },
    body: duo(0x1c2a62, 0x16182c, .5, .2, (c, t, a) => mix(c, hex(0x2c3f88), scale(a * 2, t, 7, 14) * .3)), neck_: flat(0x161c40), head: (x, y, z) => mix(hex(0x141833), hex(0x4a8cf0), ss(.34, .5, y) * ss(.2, .42, z)),
    wing: wingOf(0x1c2a5e, 0x15182a, 0x2f4590, (c, u, v) => mix(c, hex(0x4a8cf0), spot(u, v, .08, .35, .1, .3))), fly: { cov: 0x22347a, sec: 0x181d3a, prim: 0x141728 },
    female: { gloss: .86, tail: { len: .66, w: .085, n: 7, spread: .16, shape: 'round', col: 0x5a4632, flash: 0xffffff }, body: duo(0x7a6446, 0xb09a78, .52, .16), neck_: (v, a) => mix(hex(0x7a6446), hex(0xe9dfca), spot(v, a, .5, .95, .3, .22)), head: (x, y, z) => mix(hex(0xa88e68), hex(0x755f42), ss(-.3, .1, y)), wing: wingOf(0x755e40, 0x5a4730, 0xa08660), fly: { cov: 0x755e40, sec: 0x68543a, prim: 0x54432e } } },
  shortwing: { R: .36, hr: .26, neck: .08, lean: .36, pitch: 24, groundPitch: 24, tail: { len: .26, w: .07, n: 6, spread: .14, shape: 'round', col: 0x5f4a34 }, leg: .33, legCol: 0x8a7466, legR: 1.2, bill: { len: .15, w: .036, h: .04, col: 0x26221f, curve: .03 },
    body: duo(0x71583c, 0xb7a68a, .52, .16, (c, t, a) => mix(c, hex(0xeae2d0), spot(t, a, .45, 1, .3, .22) * .8)), neck_: (v, a) => mix(hex(0x745c40), hex(0xc6b698), ss(.5, .75, a)), head: (x, y, z) => mix(mix(hex(0xb7a484), hex(0x6f573c), ss(-.4, -.05, y)), hex(0xfbfaf4), (1 - ss(.05, .1, Math.abs(y - .36))) * ss(-.35, -.05, z)),
    wing: wingOf(0x6e553a, 0x58442f, 0x8f7452), fly: { cov: 0x6e553a, sec: 0x634c34, prim: 0x4f3d2a } },
  cupwing: { R: .4, hr: .285, neck: .05, lean: .36, pitch: 26, groundPitch: 26, long: 1.12, tail: { len: .06, w: .06, n: 4, spread: .2, shape: 'round', col: 0x5a4430 }, leg: .3, legCol: 0xa8866a, legR: 1.3, bill: { len: .15, w: .032, h: .036, col: 0x3a2f28, curve: .03 },
    body: duo(0x6a5036, 0xe0cfae, .5, .1, (c, t, a) => a > .48 ? mix(c, hex(0x4a3524), (1 - scale(a * 2, t, 6, 9)) * .85) : mix(c, hex(0xc8a26a), scale(a * 2, t, 6, 11) * .55)), neck_: (v, a) => mix(hex(0x6a5036), hex(0xcdb892), ss(.55, .8, a)),
    head: (x, y, z) => mix(mix(hex(0xd8c6a0), hex(0x6a5036), ss(-.3, .05, y)), hex(0xc8a26a), ss(.6, .8, noise(x * 26, z * 18 + y * 12 + 5)) * ss(0, .2, y) * .8), wing: wingOf(0x6a5036, 0x574029, 0x8f6d48, (c, u, v) => mix(c, hex(0xd8b67e), spot(u * 6 % 1, v * 3 % 1, .7, .5, .14, .18) * .8)), fly: { cov: 0x6a5036, sec: 0x5f472f, prim: 0x4e3a27 } },
  scalythrush: { R: .325, hr: .205, neck: .15, lean: .34, pitch: 30, groundPitch: 30, tail: { len: .46, w: .09, n: 6, spread: .16, shape: 'square', col: 0x7a5f3a, tip: 0xf0ead8 }, leg: .26, legCol: 0xd8a88a, bill: { len: .21, w: .046, h: .05, col: 0x3a332c, curve: .04 }, eyeR: 1.2,
    body: duo(0xb58a48, 0xfaf3e0, .52, .14, (c, t, a) => { const m = scale(a * 2, t, 6, 9); c = mix(c, hex(0xdcae58), (1 - m) * (a < .55) * .5); return mix(c, hex(0x1d1813), ss(.35, .8, m) * (1 - (1 - ss(.1, .24, t)) * ss(.7, .9, a))); }), neck_: (v, a) => mix(mix(hex(0xb58a48), hex(0xf8f0dc), ss(.5, .7, a)), hex(0x1d1813), scale(a * 3, v, 4, 5) * .85),
    head: (x, y, z) => { let c = mix(hex(0xf6ecd2), hex(0xb08444), ss(.05, .3, y)); c = mix(c, hex(0x1d1813), ss(.62, .78, noise(x * 22, z * 16 + y * 8)) * ss(.1, .3, y) * .85); return mix(c, hex(0x2a221a), spot(z, y, -.25, -.12, .09, .24) + spot(z, y, .3, -.4, .06, .22)); },
    wing: wingOf(0xa67e42, 0x5a4326, 0xe8c070, (c, u, v) => mix(c, hex(0x1d1813), band(v * 1.0, .5 + Math.sin(u * 40) * .06, .05) * .6 + ss(.6, .8, Math.sin(u * 40) * .5 + .5) * (u < .5) * .6)), fly: { cov: 0xa67e42, sec: 0x4a3a24, prim: 0x5a4326, patch: 0xf4ecd8 } },
};

/** 白色鷺鷥共用體型：長腿、細長 S 形頸、匕首嘴 */
function egret(o) {
  const wh = hex(0xfbfaf6), sh = hex(0xdfe3e6), bf = o.buff && hex(o.buff);
  return {
    R: o.R || .235, hr: o.hr || .125, neck: o.neck, neckR: o.buff ? .55 : .42, sCurve: o.s ?? .12, lean: .16, pitch: 34, groundPitch: 28, long: o.long || 1.9, tail: { len: .26, w: .1, n: 6, spread: .16, shape: 'round', col: 0xf6f5f0 },
    leg: o.leg, legCol: o.legCol, toeCol: o.toeCol, legR: .95, toe: 1.25, bill: o.bill, iris: 0xf2dc7a, crest: o.crest, eyeR: 1.1,
    body: (t, a) => { let c = mix(wh, sh, scale(a * 2, t, 5, 10) * .45); return bf ? mix(c, bf, ss(.76, .95, t) * ss(.5, .75, a) * .85) : c; },
    neck_: (v, a) => bf ? mix(wh, bf, ss(.1, .7, v) * .9) : mix(wh, sh, .15),
    head: (x, y, z) => { let c = bf ? mix(bf, wh, ss(.3, .6, -y)) : wh; c = mix(c, hex(o.lore), spot(z, y, .84, .02, .26, .15)); return o.gape ? mix(c, hex(0x8a8a50), (1 - ss(.02, .06, Math.abs(y + .1))) * ss(.1, .25, z)) : c; },
    wing: wingOf(0xf8f7f2, 0xf2f2ee, 0xd3d9de), fly: { cov: 0xfaf9f5, sec: 0xf2f3f1, prim: 0xeceeed, broad: 1.2 },
  };
}

/** 鴴鷸共用體型 */
function wader(o) { return { neckR: .62, lean: .3, pitch: 14, groundPitch: 14, legR: 1.05, toe: 1, tail: { len: .22, w: .085, n: 6, spread: .12, shape: 'round', col: 0xd9d5cc }, ...o }; }
/** 雁鴨共用體型 */
export function duck(o) { return { R: .285, hr: .175, neck: .22, neckR: .5, lean: .22, pitch: 6, tail: { len: .22, w: .09, n: 6, spread: .16, shape: 'point', col: 0x8a857c }, leg: .1, legR: 1.7, web: true, ...o }; }
function femaleDuck(col, bill, spec) {
  return { bill: { ...bill, col }, iris: undefined, body: duo(0x6e563e, 0xc6ab84, .6, .2, (c, t, a) => mix(c, hex(0x3a2b1e), (1 - scale(a * 2, t, 6, 11)) * .6)), neck_: (v, a) => mix(hex(0xb89a72), hex(0x5a4632), noise(v * 24, a * 40) * .6),
    head: (x, y, z) => mix(mix(hex(0xcab08a), hex(0x54402e), ss(.36, .52, y)), hex(0x46342a), (1 - ss(.05, .11, Math.abs(y - .1))) * .8), wing: wingOf(0x74593f, 0x54422f, 0xc2a57c, (c, u, v) => mix(c, hex(spec), spot(u, v, .6, .8, .12, .1))), fly: { cov: 0x7f6d5a, sec: spec, prim: 0x54422f }, tail: { len: .22, w: .09, n: 6, spread: .16, shape: 'point', col: 0x8a6f50 } };
}
/** 雉科雌鳥的保護色 */
export function hen(back, belly) { return duo(back, belly, .55, .2, (c, t, a) => mix(mix(c, hex(0x2c1f15), ss(.55, .75, noise(t * 26, a * 18)) * .7), hex(0xe0c79c), ss(.72, .86, noise(t * 30 + 40, a * 22)) * .7)); }
