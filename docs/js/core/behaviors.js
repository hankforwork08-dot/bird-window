/**
 * 動作庫
 * ------------------------------------------------------------------
 * 每個動作：{ d:[最短,最長秒], f(g, k, b, t) }  g 目標姿勢、k 進度 0–1、b 鳥、t 已過秒數
 * 動作只改「目標姿勢」，真正的骨架由 Bird 平滑追上，所以怎麼接都不會跳。
 */
import { rand, clamp, smooth, pick } from './util.js';
const S = Math.sin, PI = Math.PI, pulse = (k, a = .2, b = .8) => smooth(0, a, k) * (1 - smooth(b, 1, k));

/** 低頭到嘴尖剛好碰地要多彎？每種鳥腿長嘴長不同，算一次就記住 */
const reach = b => b.L.reach ||= (() => { const L = b.L, n = b.rig.neckLen, B = L.bill.len + b.rig.hr * .9, H = 1.2, tip = (p, l) => b.rig.hip + .09 * Math.cos(p) + .27 * S(p) + n * 1.12 * Math.cos(l) - B * S(H); let p = L.pitch * PI / 180, l = 1.1; while (l < 2.45 && tip(p, l) > .02) l += .05; while (p > -1.05 && tip(p, l) > .02) p -= .04; return { p, l, H }; })();
/** 把身體帶到覓食姿勢；e 為程度 0–1 */
const down = (g, b, e, up = 0) => { const r = reach(b), k = e * (1 - up); g.pitch += (r.p - g.pitch) * k; g.lean += (r.l - g.lean) * k; g.headPitch += (r.H - g.headPitch) * k; g.neck += .12 * k; g.still = 1; };

