/**
 * 帶雛鳥（混入 BirdSystem）：場景 Rules 寫了 brood: [最少, 最多] 的鳥，帶頭的那隻身後會跟著雛鳥。
 * 親鳥走過的路記成一串腳印，雛鳥沿著腳印排隊跟，所以會繞過石頭與樹；親鳥停下來，雛鳥就在腳邊找東西吃，
 * 親鳥扒開落葉時會湊過去；親鳥睡了就靠過去睡，親鳥躲進草叢就跟著鑽進去。
 * 雛鳥是 mom 有值的 Bird：不算進數量上限、不會自己離開、不發出成鳥的叫聲。同一種鳥一次只有一窩。
 */
import * as THREE from 'three';
import { Bird } from './bird.js';
import { rand, randInt, pick, clamp } from './util.js';
const STEP = .04, KEEP = 90, CHICK = { brood: null, duet: false, callFirst: false, shy: false, nod: 0, flick: 0, space: .1, tempo: [.15, .9] };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** 第 i 隻雛鳥該離親鳥多遠（沿著腳印） */
const slot = (mom, size, i) => mom.size * .55 + size * (.35 + i * 1.15);

export const BROOD = {
  /** 帶頭的成鳥登場時呼叫：雛鳥等牠走出一段路，再一隻一隻從同一個地方鑽出來 */
  hatch(mom) { const n = mom.rule.brood; if (!n || this.birds.some(b => b.id === mom.id && (b.mom || b.eggs))) return; mom.trail = [mom.pos.clone()]; mom.eggs = randInt(...n); mom.kids = 0; },
  /** 沿腳印往回走 s 公尺的位置；腳印不夠長時停在最早的一個 */
  behind(mom, s, out) { let a = mom.pos; for (let i = mom.trail.length - 1; i >= 0; i--) { const b = mom.trail[i], d = flat(a, b); if (d >= s) return out.copy(a).lerp(b, d ? s / d : 0); s -= d; a = b; } return out.copy(a); },
  addChick(mom) {
    const c = new Bird(mom.id, { ...mom.rule, ...CHICK }, this.place, 'chick'); c.sys = this; c.mom = mom; c.flock = mom.flock; c.nth = mom.kids++; mom.eggs--; c.dest = { kind: mom.rule.home[0] }; c.onGround = true;
    c.pos.copy(mom.trail[0]); c.yaw = mom.yaw; c.pos.y = c.floor(); this.birds.push(c); this.engine.scene.add(c.obj);
  },
  updateBrood(dt) {
    for (const m of this.birds) if (m.trail) {
      const T = m.trail; if (flat(m.pos, T.at(-1)) > STEP) { T.push(m.pos.clone()); if (T.length > KEEP) T.shift(); }
      if (m.leaving) m.eggs = 0; else if (m.eggs && (this.hatchIn = (this.hatchIn || 0) - dt) <= 0 && (flat(m.pos, T[0]) > slot(m, m.size * .4, m.kids) || m.age > 4 + m.kids)) { this.hatchIn = .35; this.addChick(m); break; }
    }
    const kids = this.birds.filter(b => b.mom && !b.gone); for (const c of kids) this.follow(c, dt); if (kids.length) this.unstack(kids);
  },
  /** 親鳥在走就排隊跟上；離得太遠也會跑回來 */
  follow(c, dt) {
    const m = c.mom, base = c.rule.speed || .3;
    if (m.den || m.gone) { c.leaving = c.scripted = true; c.asleep = false; if (m.gone) { if (!c.home) { c.home = true; m.den ? c.go(m.den.clone(), Math.max(2, m.fast || 0), () => { c.gone = true; }) : c.hide(); } return; } }
    if (c.asleep) { if (m.asleep) return; c.asleep = false; c.action = null; }
    const s = slot(m, c.size, c.nth), walking = !!m.walkTo; this.behind(m, s, P); const d = flat(c.pos, P);
    if (!c.trailing && (walking ? d > c.size * .4 || flat(c.pos, m.pos) > s : flat(c.pos, m.pos) > m.size * 2.2 + .2)) c.trailing = true; else if (c.trailing && !walking && d < c.size * .5) { c.trailing = false; c.walkTo = null; c.wait = rand(.1, .7); }
    if (!c.trailing) return;
    // 目標放在隊伍位置前面一點，腳步才不會走走停停；落後越多跑越快。親鳥停下時走到位就好
    if (walking) this.behind(m, Math.max(m.size * .4, s - .16), P); const swim = c.swimming ? .4 : base, v = (walking ? (m.swimming ? .4 : base) * m.fast : 0) * (d > c.size * .3 || flat(c.pos, m.pos) > s ? 1 : .55) + d * 1.6;
    c.asleep = false; c.next = null; if (c.walkTo) c.walkTo.copy(P); else c.go(P.clone()); c.fast = clamp(v, .12, 1.6) / swim;
  },
  /** 雛鳥閒下來時做什麼（親鳥停著的時候） */
  forage(c) {
    const m = c.mom, near = flat(c.pos, m.pos), W = this.place.water, dig = m.action?.name === 'scratch' || m.action?.name === 'peck' || m.action?.name === 'dab';
    if (c.scripted || c.trailing) { c.wait = .2; return; }
    if (m.asleep) { if (near < m.size * .75 || c.tucked) { c.tucked = false; c.asleep = true; c.faceTo = m.yaw + rand(-.5, .5); return c.play('sleep'); } c.tucked = true; const a = m.yaw + Math.PI + (c.nth - 1) * .75, r = m.size * .55; return c.go(new THREE.Vector3(m.pos.x + Math.sin(a) * r, m.pos.y, m.pos.z + Math.cos(a) * r), 1.2); }
    if (!dig && Math.random() < .55 || dig && near < m.size && Math.random() < .7) return c.play(pick(['dab', 'dab', 'dab', 'look']));
    for (let i = 0; i < 8; i++) { // 找親鳥身邊的一小步；親鳥在扒東西就往牠嘴前湊
      const a = dig ? m.yaw + rand(-1.1, 1.1) : rand(6.283), r = dig ? m.size * rand(.55, .8) : m.size * rand(.6, 1.5), p = new THREE.Vector3(m.pos.x + Math.sin(a) * r, m.pos.y, m.pos.z + Math.cos(a) * r), h = this.place.heightAt(p.x, p.z);
      if (this.place.clear && !this.place.clear(c.pos, p)) continue; if (this.place.free && !this.place.free(p.x, p.z)) continue; if (Math.abs(h - m.pos.y) > .25 && !(W && c.rule.amphib && h < W.y)) continue; if (this.birds.some(b => b !== c && !b.flying && flat(b.here, p) < (b.size + c.size) * .4)) continue;
      c.next = 'dab'; return c.go(p, rand(1, 1.9));
    } c.play('look');
  },
  /** 雛鳥互相讓開，也不會站進成鳥身體裡 */
  unstack(kids) {
    for (const c of kids) for (const b of this.birds) {
      if (b === c || b.flying || b.gone || c.leaving) continue; const gap = (b.mom ? .42 : .34) * b.size + c.size * .3, d = flat(b.pos, c.pos); if (d >= gap) continue;
      const a = d > .001 ? Math.atan2(c.pos.x - b.pos.x, c.pos.z - b.pos.z) : c.seed, k = Math.min(.012, (gap - d) * (b.mom ? .15 : .3)), x = c.pos.x + Math.sin(a) * k, z = c.pos.z + Math.cos(a) * k; if (this.place.free && !this.place.free(x, z)) continue; c.pos.x = x; c.pos.z = z; if (!c.walkTo) c.pos.y = c.floor();
    }
  },
};
const P = new THREE.Vector3();
