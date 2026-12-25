import { WebGLRenderTarget, SRGBColorSpace } from 'three';
import { birdById } from '../birds/registry.js';
import { IOS } from './device.js';
/** 拍照與「看過的鳥」紀錄（localStorage，日後圖鑑直接讀） */
const KEY = 'birdwindow.seen.v1';
export const seen = {
  /** 只收格式正確的紀錄，被改壞的資料直接略過 */
  data: (() => { const ok = {}; try { for (const [id, v] of Object.entries(JSON.parse(localStorage.getItem(KEY)) || {})) if (Object.hasOwn(birdById, id) && Number.isFinite(v?.count)) ok[id] = { first: +v.first || 0, count: v.count, variants: { ...v.variants } }; } catch { } return ok; })(),
  /** variant 一併記下，圖鑑可分雄／雌解鎖 */
  add(id, variant) { const d = this.data[id] ||= { first: Date.now(), count: 0, variants: {} }; const fresh = !d.count; d.count++; d.variants[variant] = (d.variants[variant] || 0) + 1; try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch {} return fresh; },
};
/** 真的看得見才算拍到：把某種鳥藏起來再畫一次小圖，比較有多少像素改變 */
function visiblePixels(engine, group, base, rt) {
  const buf = new Uint8Array(base.length), r = engine.renderer; group.forEach(b => b.obj.visible = false);
  r.setRenderTarget(rt); r.render(engine.scene, engine.camera.cam); r.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, buf); r.setRenderTarget(null); group.forEach(b => b.obj.visible = true);
  let n = 0; for (let i = 0; i < buf.length; i += 4) if (Math.abs(buf[i] - base[i]) + Math.abs(buf[i + 1] - base[i + 1]) + Math.abs(buf[i + 2] - base[i + 2]) > 18) n++; return n;
}
/** 擷取目前相機畫面，回傳 { blob, birds 拍到的鳥種, each 拍到的每一隻 } */
export async function takePhoto(engine, birds) {
  engine.render(); const blob = await new Promise(r => engine.renderer.domElement.toBlob(r, 'image/jpeg', .93));
  const found = birds.inView(engine.camera.cam).filter(v => v.size > .012), caught = new Map(); if (!found.length) return { blob, birds: [], each: [] };
  const w = 480, h = Math.round(w / engine.camera.cam.aspect), rt = new WebGLRenderTarget(w, h, { colorSpace: SRGBColorSpace }), base = new Uint8Array(w * h * 4), r = engine.renderer;
  r.shadowMap.needsUpdate = false; r.setRenderTarget(rt); r.render(engine.scene, engine.camera.cam); r.readRenderTargetPixels(rt, 0, 0, w, h, base); r.setRenderTarget(null);
  const ok = new Set([...new Set(found.map(v => v.b.id))].filter(id => visiblePixels(engine, birds.birds.filter(b => b.id === id), base, rt) > 9)); rt.dispose();
  for (const v of found) if (ok.has(v.b.id)) { const c = caught.get(v.b.id); if (c) c.n++; else caught.set(v.b.id, { info: v.b.info, n: 1, fresh: seen.add(v.b.id, v.b.sex) }); }
  return { blob, birds: [...caught.values()], each: found.filter(v => ok.has(v.b.id)).map(v => v.b) };
}
/**
 * 存照片，回傳結果：shared 分享選單已完成、cancel 使用者關掉選單、download 已下載、none 這個瀏覽器存不了
 *   iPhone、iPad：網頁下載只會進「檔案」，改開系統的分享選單，按「儲存影像」就進相簿。
 *   Android、電腦：直接下載。Android 會把下載的圖片放進相簿，分享選單裡反而不一定有存檔的選項。
 * 分享選單只能在點擊當下打開，所以呼叫 share 之前不可以有 await。
 */
let api; const inClaude = !!window.claude?.use; if (inClaude) window.claude.use('downloads').then(d => api = d).catch(() => {});
export async function savePhoto(blob, filename) {
  if (inClaude) { if (!api) return 'none'; await api.save({ filename, data: blob }); return 'download'; }
  if (IOS) {
    const data = { files: [new File([blob], filename, { type: blob.type })] }; if (!navigator.canShare?.(data)) return 'none';
    try { await navigator.share(data); return 'shared'; } catch (e) { if (e.name === 'AbortError' || e.name === 'InvalidStateError') return 'cancel'; } // 其他失敗改用下載
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return 'download';
}
