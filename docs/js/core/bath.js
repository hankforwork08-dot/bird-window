/**
 * 樹樁水池洗澡（混入 BirdSystem）：飛到盆緣張望 → 跳進水裡洗幾輪 → 跳回盆緣抖水 → 飛回枝頭理毛。
 * 途中遇到整群驚飛就跟著飛走；鳥浪快離開時不開始洗。
 * 誰會洗、多久一次寫在場景 Rules 的 bath；水池由場景的 pool 提供。兩者缺一就完全不作用。
 */
import { rand, randInt, pick } from './util.js';
export const BATH = {
  updateBath(dt) {
    const C = this.rules.bath, P = this.place.pool; if (!C || !P || this.period === '夜晚' || this.quiet > 0) return;
    if ((this.bathIn = (this.bathIn ?? rand(...C.first)) - dt) > 0) return; this.bathIn = rand(...C.every);
    const ready = this.birds.filter(b => C.birds.includes(b.id) && this.canBathe(b)); if (!ready.length) { this.bathIn = 4; return; }
    const lead = pick(ready), n = randInt(...C.group); [lead, ...ready.filter(b => b !== lead && b.flock === lead.flock)].slice(0, n).forEach((b, i) => this.later(i * rand(.6, 1.3), () => this.bathe(b)));
  },
  canBathe(b) { return !b.flying && !b.leaving && !b.gone && !b.asleep && !b.scripted && !b.hop && !b.trunkMode && b.age > 4 && b.flock && !b.flock.gone && b.flock.left > 12 && (!this.wave || this.wave.t > 22) && b.age - (b.bathedAt ?? -99) > 45; },
  bathe(b) {
    if (!this.canBathe(b)) return false; const P = this.place.pool, busy = this.birds.filter(o => o.bath && !o.leaving);
    const spot = pick(P.spots.filter(s => busy.every(o => o.bath.spot.pos.distanceTo(s.pos) > (o.size + b.size) * .45)).filter((s, _, l) => b.size < .25 || s === P.spots[0] || !l.includes(P.spots[0]))); if (!spot) return false; // 大一點的鳥優先站中間
    const rims = P.rims.filter(q => busy.every(o => o.bath.rim.pos.distanceTo(q.pos) > (o.size + b.size) * .4)).sort((p, q) => p.pos.distanceTo(spot.pos) - q.pos.distanceTo(spot.pos)), rim = pick(rims.slice(0, 3)); if (!rim) return false;
    const B = b.bath = { spot, rim }, step = (t, f) => b.later(t, () => { if (b.bath === B && !b.leaving && !b.flying && !b.gone) f(); });
    const hop = to => { b.action = null; b.faceTo = Math.atan2(to.x - b.pos.x, to.z - b.pos.z); b.hop = { a: b.pos.clone(), b: to.clone(), t: 0, d: .3, h: .05 + b.size * .15 }; };
    b.scripted = true; b.walkTo = b.action = b.next = null; b.bathedAt = b.age;
    const wash = n => { b.faceTo = pick([-1, 1]) * rand(.5, 1.5); b.play('bathe'); step(b.action.d + rand(.25, .7), () => n > 1 ? wash(n - 1) : out()); };
    const out = () => { hop(rim.pos); step(.45, () => { b.faceTo = pick([-1, 1]) * rand(.5, 1.4); b.play('shake'); step(b.action.d + rand(.2, .6), home); }); };
    const home = () => { b.bath = null; b.scripted = false; b.bathedAt = b.age; const d = this.freePerch(b.rule.home, null, 0, b.size, b.rule); d ? b.fly(d, q => { q.next = 'preen'; }) : this.leave(b); };
    b.fly({ pos: rim.pos, kind: 'rim' }, () => { b.play('look'); step(rand(.6, 1.5), () => { hop(spot.pos); step(.32, () => { this.splash.spray(b.pos, P.y, b.size, 5); this.splash.ring(b.pos, P.y, .09, .5); }); step(.6, () => wash(randInt(2, 3))); }); }); return true;
  },
};
