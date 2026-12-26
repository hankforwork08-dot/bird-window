/** 雛鳥外觀：寫在成鳥外觀的 chick，沒寫到的沿用成鳥。圓身大頭、短嘴、幾乎沒有尾巴，全身絨羽 */
import { LOOKS, hex, mix, ss, noise, spot, duo } from './looks.js';
const down = { neck: .07, neckR: .6, wingK: .52, fluff: 260, lean: .3, pitch: 24, groundPitch: 24, long: 1.1, gloss: 1, eyeR: 1.25, crest: null, shield: 0, vent: 0, wattle: 0, legR: 1.9, toe: 1.35 };
const stub = col => ({ len: .05, w: .08, n: 5, spread: .3, shape: 'round', col });
/** 絨羽的小翅膀：跟身體同色，只有邊緣淡一點 */
const bud = (c, e) => (u, v) => mix(hex(c), hex(e), ss(.55, .95, noise(u * 16, v * 9)) * .6);
/** 背上的縱紋：中央一道深色，兩側各一道淺色 */
const stripes = (dark, pale) => (c, t, a) => mix(mix(c, hex(dark), 1 - ss(.1, .16, a)), hex(pale), ss(.16, .2, a) * (1 - ss(.25, .3, a)));

LOOKS.hillpartridge.chick = { ...down, cm: 12.5, R: .4, hr: .27, leg: .25, legCol: 0xd98a6c, iris: 0, tail: stub(0x5a3d26), bill: { len: .1, w: .046, h: .052, col: 0x6a5546, curve: .02 },
  body: duo(0x7a5434, 0xd9c6a0, .58, .12, stripes(0x3d2616, 0xd8b988)), neck_: (v, a) => mix(hex(0x7a5434), hex(0xe6d8b8), ss(.45, .7, a)),
  head: (x, y, z) => { let c = mix(hex(0xe9dcbc), hex(0x6b4427), ss(.42, .56, y)); return mix(c, hex(0x3d2616), spot(z, y, -.1, .1, .85, .13)); }, wing: bud(0x74502f, 0xc8a878) };
LOOKS.bamboopartridge.chick = { ...down, cm: 12, R: .4, hr: .265, leg: .23, legCol: 0xb9a06c, iris: 0, tail: stub(0x7a4a26), bill: { len: .1, w: .046, h: .052, col: 0x8a765a, curve: .02 },
  body: duo(0xa8753c, 0xecd9a4, .56, .12, stripes(0x5a3218, 0xecd29a)), neck_: (v, a) => mix(hex(0xa8753c), hex(0xf0dfae), ss(.45, .7, a)),
  head: (x, y, z) => { let c = mix(hex(0xf0dca6), hex(0x8a4a22), ss(.5, .62, y) * (1 - ss(.42, .6, x))); return mix(c, hex(0x9a6030), spot(z, y, -.35, .12, .6, .1)); }, wing: bud(0x9c6a38, 0xe2c088) };
LOOKS.moorhen.chick = { ...down, cm: 14, R: .38, hr: .23, leg: .26, legCol: 0x4a4a42, legR: 1.7, toe: 1.9, iris: 0, tail: stub(0x17171a), bill: { len: .13, w: .05, h: .06, col: 0xe0301f, tip: 0xf2cf3a, tipAt: .6, curve: .02 },
  body: duo(0x1d1d20, 0x2b2b2e, .5, .2), neck_: (v, a) => mix(hex(0x1d1d20), hex(0x5a4a34), ss(.5, .9, noise(v * 9, a * 22)) * ss(.35, .7, a)),
  head: (x, y, z) => { let c = hex(0x1b1b1e); c = mix(c, hex(0x5b6f9a), spot(z, y, .35, .72, .5, .34) * .7); return mix(c, hex(0xc8402c), spot(z, y, .8, .3, .34, .36)); }, wing: bud(0x1f1f22, 0x34343a) };
