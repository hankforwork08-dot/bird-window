/**
 * 時間系統：清晨 → 白天 → 黃昏 → 夜晚
 * auto  依循環長度自動流轉；hold  停在使用者選的時刻。
 * 光色不直接切換，而是朝目標值緩緩靠近，所以永遠是漸變。
 */
import * as THREE from 'three';
import { EN } from '../i18n.js';

/** 時段的中文同時是各場景規則的鍵，要顯示在畫面上時用 periodName */
export const PERIODS = ['清晨', '白天', '黃昏', '夜晚'];
const PERIODS_EN = { 清晨: 'Dawn', 白天: 'Day', 黃昏: 'Dusk', 夜晚: 'Night' };
export const periodName = p => EN ? PERIODS_EN[p] : p;
const DURATION = { 清晨: 90, 白天: 150, 黃昏: 90, 夜晚: 60 }; // 秒

const C = h => new THREE.Color(h);
/** 各時段的光。sun 為「朝向太陽」的方向 */
const LIGHT = {
  清晨: { sun: [-.78, .42, .3], sunCol: C(0xffd0a0), sunI: 2.6, sky: C(0xb9d3ea), gnd: C(0x8a8a68), hemi: 1.35, zen: C(0x5590d0), hor: C(0xf8dcc0), glow: C(0xffc890), fog: C(0xd9dcd8), fogN: 9, fogF: 74, cloud: C(0xfff0e2), hill: C(0x93a9b4), wall: C(0x8b8276), stars: 0, lamp: 0, expo: 1.0, mist: 1 },
  白天: { sun: [.42, .86, .5], sunCol: C(0xfff3de), sunI: 3.3, sky: C(0xc4dcf2), gnd: C(0x8c9a68), hemi: 1.5, zen: C(0x1f6cc4), hor: C(0xbfdcf0), glow: C(0x887f70), fog: C(0xc3d8e0), fogN: 22, fogF: 120, cloud: C(0xffffff), hill: C(0x7c9db0), wall: C(0x9c958a), stars: 0, lamp: 0, expo: .95, mist: 0 },
  黃昏: { sun: [.8, .3, .22], sunCol: C(0xffbe85), sunI: 3.2, sky: C(0xe0cfd4), gnd: C(0x8a6a50), hemi: 2.1, zen: C(0x4a66ac), hor: C(0xffa050), glow: C(0xff7424), fog: C(0xe2b496), fogN: 14, fogF: 90, cloud: C(0xffa06a), hill: C(0x8a7488), wall: C(0x7d6657), stars: .1, lamp: .6, expo: 1.0, mist: .12 },
  夜晚: { sun: [-.36, .72, .52], sunCol: C(0x9fbcf0), sunI: 1.5, sky: C(0x7088b4), gnd: C(0x55656c), hemi: 1.6, zen: C(0x0b1734), hor: C(0x2a4168), glow: C(0x8fa8d8), fog: C(0x1c2c48), fogN: 12, fogF: 85, cloud: C(0x35486c), hill: C(0x14213a), wall: C(0x2c2c36), stars: 1, lamp: 1, expo: 1.15, mist: .22 },
};

export class TimeSystem {
  constructor() { this.mode = 'auto'; this.index = 1; this.left = DURATION.白天; this.listeners = []; this.cur = this.copy(LIGHT.白天); this.fast = 0; }
  copy(L) { const o = {}; for (const k in L) o[k] = L[k].isColor ? L[k].clone() : Array.isArray(L[k]) ? new THREE.Vector3(...L[k]) : L[k]; return o; }
  get period() { return PERIODS[this.index]; }
  onChange(f) { this.listeners.push(f); }
  set(i) { if (i === this.index) return; this.index = i; this.left = DURATION[this.period]; this.fast = 6; this.listeners.forEach(f => f(this.period)); }
  /** 使用者選定時段：停在那個時刻 */
  hold(period) { this.mode = 'hold'; this.set(PERIODS.indexOf(period)); }
  auto() { this.mode = 'auto'; this.left = DURATION[this.period]; }
  snap() { this.cur = this.copy(LIGHT[this.period]); }
  update(dt) {
    if (this.mode === 'auto' && (this.left -= dt) <= 0) { this.set((this.index + 1) % 4); this.fast = 0; }
    this.fast = Math.max(0, this.fast - dt);
    const T = LIGHT[this.period], k = 1 - Math.exp(-dt * (this.fast > 0 ? 1.5 : .16)), c = this.cur;
    for (const n in T) {
      if (T[n].isColor) c[n].lerp(T[n], k);
      else if (Array.isArray(T[n])) { const a = T[n]; c[n].x += (a[0] - c[n].x) * k; c[n].y += (a[1] - c[n].y) * k; c[n].z += (a[2] - c[n].z) * k; }
      else c[n] += (T[n] - c[n]) * k;
    }
  }
}