export const ACTIONS = {
  look: { d: [.5, 1.8], start: b => { b.lookYaw = rand(-1.25, 1.25); b.lookRoll = rand() < .35 ? rand(-.55, .55) : 0; b.lookPitch = rand(-.2, .25); }, f() {} },
  sing: { d: [1.4, 3], voiced: 1, f(g, k, b, t) { const e = pulse(k, .12, .88), q = b.env ? b.env() : Math.max(0, S(t * (b.info.lengthCm < 16 ? 30 : 15))) * (S(t * 5) > -.35 ? 1 : 0); g.bill = e * q; g.headPitch -= .32 * e; g.pitch += .16 * e; g.neck += .1 * e; g.crest = e; g.throat = e * (.3 + q * .5); g.tailUp = -.12 * e * q; g.wing = b.small ? .1 * e : 0; g.y += e * S(t * 40) * .004; } },
  peck: { d: [.7, 1.6], f(g, k, b, t) { const e = pulse(k, .22, .8), q = .5 + .5 * S(t * 15); if (b.onGround) { g.pitch = g.pitch * (1 - e) - .62 * e; g.lean += .75 * e; g.headPitch += (.35 + q * .2) * e; } else { g.pitch -= .55 * e; g.lean += .5 * e; g.headPitch += (.55 + q * .25) * e; g.headYaw = b.side * .55 * e; } g.bill = e * q * .45; g.tailUp += .2 * e; } },
  preen: { d: [1.8, 3.6], f(g, k, b, t) { const e = pulse(k); g.headYaw = b.side * 2.35 * e; g.headPitch += (.5 + .12 * S(t * 16)) * e; g.headRoll = b.side * -.3 * e; g.roll = b.side * .1 * e; g.bill = .2 * e * (S(t * 16) > 0); g.squash = -.05 * e; } },
  tailwag: { d: [1, 2.2], f(g, k, b, t) { const e = pulse(k); g.tailYaw = S(t * 11) * .42 * e; g.tailUp = S(t * 7) * .2 * e; g.tailFan = 1 + .5 * e; } },
  flutter: { d: [1, 1.8], f(g, k, b, t) { const e = pulse(k, .12, .85); g.wing = .62 * e; g.flap = .35 + S(t * 34) * .35; g.bill = e * (S(t * 18) > 0); g.pitch += .1; g.headPitch -= .15; g.crest = e; } },
  coo: { d: [1.6, 2.6], voiced: 1, f(g, k, b, t) { const e = pulse(k, .1, .9), q = b.env ? b.env() : Math.max(0, S(t * 6.5)); g.throat = e * (.5 + q); g.headPitch += (.2 + q * .22) * e; g.neck -= .06 * q * e; g.pitch += .06 * q; } },
  bow: { d: [2, 3.2], voiced: 1, f(g, k, b, t) { const e = pulse(k, .1, .9), q = .5 + .5 * S(t * 6); g.pitch += (.38 - q * 1.05) * e; g.throat = e * 1.4; g.headPitch += .5 * q * e; g.tailUp = .3 * q * e; g.tailFan = 1 + .5 * e; } },
  /** 洗沙浴：趴下、左右翻滾、拍翅把沙撥到身上，最後抖一抖 */
  dustbath: { d: [4, 7], ground: true, start: b => { b.dustN = -1; }, f(g, k, b, t) { const e = pulse(k, .08, .84), sh = smooth(.86, .9, k) * (1 - smooth(.97, 1, k)), q = S(t * 2.3 + b.seed); g.y -= (b.rig.hip - .13) * e; g.pitch = .06; g.squash = .16 * e - .1 * sh; g.wing = .42 * e + .25 * sh; g.flap = -.2 + S(t * 27) * .38 * (e + sh); g.roll = (q * .85 + S(t * 13) * .1) * e + S(t * 34) * .22 * sh; g.headPitch = (.25 + .35 * S(t * 7)) * e; g.headRoll = -q * .4 * e; g.headYaw = S(t * 3.1) * .7 * e; g.tailFan = 1 + .8 * e; g.legL = q * .8 * e; g.legR = -q * .8 * e; const n = Math.floor(t * 5); if (n !== b.dustN && (e > .6 && S(t * 2.3) > -.75 || sh > .4)) { b.dustN = n; b.dust(); } } },
  /** 洗澡：蹲進淺水，把頭埋進水裡再甩起，同時拍翅潑水；身體只沉到水面剛好蓋過腹部 */
  bathe: { d: [2.6, 4], start: b => { b.dipN = -1; }, f(g, k, b, t) { const e = pulse(k, .1, .88), H = b.rig.hip, low = Math.max(.12, (b.place.pool?.depth || 0) / b.rig.scale + .03), c = (t * 1.05 + b.seed) % 1, dip = Math.sin(Math.min(1, c / .42) * PI), fl = smooth(.3, .45, c) * (1 - smooth(.88, 1, c)); g.y -= Math.max(0, H - low) * e; g.pitch = (.08 - .3 * dip + .22 * fl) * e + g.pitch * (1 - e); g.lean += .55 * dip * e; g.headPitch += (.75 * dip - .3 * fl) * e; g.headYaw = S(t * 21) * .3 * fl * e; g.wing = (.16 + .36 * fl) * e; g.flap = (-.1 + S(t * 38) * .4) * fl * e; g.roll = (S(t * 38) * .07 * fl + S(t * 2.1 + b.seed) * .16) * e; g.squash = .12 * e; g.tailFan = 1 + .7 * e; g.tailUp += .12 * fl * e; g.tailYaw = S(t * 19) * .22 * fl * e; g.quick = 1; const n = Math.floor(t * 6); if (n !== b.dipN && e > .5) { b.dipN = n; if (fl > .5) b.spray(3); if (n % 4 === 0) b.spray(0); } } },
  /** 出水後蓬起羽毛、快速甩乾 */
  shake: { d: [1.3, 2], start: b => { b.dipN = -1; }, f(g, k, b, t) { const e = smooth(.08, .2, k) * (1 - smooth(.6, .74, k)), q = S(t * 44); g.squash = .16 * pulse(k, .1, .85); g.roll = q * .2 * e; g.headRoll = -q * .45 * e; g.wing = .2 * e; g.flap = q * .22 * e; g.tailFan = 1 + .5 * e; g.tailYaw = q * .18 * e; g.quick = 1; const n = Math.floor(t * 8); if (n !== b.dipN && e > .4) { b.dipN = n; b.spray(2, true); } } },
  /** 擠在一起時往同伴身上靠、蹭一蹭 */
  snuggle: { d: [1.6, 3.2], f(g, k, b, t) { const e = pulse(k, .2, .8), s = b.huddle?.lean || 0, q = S(t * 9) * (S(t * 2.3) > 0 ? 1 : 0); g.roll = -s * (.1 + q * .035) * e; g.headRoll = -s * (.3 + q * .12) * e; g.headYaw = s * .35 * e; g.headPitch += .1 * e; g.neck -= .1 * e; g.squash = .06 * e; g.wing = .04 * e * Math.abs(q); } },
  hang: { d: [1.8, 3], perch: true, f(g, k, b, t) { const e = pulse(k, .14, .84); g.hang = e; g.headPitch -= .5 * e; g.lean += .35 * e; g.bill = e * .4 * (S(t * 13) > .2); g.pitch = g.pitch * (1 - e) + .15 * e; } },
  freeze: { d: [4, 9], f(g, k, b) { g.still = 1; if (b.id === 'nightheron') { g.neck = .72; g.headYaw = 0; } } },
  neck: { d: [2.6, 4], f(g, k, b, t) { const e = pulse(k, .3, .7); g.neck = 1 + .75 * e; g.lean += .3 * e; g.headYaw = S(t * 2) * .3 * e; g.pitch += .1 * e; } },
  worm: { d: [4.2, 5.2], ground: true, f(g, k, b, t) { // 盯住 → 伸頸 → 快啄 → 拉出蚯蚓吞下
    const aim = smooth(0, .3, k) * (1 - smooth(.46, .5, k)), hit = smooth(.46, .5, k) * (1 - smooth(.58, .7, k)), eat = smooth(.66, .74, k) * (1 - smooth(.95, 1, k));
    g.lean += 1.0 * aim + 1.5 * hit; g.pitch -= .12 * aim + .62 * hit; g.neck += .3 * aim + .75 * hit; g.headPitch += .3 * aim + .65 * hit - .5 * eat; g.bill = hit * .4 + eat * (S(t * 12) * .3 + .3); b.prop('worm', k > .52 && k < .92); } },
  hoot: { d: [2.2, 3], voiced: 1, f(g, k, b, t) { const e = b.env ? b.env() : pulse(k, .15, .6); g.throat = .7 * e; g.headPitch += .16 * e; g.squash = -.05 * e; g.pitch -= .08 * e; } },
  headturn: { d: [2.6, 5], start: b => { b.turn = pick([-1, 1]) * rand(1.4, 2.7); }, f(g, k, b) { g.headYaw = b.turn * pulse(k, .18, .8); g.headRoll = .2 * S(k * 6); } },
  drum: { d: [1.1, 2.2], f(g, k, b, t) { const e = S(t * 5.2) > -.2 ? 1 : 0, q = .5 + .5 * S(t * 62); g.lean += e * (.5 - q * .75); g.headPitch += e * (.05 + q * .2); g.fast = 1; } },
  upend: { d: [3, 5], water: true, f(g, k, b, t) { const e = pulse(k, .14, .86); g.pitch = .1 * (1 - e) - 1.42 * e; g.y -= .12 * e; g.lean += .3 * e; g.legL = S(t * 12) * .5 * e; g.legR = -S(t * 12) * .5 * e; g.tailYaw = S(t * 10) * .2 * e; } },
  still: { d: [1.5, 4], start: b => { b.lookYaw = rand(-.5, .5); b.lookRoll = 0; b.lookPitch = rand(.1, .35); }, f() {} },
  nod: { d: [.7, 1.3], f(g, k, b, t) { const q = Math.max(0, S(t * 10)); g.neck += .28 * q; g.headPitch -= .12 * q; g.tailUp += .25 * q; } },
  hunch: { d: [6, 12], f(g, k, b, t) { g.still = 1; g.neck = .5; g.pitch += .1; g.headPitch += .12; g.squash = .04 + S(t * 1.8) * .01; } },
  /** 鷺科捕魚：伸頸瞄準 → 快速戳刺 → 叼起吞下（不一定每次都抓到） */
  stab: { d: [3.4, 5.2], ground: true, start: b => { b.lucky = rand() < .6; b.hitDone = false; }, f(g, k, b, t) {
    const aim = smooth(0, .3, k) * (1 - smooth(.5, .53, k)), hit = smooth(.5, .53, k) * (1 - smooth(.56, .66, k)), eat = smooth(.64, .74, k) * (1 - smooth(.93, 1, k)); g.still = 1;
    g.lean += .85 * aim + 1.55 * hit; g.pitch -= .1 * aim + .5 * hit; g.neck = .8 + .15 * aim + .95 * hit; g.headPitch += .45 * aim + .6 * hit - (b.lucky ? .55 : .1) * eat; g.bill = hit * .3 + (b.lucky ? eat * (.25 + .2 * S(t * 13)) : 0);
    if (hit > .5 && !b.hitDone) { b.hitDone = true; b.ripple(1.15, .7, true); } b.prop('fish', b.lucky && k > .54 && k < .9); } },
  /** 小白鷺抖腳擾動水底 */
  stir: { d: [2.4, 4.4], ground: true, f(g, k, b, t) { const e = pulse(k, .15, .88); g.lean += .5 * e; g.headPitch += .55 * e; g.neck = 1 - .15 * e; g.legL = (.3 + S(t * 36) * .13) * e; g.y += S(t * 36) * .004 * e; if (Math.floor(t * 2.5) !== b.stirN) { b.stirN = Math.floor(t * 2.5); b.ripple(.25, .35); } } },
  /* ---- 灘地與林下的覓食 ---- */
  dab: { d: [.5, 1], f(g, k, b) { const e = smooth(0, .35, k) * (1 - smooth(.6, 1, k)); down(g, b, e); g.bill = e * .3 * (k > .4); g.tailUp += .1 * e; g.quick = 1; } },
  /** 縫紉機式：低著頭快速連啄，邊啄邊往前挪 */
  stitch: { d: [2.4, 5], f(g, k, b, t, dt) { const e = pulse(k, .08, .93); down(g, b, e, .16 + .16 * S(t * 24 + b.seed * 6)); g.quick = 1; b.creep(g, .12, dt); } },
  /** 掃水濾食：嘴放進水裡左右掃，邊掃邊走 */
  sweep: { d: [4, 8], f(g, k, b, t, dt) { const e = pulse(k, .1, .92); down(g, b, e); g.headYaw = S(t * 3.3 + b.seed) * .75 * e; g.roll += S(t * 3.3 + b.seed) * .05 * e; g.bill = .22 * e; b.creep(g, .17, dt); if (Math.floor(t * 1.1) !== b.stirN) { b.stirN = Math.floor(t * 1.1); b.ripple(.3, .3, false, b.size * .5); } } },
  /** 鴨子貼水濾食，繞著圈子慢慢游 */
  filter: { d: [4, 9], water: true, start: b => { b.spin = pick([-1, 1]) * rand(.25, .7); }, f(g, k, b, t, dt) { const e = pulse(k, .1, .92); g.lean += 1.35 * e; g.headPitch += .28 * e; g.neck += .1 * e; g.headYaw = S(t * 4 + b.seed) * .5 * e; g.bill = (.12 + .12 * Math.abs(S(t * 13))) * e; g.still = 1; b.creep(g, .2, dt, b.spin); } },
  /** 中杓鷸：彎嘴探洞，掏出螃蟹甩一甩吞下 */
  probe: { d: [3.6, 5.4], start: b => { b.lucky = rand() < .55; }, f(g, k, b, t) { const dig = smooth(0, .15, k) * (1 - smooth(.55, .62, k)), eat = smooth(.62, .7, k) * (1 - smooth(.94, 1, k)); down(g, b, dig, .12 + .1 * S(t * 8)); g.headRoll = S(t * 5) * .35 * dig; if (b.lucky) { g.headYaw += S(t * 17) * .35 * eat * (k < .84); g.headPitch -= .5 * eat * (k > .84); g.bill = eat * (.15 + .25 * (S(t * 13) > 0)); } b.prop('crab', b.lucky && k > .56 && k < .93); } },
  /** 翻石鷸：嘴插到石頭下面一掀，再啄底下的蟲 */
  flip: { d: [1.8, 2.8], ground: true, f(g, k, b, t) { const a = smooth(0, .18, k) * (1 - smooth(.8, 1, k)), lift = smooth(.3, .46, k) * (1 - smooth(.5, .58, k)); down(g, b, a, lift * .3 + (k > .58 ? .12 + .12 * S(t * 18) : 0)); g.headPitch -= .5 * lift; g.quick = 1; b.pebble(k); } },
  /** 扒落葉：左右腳輪流往後撥，再低頭看 */
  scratch: { d: [2.2, 3.8], ground: true, f(g, k, b, t) { const e = pulse(k, .1, .9), dig = k < .55 ? 1 : 0, q = Math.max(0, S(t * 13)); if (dig) { g.legL = (S(t * 6.5) > 0 ? .9 * q : 0) * -e; g.legR = (S(t * 6.5) <= 0 ? .9 * q : 0) * -e; g.pitch -= .12 * e; g.y += .02 * q; g.lean += .35 * e; g.headPitch += .3 * e; if (q > .9 && !b.kick) { b.kick = 1; b.leaves(); } if (q < .2) b.kick = 0; } else down(g, b, e, .16 + .16 * S(t * 12)); } },
  /** 藍腹鷴挺身抖翅 */
  flap: { d: [1.3, 1.9], f(g, k, b, t) { const e = pulse(k, .2, .8); g.pitch += .75 * e; g.neck += .2 * e; g.wing = .75 * e; g.flap = S(t * 42) * .5; g.tailUp += .2 * e; g.quick = 1; } },
  /** 白尾鴝展尾，露出尾基白斑 */
  fan: { d: [1.4, 2.6], f(g, k, b, t) { const e = pulse(k, .15, .8), q = .5 + .5 * S(t * 5); g.tailFan = 1 + 2.2 * e * q; g.tailUp += .3 * e * q; g.wing = 0; g.quick = 1; } },
  /** 翠鳥叼魚回枝：左右甩打後仰頭吞下 */
  bash: { d: [2.6, 3.4], f(g, k, b, t) { const q = 1 - smooth(.6, .66, k), up = smooth(.68, .76, k) * (1 - smooth(.95, 1, k)); g.headYaw = S(t * 13) * .85 * q; g.headPitch += (.3 + .2 * Math.abs(S(t * 13))) * q - .75 * up; g.bill = .12 + .3 * up * (S(t * 14) > 0); b.prop('fish', k < .86); } },
  /** 褐河烏：一蹲一蹲地上下點身 */
  bob: { d: [1.2, 2.6], f(g, k, b, t) { const q = Math.max(0, S(t * 9)); g.squash += .16 * q; g.y -= .06 * q; g.pitch += .1 * q; g.tailUp += .25 * q; g.quick = 1; } },
  /** 野鴿求偶：鼓起喉嚨、壓低尾羽繞著圈子走，邊轉邊鞠躬 */
  court: { d: [3.4, 5.4], voiced: 1, ground: true, start: b => { b.spin = pick([-1, 1]); }, f(g, k, b, t, dt) { const e = pulse(k, .1, .9), q = .5 + .5 * S(t * 4.6); g.throat = 1.5 * e; g.neck += .16 * e; g.pitch += (.3 - q * .5) * e; g.headPitch += .35 * q * e; g.tailUp = -.15 * e; g.tailFan = 1 + .7 * e; g.still = 1; b.faceTo = b.yaw + b.spin * .16 * e; b.ph = (b.ph || 0) + dt * 11; g.legL = S(b.ph) * .4 * e; g.legR = -g.legL; } },
  /** 火冠戴菊：在枝梢前懸停啄蟲 */
  hover: { d: [1.3, 2.4], perch: true, f(g, k, b, t) { const e = pulse(k, .15, .85); g.wing = e; g.flap = S(t * 66) * .62 * e; g.y += (.42 + .05 * S(t * 5)) * e; g.pitch += .35 * e; g.legL = g.legR = .9 * e; g.bill = e * (S(t * 9) > .5) * .4; g.tailFan = 1 + .5 * e; g.quick = 1; } },
  sleep: { d: [9, 16], f(g, k, b, t) { g.sleep = 1; g.neck = .5; g.headPitch += .28; g.headYaw = b.side * .5; g.squash = .07 + S(t * 1.6) * .014; g.pitch -= .08; g.still = 1; } },
};
