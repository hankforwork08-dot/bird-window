/**
 * 同一根枝條上擠成一團（混入 BirdSystem）：同種的鳥停在同一根枝條時，
 * 兩側的鳥各跳各的，一小步一小步往中間靠，直到身體貼著身體；中間有鳥飛走，旁邊的會再補上來。
 * 誰會擠、多久跳一步寫在場景 Rules 的 huddle；枝條要在停棲點附上 line 與 k（見 park.js 的 limb）。
 *   start 停好後隔幾秒開始靠過去   gap 每一步間隔秒   act 擠著時的動作權重
 * 途中隔著別種鳥就不越過去，兩邊各自擠。
 */
import { rand, pick, clamp, weighted } from './util.js';
const TICK = .1, EPS = .001;
/** 一隻鳥收翅時的身寬，略小一點讓羽毛真的碰在一起 */
const wide = b => b.rig.R * b.rig.scale * 1.74, room = (a, b) => (wide(a) + wide(b)) / 2;
export const HUDDLE = {
  updateHuddle(dt) {
    if ((this.huddleIn = (this.huddleIn || 0) - dt) > 0) return; this.huddleIn = TICK;
    const lines = new Map(), kept = new Set();
    for (const b of this.birds) if (b.perch?.line && !b.leaving && !b.gone) lines.has(b.perch.line) ? lines.get(b.perch.line).push(b) : lines.set(b.perch.line, [b]);
    for (const on of lines.values()) {
      on.sort((a, b) => a.perch.k - b.perch.k);
      for (let i = 0, j; i < on.length; i = j) { for (j = i + 1; j < on.length && on[j].id === on[i].id;) j++; if (on[i].rule.huddle && j - i > 1) { const run = on.slice(i, j); run.forEach(b => kept.add(b)); this.gather(run); } }
    }
    for (const b of this.birds) if (b.huddle && !kept.has(b)) b.huddle = null;
  },
  /** run 依枝條順序排好；正中間那隻不動，其他的往牠靠 */
  gather(run) {
    const L = run[0].perch.line, C = run[0].rule.huddle, mid = (run.length - 1) >> 1, space = i => (run[i + 1].perch.k - run[i].perch.k) * L.len - room(run[i], run[i + 1]);
    run.forEach((b, i) => {
      if (b.flying) return; const h = b.huddle ||= { wait: rand(...C.start), face: rand(-.13, .13), snug: false }, near = [i > 0 && !run[i - 1].flying && !run[i - 1].hop && space(i - 1) < EPS, i < run.length - 1 && !run[i + 1].flying && !run[i + 1].hop && space(i) < EPS], was = h.snug;
      if (b.hop) return; h.snug = near[0] || near[1]; h.to = near[0] && near[1] ? 0 : near[0] ? -1 : 1; if (h.snug && !was) this.faceBranch(b, 0, h.face);
      if (i === mid) return; const s = i < mid ? 1 : -1, gap = space(s > 0 ? i : i - 1); if (gap < EPS || (h.wait -= TICK) > 0 || b.asleep || b.scripted || b.action?.voiced) return;
      const w = wide(b), step = w * rand(.55, 1.15); h.wait = rand() < .2 ? rand(1, 2) : rand(...C.gap); this.shuffle(b, s, gap - step < w * .25 ? gap : step);
    });
  },
  /** 沿著枝條跳一小步，停棲點跟著鳥走 */
  shuffle(b, s, step) {
    const old = b.perch, L = old.line, k = clamp(old.k + s * step / L.len), p = { ...old, ...L.at(k), k, bird: b }; p.pos.y -= .01; // 和飛下來停好的高度一致，整排才會齊
    b.release(); b.perch = b.dest = p; b.action = null; b.hop = { a: b.pos.clone(), b: p.pos.clone(), t: 0, d: rand(.15, .2), h: b.size * rand(.16, .26) }; this.faceBranch(b, s * .65);
  },
  /** 橫站在枝條上、面向窗戶；turn 為往枝條前後方向側身多少 */
  faceBranch(b, turn, extra = 0) { const d = b.perch.dir; let x = d.z, z = -d.x; if (z < 0) { x = -x; z = -z; } b.faceTo = Math.atan2(x + d.x * turn, z + d.z * turn) + extra; },
  /** 擠著時做什麼：貼到同伴才會磨蹭，左右張望的幅度小一點，嘴才不會戳到隔壁 */
  cuddle(b) {
    const h = b.huddle, n = weighted(b.rule.huddle.act); if (n === 'snuggle' && h.snug) { const d = b.perch.dir, s = h.to || pick([-1, 1]); h.lean = Math.sign((d.x * Math.cos(b.yaw) - d.z * Math.sin(b.yaw)) * s) || 1; }
    b.play(n === 'snuggle' && !h.snug ? 'look' : n); if (h.snug) b.lookYaw = clamp(b.lookYaw, -.8, .8);
  },
  /** 這個停棲點是不是已經被擠在旁邊的鳥佔掉 */
  squeezed(p, size) { return !!p.line && this.birds.some(o => o.huddle && !o.leaving && o.perch !== p && o.perch?.line === p.line && o.perch.pos.distanceTo(p.pos) < (o.size + size) * .45); },
};
