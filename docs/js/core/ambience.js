/**
 * 環境音：每個場景一組持續不斷的底聲，依時段調整各層音量，換場景時淡出淡入。
 * 要調整某個場景，只改 SOUNDSCAPE 的數字（0–1）。
 */
import { t } from '../i18n.js';
const all = v => ({ 清晨: v, 白天: v, 黃昏: v, 夜晚: v });
export const SOUNDSCAPE = {
  park: { insects: { 清晨: .3, 白天: .42, 黃昏: .3, 夜晚: 0 }, crickets: { 清晨: .12, 白天: 0, 黃昏: .3, 夜晚: .6 }, city: { 清晨: .12, 白天: .2, 黃昏: .2, 夜晚: .1 } },
  stream: { brook: all(.28), insects: { 清晨: .12, 白天: .18, 黃昏: .14, 夜晚: 0 }, crickets: { 清晨: 0, 白天: 0, 黃昏: .2, 夜晚: .4 } },
  seaside: { waves: all(.75) },
  alpine: { insects: { 清晨: .12, 白天: .18, 黃昏: .12, 夜晚: 0 }, crickets: { 清晨: .06, 白天: 0, 黃昏: .12, 夜晚: .22 } },
  city: { city: { 清晨: .5, 白天: .75, 黃昏: .75, 夜晚: .4 }, crickets: { 清晨: 0, 白天: 0, 黃昏: .08, 夜晚: .25 } },
  foothill: { insects: { 清晨: .5, 白天: .75, 黃昏: .5, 夜晚: 0 }, crickets: { 清晨: .25, 白天: 0, 黃昏: .5, 夜晚: .8 } },
  gorge: { rapids: all(.28), insects: { 清晨: .1, 白天: .18, 黃昏: .1, 夜晚: 0 }, crickets: { 清晨: 0, 白天: 0, 黃昏: .15, 夜晚: .3 } },
  highmtn: { wind: { 清晨: .34, 白天: .3, 黃昏: .34, 夜晚: .3 }, insects: { 清晨: .08, 白天: .13, 黃昏: .08, 夜晚: 0 }, crickets: { 清晨: 0, 白天: 0, 黃昏: .08, 夜晚: .16 } },
};

/** 環境音的來源與授權，素材授權頁會列出來。沒有 url 的是自己合成的 */
export const AMBIENCE_CREDITS = [
  { name: t('蟲鳴（amb-insects）', 'Insects (amb-insects)'), by: "Brendan O'Loughlin", url: 'https://www.inaturalist.org/observations/285536205', lic: 'CC BY 4.0' },
  { name: t('流水、急流（amb-brook、amb-rapids）', 'Brook and rapids (amb-brook, amb-rapids)'), by: 'gyrrlfalcon', url: 'https://www.inaturalist.org/observations/196742519', lic: 'CC BY 4.0' },
  { name: t('蟋蟀（amb-crickets）', 'Crickets (amb-crickets)'), by: 'damienxw', url: 'https://www.inaturalist.org/observations/347484951', lic: 'CC0 1.0' },
  { name: t('海浪、街道、風聲（amb-waves、amb-city、amb-wind）', 'Waves, street and wind (amb-waves, amb-city, amb-wind)'), by: t('本專案合成', 'synthesised for this project') },
];

export class Ambience {
  constructor(voice) { this.voice = voice; this.beds = new Map(); this.scene = this.period = null; }
  /** 目前該有的底聲；聲音解鎖、換場景、換時段時都呼叫這裡 */
  set(scene = this.scene, period = this.period) {
    this.scene = scene; this.period = period; const v = this.voice; if (!v.ctx || !scene) return;
    const want = SOUNDSCAPE[scene] || {}; for (const n of new Set([...this.beds.keys(), ...Object.keys(want)])) this.fade(n, want[n]?.[period] || 0);
  }
  fade(name, level) {
    let b = this.beds.get(name); const { ctx } = this.voice; if (!b) { if (!level) return; b = { gain: ctx.createGain(), level: 0 }; b.gain.gain.value = 0; b.gain.connect(this.voice.master); this.beds.set(name, b); }
    b.level = level; b.gain.gain.cancelScheduledValues(ctx.currentTime); b.gain.gain.setTargetAtTime(level, ctx.currentTime, level ? 1.1 : .5); if (level) this.start(name, b);
  }
  async start(name, b) {
    if (b.src || b.loading) return; b.loading = true;
    try { const raw = await this.voice.decode(`amb-${name}.mp3`), s = b.src = this.voice.ctx.createBufferSource(); s.buffer = this.loopable(raw); s.loop = true; s.connect(b.gain); s.start(0, Math.random() * s.buffer.duration); } catch { /* 讀不到就先安靜，下次再試 */ } b.loading = false;
  }
  /** 把尾巴疊進開頭，循環時聽不出接縫 */
  loopable(raw) {
    const r = raw.sampleRate, cut = Math.floor(r * .08), X = Math.floor(r * 2), n = raw.length - cut * 2 - X, out = this.voice.ctx.createBuffer(raw.numberOfChannels, n, r);
    for (let c = 0; c < raw.numberOfChannels; c++) { const a = raw.getChannelData(c).subarray(cut, cut + n + X), o = out.getChannelData(c); o.set(a.subarray(0, n)); for (let i = 0; i < X; i++) { const k = i / X * Math.PI / 2; o[i] = a[i] * Math.sin(k) + a[n + i] * Math.cos(k); } } return out;
  }
}
