/**
 * 鳥叫聲：哪隻鳥在叫，就播那種鳥的野外實錄。
 * 左右聲道跟著鳥在畫面裡的位置；音量與清晰度跟著鳥的實際遠近走，飛近變大、飛遠變小；嘴的開合讀同一段聲音的強弱。
 */
import * as THREE from 'three';
import { CALLS } from '../audio/manifest.js';
import { clamp, pick } from './util.js';

/** 夜晚只有夜行性的鳥會叫：領角鴞、黃嘴角鴞、褐林鴞、鵂鶹，以及夜鷺、黑冠麻鷺、台灣夜鷹 */
const NIGHT_CALLERS = new Set(['scopsowl', 'mountainscops', 'woodowl', 'owlet', 'blackcrowned', 'nightheron', 'nightjar']);
export const hushed = (period, id) => period === '夜晚' && !NIGHT_CALLERS.has(id);

export class Voice {
  constructor(camera, time) { this.camera = camera; this.time = time; time?.onChange(() => this.hush()); this.on = true; this.cache = new Map(); this.live = new Set(); this.last = {}; this.v = new THREE.Vector3(); }
  /** 瀏覽器規定要先有一次點擊才能出聲 */
  unlock() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { } // iPhone 切到靜音時也能出聲
    if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.ctx = new C(); this.master = this.ctx.createGain(); this.master.gain.value = this.on && !this.held ? 1 : 0; const c = this.ctx.createDynamicsCompressor(); c.threshold.value = -16; this.master.connect(c).connect(this.ctx.destination); }
    this.ctx.resume();
  }
  /** 打開圖鑑等頁面時，窗外的聲音先靜下來 */
  hold(on) { this.held = on; if (this.ctx) this.master.gain.setTargetAtTime(this.on && !on ? 1 : 0, this.ctx.currentTime, .1); }
  /** 圖鑑試聽：不受聲音開關影響（使用者自己按的）。回傳 { env, stop }，env() 是當下的音量 0–1 */
  async preview(file, done) {
    this.unlock(); if (!this.ctx) return null; const s = await this.get(file); if (!s) return null;
    const src = this.ctx.createBufferSource(), g = this.ctx.createGain(); src.buffer = s.buf; g.gain.value = 1.3; src.connect(g).connect(this.ctx.destination); src.start(); src.onended = done; const t0 = this.ctx.currentTime;
    return { env: () => s.env[Math.floor((this.ctx.currentTime - t0) * 40)] || 0, stop: () => { src.onended = null; try { src.stop(); } catch { } } };
  }
  set(on) { this.on = on; if (on) this.unlock(); this.master?.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, .15); }
  /** 讀取並解碼一個聲音檔（離線版直接讀內嵌資料） */
  async decode(file) {
    let raw; const inline = window.__CALLS?.[file]; if (inline) raw = Uint8Array.from(atob(inline), c => c.charCodeAt(0)).buffer; else { const r = await fetch('./audio/' + file); if (!r.ok) throw new Error(r.status); raw = await r.arrayBuffer(); }
    return this.ctx.decodeAudioData(raw);
  }
  async load(file) {
    const buf = await this.decode(file), d = buf.getChannelData(0), n = Math.floor(buf.sampleRate / 40), env = []; let m = 0;
    for (let i = 0; i < d.length; i += n) { let s = 0; for (let k = i; k < Math.min(d.length, i + n); k++) s += d[k] * d[k]; s = Math.sqrt(s / n); env.push(s); m = Math.max(m, s); } return { buf, env: env.map(x => clamp(x / m * 1.5)) };
  }
  get(file) { if (!this.cache.has(file)) this.cache.set(file, this.load(file).catch(() => { this.cache.delete(file); return null; })); return this.cache.get(file); }
  /** 預先載入某種鳥，讓第一聲不延遲 */
  warm(id) { if (this.ctx && this.on) CALLS[id]?.forEach(c => this.get(c.f)); }
  async call(b) {
    const L = CALLS[b.id], now = performance.now() / 1000; if (!L || this.quiet(b) || !this.on || !this.ctx || this.ctx.state !== 'running' || document.hidden) return;
    const mine = this.camera.follow?.bird === b; if (!mine && (this.live.size >= 3 || now - (this.last[b.id] || -99) < 3.5)) return; if (mine && this.playing === b) return; this.last[b.id] = now; const stamp = this.stamp;
    const s = await this.get(pick(L).f); if (!s || b.gone || !this.on || this.quiet(b)) return;
    if (this.stamp !== stamp) return; const src = this.ctx.createBufferSource(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter(), pan = this.ctx.createStereoPanner?.(); src.buffer = s.buf; src.playbackRate.value = .985 + Math.random() * .03; f.type = 'lowpass';
    src.connect(f); f.connect(g); if (pan) { g.connect(pan); pan.connect(this.master); } else g.connect(this.master);
    const L1 = { b, src, g, f, pan }; this.place(L1, 0); src.start(); this.live.add(L1); if (mine) this.playing = b; this.count = (this.count || 0) + 1;
    const t0 = this.ctx.currentTime; b.env = () => { const k = Math.floor((this.ctx.currentTime - t0) * 40); return k < s.env.length ? s.env[k] : 0; }; if (b.action?.voiced) b.action.d = Math.max(b.action.t + .2, s.buf.duration + .15);
    src.onended = () => { this.live.delete(L1); b.env = null; if (this.playing === b) this.playing = null; };
  }
  /** 依鳥離窗邊多遠決定音量：3 公尺內最大，之後大致與距離成反比；越遠高音也越少 */
  static level(d) { return 1.6 * Math.pow(3 / Math.max(3, d), .95); }
  place(q, ramp = .08) {
    const cam = this.camera.cam, t = this.ctx.currentTime, d = q.b.center(this.v).distanceTo(cam.position), set = (p, v) => ramp ? p.setTargetAtTime(v, t, ramp) : p.setValueAtTime(v, t); this.v.project(cam);
    set(q.g.gain, Voice.level(d)); set(q.f.frequency, clamp(60000 / Math.max(4, d), 1800, 15000)); if (q.pan) set(q.pan.pan, clamp(this.v.x * .7, -.85, .85) * (this.v.z > 1 ? -1 : 1));
  }
  quiet(b) { return hushed(this.time?.period, b.id); }
  /** 入夜時，還在叫的鳥（夜行性的除外）慢慢安靜下來 */
  hush() { if (!this.ctx) return; const t = this.ctx.currentTime; for (const q of this.live) if (this.quiet(q.b)) { q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, .4); q.src.stop(t + 2); this.live.delete(q); if (this.playing === q.b) this.playing = null; } }
  /** 每幀更新正在叫的鳥 */
  update() { if (this.ctx) for (const q of this.live) if (!q.b.gone) this.place(q); }
  /** 換場景：上一個場景的鳥叫很快淡掉 */
  clear() { this.stamp = (this.stamp || 0) + 1; this.last = {}; if (!this.ctx) return; const t = this.ctx.currentTime; for (const q of this.live) { q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, .08); q.src.stop(t + .4); } this.live.clear(); this.playing = null; }
}
