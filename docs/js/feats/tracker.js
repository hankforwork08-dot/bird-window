/**
 * 成就紀錄：拍照時看照片裡的鳥正在做什麼。
 * 動作前後 GRACE 秒內拍到都算：剛做完的看 did 時間；快要做的先放進 waiting，等牠真的做了再補算。
 * 紀錄存在使用者自己的瀏覽器（localStorage），換場景、重開都還在。
 */
import { FEATS, targets, need } from './list.js';
import { DEEDS } from './deeds.js';
export const GRACE = 2.5;
const KEY = 'birdwindow.feats.v1', byBird = {};
for (const f of FEATS) for (const t of targets(f)) (byBird[t.bird] ||= []).push({ f, ...t });
/** { 成就 id: { 鳥 id: 拍到的時間 } }，格式不對的資料直接略過 */
export const record = (() => { const ok = {}; try { const d = JSON.parse(localStorage.getItem(KEY)) || {}; for (const f of FEATS) for (const t of targets(f)) { const at = d[f.id]?.[t.bird]; if (Number.isFinite(at)) (ok[f.id] ||= {})[t.bird] = at; } } catch { } return ok; })();
export const gotPart = (f, bird) => !!record[f.id]?.[bird];
export const progress = f => Math.min(need(f), Object.keys(record[f.id] || {}).length);
export const isDone = f => progress(f) >= need(f);

export class FeatTracker {
  /** on({ f, bird, does, done })：每拍到一項新的就通知一次 */
  constructor(on) { this.on = on; this.clock = 0; this.did = new WeakMap(); this.waiting = []; this.birds = []; }
  update(dt) {
    this.clock += dt;
    for (const b of this.birds.birds || []) for (const t of byBird[b.id] || []) if (DEEDS[t.deed](b)) { let d = this.did.get(b); if (!d) this.did.set(b, d = {}); d[t.deed] = this.clock; }
    this.waiting = this.waiting.filter(w => { if (DEEDS[w.t.deed](w.b)) { this.win(w.t); return false; } return this.clock < w.until; });
  }
  /** list 照片裡看得見的鳥，at 按下快門的時刻（產生照片要一點時間，不能用現在算） */
  shoot(list, at = this.clock) { for (const b of list) for (const t of byBird[b.id] || []) { if (gotPart(t.f, b.id)) continue; if (DEEDS[t.deed](b) || at - (this.did.get(b)?.[t.deed] ?? -99) <= GRACE) this.win(t); else this.waiting.push({ b, t, until: at + GRACE }); } }
  win(t) {
    if (gotPart(t.f, t.bird)) return; const had = isDone(t.f); (record[t.f.id] ||= {})[t.bird] = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(record)); } catch { }
    if (!had) this.on({ ...t, done: isDone(t.f) });
  }
}
