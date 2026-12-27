/**
 * 全螢幕與閒置隱藏。
 * 按鈕隱藏後，拖曳視角、縮放都不會叫它們出來，在畫面上點兩下才會。
 * 支援 Fullscreen API 的瀏覽器走真正的全螢幕；iPhone 的 Safari 不開放網頁全螢幕，改成只隱藏介面的沉浸模式。
 */
import { $ } from './dom.js';
import { t } from '../i18n.js';
const IDLE = 3500; // 毫秒
const TAP = { long: 300, gap: 380, move: 12, near: 48 }; // 點兩下：每下最久、兩下間隔（毫秒），每下位移、兩下距離（像素）
/** 在 dom 上連點兩下時呼叫 fn。拖曳、長按、雙指縮放都不算 */
function onDoubleTap(dom, fn) {
  let down = null, last = null; const far = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  dom.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button) { down = last = null; return; } down = e; });
  dom.addEventListener('pointermove', e => { if (down && far(e, down) > TAP.move) down = last = null; });
  dom.addEventListener('pointercancel', () => { down = last = null; });
  dom.addEventListener('pointerup', e => {
    if (!down || e.pointerId !== down.pointerId) return; const tap = e.timeStamp - down.timeStamp < TAP.long; down = null; if (!tap) { last = null; return; }
    if (last && e.timeStamp - last.timeStamp < TAP.gap && far(e, last) < TAP.near) { last = null; fn(); } else last = e;
  });
}
export function setupImmersive({ tip, busy, stage }) {
  const root = document.documentElement, body = document.body, b = $('full'), can = !!(root.requestFullscreen || root.webkitRequestFullscreen) && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? false);
  let soft = false, timer; const real = () => !!(document.fullscreenElement || document.webkitFullscreenElement), on = () => soft || real();
  const hide = () => { if (!on()) return; if (busy()) return wake(); body.classList.add('idle'); if (document.activeElement?.closest?.('.ui')) document.activeElement.blur(); };
  const wake = () => { body.classList.remove('idle'); clearTimeout(timer); if (on()) timer = setTimeout(hide, IDLE); };
  const sync = () => { b.textContent = on() ? t('離開全螢幕', 'Exit fullscreen') : t('全螢幕', 'Fullscreen'); b.setAttribute('aria-pressed', on()); body.classList.toggle('immersive', on()); wake(); };
  const lock = () => screen.orientation?.lock?.('landscape').catch(() => { }); // 只有 Android 的全螢幕允許鎖定，其他裝置會拒絕，忽略即可
  const hint = () => tip(t('按鈕等一下會自動隱藏，在畫面上點兩下就會再出現。', 'The buttons will hide in a moment. Double-tap the view to bring them back.'), 6000);
  async function enter() { if (can) { try { await (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen()); lock(); hint(); return; } catch { } } soft = true; sync(); hint(); }
  function leave() { if (real()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); soft = false; sync(); }
  b.onclick = () => on() ? leave() : enter();
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { if (real()) soft = false; sync(); });
  for (const n of ['pointermove', 'pointerdown', 'pointerup', 'wheel', 'keydown', 'touchstart']) addEventListener(n, e => { if (n === 'keydown' && e.key === 'Escape' && soft) return leave(); if (on() && (n === 'keydown' || !body.classList.contains('idle'))) wake(); }, { passive: true, capture: true });
  onDoubleTap(stage, () => { if (on()) wake(); });
  let still; stage.addEventListener('pointermove', () => { body.classList.add('moving'); clearTimeout(still); still = setTimeout(() => body.classList.remove('moving'), 1200); }); // 按鈕隱藏時，滑鼠在動才顯示游標

  /* ---- 直式手機：請轉成橫向 ---- */
  if (can && screen.orientation?.lock) { $('rotateGo').hidden = false; $('rotateGo').onclick = enter; }
  $('rotateSkip').onclick = () => body.classList.add('portrait-ok');
  matchMedia('(orientation:landscape)').addEventListener('change', e => { if (e.matches) body.classList.remove('portrait-ok'); });
  return { enter, leave, get on() { return on(); } };
}
