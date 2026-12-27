/**
 * 特殊事件與群體行為（混入 BirdSystem）：
 *   soar 猛禽盤旋   wave 鳥浪   mobbing 圍攻貓頭鷹   file 魚貫飛行   turf 驅趕同類
 * 規則參數一律寫在各場景的 …Rules.js，這裡只有做法。
 */
import * as THREE from 'three';
import { Bird } from './bird.js';
import { rand, randInt, pick } from './util.js';
const V = THREE.Vector3, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), shuffle = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
/** 猛禽飛近、飛遠各花幾秒 */
const IN = 7, OUT = 8;

export const EVENTS = {
  /* ---------- 猛禽盤旋：進場 → 繞幾圈鳴叫 → 離開。小鳥不驚飛，只安靜一下 ---------- */
  soar(id, r) {
    const have = this.birds.filter(b => b.id === id); if (have.length) return have[0]; const n = randInt(...r.group), s = pick([-1, 1]), O = r.orbit; let first;
    for (let i = 0; i < n; i++) { const b = new Bird(id, r, this.place); b.sys = this; this.birds.push(b); this.engine.scene.add(b.obj); b.flying = true; b.flight = { to: b.pos }; b.p.wing = 1; b.pos.set(O.far[0] * s, O.far[1] + i * .9, O.far[2]); b.orb = { t: -i * 1.6, s, y: i * .9, r: 1 - i * .18, call: 0, end: IN + O.loops * 6.283 / O.w }; b.update = dt => this.flySoar(b, O, dt); first ||= b; }
    this.later(3.5, () => this.hush()); this.on('soar', first.info.name); return first;
  },
  flySoar(b, O, dt) {
    const o = b.orb, g = b.p, dir = o.s > 0 ? 0 : Math.PI, q = new V(); o.t += dt; b.age += dt; const t = Math.max(0, o.t);
    const circ = k => { const a = k * O.w * o.s + dir; return new V(O.c[0] + Math.cos(a) * O.r[0] * o.r, O.c[1] + o.y + Math.sin(k * .5) * .35, O.c[2] + Math.sin(a) * O.r[1] * o.r); };
    // 從天邊的小點飛近、離開時再變回小點，不從兩側的樹後面進出；接上圓圈的地方順著切線，速度才不會頓一下
    const glide = (k, near, k0, sec, side) => { const e = .01, lead = circ(k0 + e).sub(circ(k0 - e)).multiplyScalar(sec / 3 / (2 * e)), P = circ(k0), F = new V(O.far[0] * side, O.far[1] + o.y, O.far[2]); return new THREE.CubicBezierCurve3(F, F.clone().lerp(P, .4), near < 0 ? P.clone().sub(lead) : P.clone().add(lead), P).getPoint(k, q); };
    if (t < IN) glide(t / IN, -1, 0, IN, o.s); else if (t < o.end) q.copy(circ(t - IN)); else { const k = (t - o.end) / OUT; glide(Math.max(0, 1 - k), 1, o.end - IN, OUT, -o.s); if (k >= 1) b.gone = true; }
    const v = q.clone().sub(b.pos), turn = v.lengthSq() > 1e-8 ? wrap(Math.atan2(v.x, v.z) - b.yaw) : 0; b.yaw += turn * Math.min(1, dt * 5); b.pos.copy(q);
    const on = t > IN && t < o.end, flap = Math.sin(t * .8) > .86; g.wing = 1; g.fold = 0; g.flap = flap ? Math.sin(t * 13) * .5 + .15 : .2 + Math.sin(t * 1.7) * .03; g.pitch = .06; g.roll += ((on ? -.38 * o.s : 0) - g.roll) * Math.min(1, dt * 2); g.legL = g.legR = 1.4; g.tailFan = 1.7; g.tailYaw = b.rule.twist ? Math.sin(t * 1.9) * .35 : 0; g.lean = .85; g.headPitch = .25; g.headYaw = Math.sin(t * .8) * .3; g.bill = b.env ? b.env() : 0;
    if (t > 2.5 && t < o.end && (o.call -= dt) <= 0) { o.call = rand(4.5, 6.5); this.voice?.call(b); } b.apply();
  },
  /** 全場暫時安靜：停下手邊的事，定住不動幾秒 */
  hush(sec = 5) { this.quiet = sec; for (const b of this.birds) if (!b.flying && !b.leaving && !b.asleep && !b.scripted && !b.swimming) { b.walkTo = b.hop = null; b.next = null; b.play('freeze'); b.action.d = rand(sec * .8, sec * 1.3); } },

  /* ---------- 鳥浪：幾種小鳥混群一起來、一起穿過樹冠、又突然全部離開 ---------- */
  updateWave(dt) {
    const C = this.rules.wave; if (!C) return; const W = this.wave;
    if (W) { W.t -= dt; this.pause = Math.max(this.pause, .5); if ((W.step -= dt) <= 0 && W.t > 5) { W.step = rand(5, 7); W.x += W.s * 2.6; this.waveFlow(W); } if (W.t <= 0) { for (const f of W.flocks) if (!f.gone) this.leaveFlock(f); this.wave = null; this.waveIn = rand(...C.every); this.pause = 3; } return; }
    if (this.period === '夜晚') return; if ((this.waveIn = (this.waveIn ?? rand(...C.first)) - dt) > 0) return; if (this.guard || this.pause > 0 || this.hawk || !this.startWave()) this.waveIn = 6;
  },
  startWave() {
    const C = this.rules.wave, S = this.species(), ids = []; for (const id of shuffle(Object.keys(C.ids))) if ((S.has(id) || S.size < this.rules.maxSpecies) && this.count(id) < this.rules.birds[id].limit) { S.add(id); ids.push(id); } if (ids.length < C.min) return false;
    const s = pick([-1, 1]), W = this.wave = { t: rand(...C.stay), step: 6, s, x: -s * 3.4, flocks: [] }; this.entry = -s; ids.forEach((id, i) => this.queue.push({ t: i * .8 + .1, f: () => { if (this.wave !== W) return; this.entry = -s; const b = this.spawn(id, { n: C.ids[id], near: new V(W.x, 2, -8) }); this.entry = 0; if (b) { b.flock.left = 999; W.flocks.push(b.flock); } } })); this.entry = 0; this.on('wave'); return true;
  },
  /** 混群往同一個方向，一棵樹一棵樹地移動 */
  waveFlow(W) { const at = new V(Math.max(-4, Math.min(4, W.x)), 2, -8); for (const f of W.flocks) for (const b of f.birds) if (!b.flying && !b.leaving && !b.scripted) b.later(rand(0, 2), () => { if (b.flying || b.leaving) return; const d = this.freePerch(b.rule.home, at, 3, b.size, b.rule); if (d) b.fly(d); }); },

  /* ---------- 圍攻：小鳥聚到白天露面的小貓頭鷹旁邊叫鬧，直到牠飛走 ---------- */
  startMob(owl, gang) {
    owl.scripted = true; this.mobbed = owl; owl.walkTo = null; const at = owl.pos.clone(); this.on('mob', owl.info.name);
    gang.forEach((b, i) => { b.scripted = true; b.later(.1 + i * .45, () => { if (b.leaving || b.gone) return; const d = this.freePerch(this.rules.mobPerches, at, 2.1, b.size, b.rule); const yell = q => { q.scripted = false; q.riot = 8; q.faceTo = Math.atan2(at.x - q.pos.x, at.z - q.pos.z); q.next = 'sing'; q.wait = 0; }; d ? b.fly(d, yell, { speed: 6 }) : yell(b); }); });
    owl.later(1.5, () => owl.play('headturn')); owl.later(5, () => { if (!owl.leaving) owl.play('headturn'); }); owl.later(rand(9, 11), () => { this.mobbed = null; owl.scripted = false; if (owl.flock) owl.flock.gone = true; this.leave(owl, 0, true); });
  },

  /* ---------- 魚貫：前一隻飛了，後面的才一隻一隻跟上 ---------- */
  fileMove(f) { const L = f.birds.filter(b => !b.leaving && !b.flying && !b.asleep && !b.scripted), home = f.birds[0].rule.home; if (!L.length) return; const d = this.freePerch(home, null, 0, L[0].size); if (!d) return; const at = d.pos.clone(), via = [new V((L[0].pos.x + at.x) / 2, Math.max(L[0].pos.y, at.y) + .5, (L[0].pos.z + at.z) / 2 - .6)]; L.forEach((b, i) => b.later(i * .75, () => { if (b.leaving || b.flying) return; const q = i ? this.freePerch(home, at, 2.4, b.size) : d.bird ? null : d; if (q) b.fly(q, null, { path: via.map(p => p.clone()), speed: 4.2 }); })); },

  /* ---------- 地盤：趕走靠太近的同類 ---------- */
  chase(b, still) { const T = b.rule.turf || [b.id], m = still.find(q => q !== b && T.includes(q.id) && !q.asleep && q.pos.distanceTo(b.pos) < 5); if (!m) return false; const to = this.freePerch(m.rule.home, null, 0, m.size, m.rule), at = m.pos.clone(), home = b.perch; if (!to) return false; m.fly(to, null, { speed: 6.5 }); b.fly({ pos: at.add(new V(0, .2, 0)), kind: 'air' }, () => { const d = home && !home.bird ? home : this.freePerch(b.rule.home, null, 0, b.size, b.rule); if (d) b.fly(d, q => { q.next = this.voiceOf(b.rule); }); else this.leave(b); }, { speed: 7, arc: .25 }); return true; },
  later(t, f) { this.queue.push({ t, f }); },
};
