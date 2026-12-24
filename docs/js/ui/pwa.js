/** 安裝到主畫面與離線快取。單檔離線版沒有 service worker，這裡會自動略過 */
import { $, el, btn } from './dom.js';
export function setupPwa({ tip, closeAll }) {
  const b = $('installBtn'), box = $('install'), installed = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches && !document.fullscreenElement || navigator.standalone === true; let ask = null;
  if (installed || !document.querySelector('link[rel=manifest]')) b.hidden = true;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (!box.hidden) draw(); }); addEventListener('appinstalled', () => { ask = null; b.hidden = true; box.hidden = true; tip('裝好了，之後可以從主畫面或應用程式清單打開。'); });
  const steps = (title, ...s) => [el('h3', '', title), el('ol', 'steps', ...s.map(t => el('li', '', t)))];
  const draw = () => { const head = el('header', '', el('h2', '', '加入主畫面'), btn('x', '關閉', () => box.hidden = true)), go = ask ? btn('go', '現在安裝', async () => { const a = ask; ask = null; await a.prompt(); draw(); }) : null;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, android = /Android/.test(navigator.userAgent);
    const S = { ios: steps('iPhone、iPad（Safari）', '按下方或上方工具列的「分享」。', '往下滑，選「加入主畫面」。', '按右上角的「加入」。'), android: steps('Android（Chrome）', '按右上角的「⋮」選單。', '選「加到主畫面」或「安裝應用程式」。', '按「安裝」確認。'), pc: steps('電腦（Chrome、Edge）', '按網址列右邊的安裝圖示，或從瀏覽器選單找「安裝」。', '按「安裝」，之後可從桌面或開始功能表打開。'), mac: steps('Mac（Safari）', '選單列「檔案」，再選「加入 Dock」。') };
    const order = ios ? ['ios', 'android', 'pc', 'mac'] : android ? ['android', 'ios', 'pc', 'mac'] : ['pc', 'mac', 'ios', 'android']; box.replaceChildren(head, el('p', '', '裝好後會像 app 一樣開啟，第一次載入完成後，沒有網路也能看。'), ...(go ? [go] : []), ...order.flatMap(k => S[k])); };
  b.onclick = () => { closeAll(); draw(); box.hidden = false; };

  if (!('serviceWorker' in navigator) || !document.querySelector('link[rel=manifest]') || !/^https?:$/.test(location.protocol)) return;
  const had = !!navigator.serviceWorker.controller; let reload = false;
  navigator.serviceWorker.register('./sw.js').then(r => {
    const offer = w => { if (!w || !navigator.serviceWorker.controller) return; const u = $('update'); u.hidden = false; u.querySelector('button').onclick = () => { reload = true; w.postMessage('skipWaiting'); }; };
    if (r.waiting) offer(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); }); });
    navigator.serviceWorker.ready.then(q => q.active?.postMessage('cacheMedia')); // 畫面先出來，叫聲與小圖再慢慢存
  }).catch(() => { });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && reload) location.reload(); });
}
