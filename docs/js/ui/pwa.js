/** 安裝到主畫面與離線快取。單檔離線版沒有 service worker，這裡會自動略過 */
import { $, el, btn } from './dom.js';
import { t } from '../i18n.js';
import { IOS, ANDROID } from '../core/device.js';
export function setupPwa({ tip, closeAll }) {
  const b = $('installBtn'), box = $('install'), installed = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches && !document.fullscreenElement || navigator.standalone === true; let ask = null;
  if (installed || !document.querySelector('link[rel=manifest]')) b.hidden = true;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (!box.hidden) draw(); }); addEventListener('appinstalled', () => { ask = null; b.hidden = true; box.hidden = true; tip(t('裝好了，之後可以從主畫面或應用程式清單打開。', 'Installed. You can open it from your home screen or app list.')); });
  const steps = (title, ...s) => [el('h3', '', title), el('ol', 'steps', ...s.map(x => el('li', '', x)))];
  const draw = () => { const head = el('header', '', el('h2', '', t('加入主畫面', 'Add to home screen')), btn('x', t('關閉', 'Close'), () => box.hidden = true)), go = ask ? btn('go', t('現在安裝', 'Install now'), async () => { const a = ask; ask = null; await a.prompt(); draw(); }) : null;
    const S = { ios: steps(t('iPhone、iPad（Safari）', 'iPhone and iPad (Safari)'), t('按下方或上方工具列的「分享」。', 'Tap Share in the bottom or top toolbar.'), t('往下滑，選「加入主畫面」。', 'Scroll down and choose “Add to Home Screen”.'), t('按右上角的「加入」。', 'Tap “Add” in the top right corner.')), android: steps(t('Android（Chrome）', 'Android (Chrome)'), t('按右上角的「⋮」選單。', 'Open the ⋮ menu in the top right corner.'), t('選「加到主畫面」或「安裝應用程式」。', 'Choose “Add to Home screen” or “Install app”.'), t('按「安裝」確認。', 'Tap “Install” to confirm.')), pc: steps(t('電腦（Chrome、Edge）', 'Computer (Chrome, Edge)'), t('按網址列右邊的安裝圖示，或從瀏覽器選單找「安裝」。', 'Click the install icon at the right of the address bar, or look for “Install” in the browser menu.'), t('按「安裝」，之後可從桌面或開始功能表打開。', 'Click “Install”. You can then open it from the desktop or Start menu.')), mac: steps(t('Mac（Safari）', 'Mac (Safari)'), t('選單列「檔案」，再選「加入 Dock」。', 'In the menu bar choose File, then “Add to Dock”.')) };
    const order = IOS ? ['ios', 'android', 'pc', 'mac'] : ANDROID ? ['android', 'ios', 'pc', 'mac'] : ['pc', 'mac', 'ios', 'android']; box.replaceChildren(head, el('p', '', t('裝好後會像 app 一樣開啟，第一次載入完成後，沒有網路也能看。', 'Once installed it opens like an app. After the first full load it also works offline.')), ...(go ? [go] : []), ...order.flatMap(k => S[k])); };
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
