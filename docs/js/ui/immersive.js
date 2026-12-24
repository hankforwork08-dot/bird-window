/**
 * 全螢幕與閒置隱藏。
 * 支援 Fullscreen API 的瀏覽器走真正的全螢幕；iPhone 的 Safari 不開放網頁全螢幕，改成只隱藏介面的沉浸模式。
 */
import { $ } from './dom.js';
const IDLE = 3500; // 毫秒
export function setupImmersive({ tip, busy }) {
  const root = document.documentElement, body = document.body, b = $('full'), can = !!(root.requestFullscreen || root.webkitRequestFullscreen) && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? false);
  let soft = false, timer; const real = () => !!(document.fullscreenElement || document.webkitFullscreenElement), on = () => soft || real();
  const hide = () => { if (!on()) return; if (busy()) return wake(); body.classList.add('idle'); if (document.activeElement?.closest?.('.ui')) document.activeElement.blur(); };
  const wake = () => { body.classList.remove('idle'); clearTimeout(timer); if (on()) timer = setTimeout(hide, IDLE); };
  const sync = () => { b.textContent = on() ? '離開全螢幕' : '全螢幕'; b.setAttribute('aria-pressed', on()); body.classList.toggle('immersive', on()); wake(); };
  const lock = () => screen.orientation?.lock?.('landscape').catch(() => { }); // 只有 Android 的全螢幕允許鎖定，其他裝置會拒絕，忽略即可
  async function enter() { if (can) { try { await (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen()); lock(); return; } catch { } } soft = true; sync(); tip('這個瀏覽器不支援網頁全螢幕，改成自動隱藏按鈕。從主畫面開啟就能佔滿整個螢幕。', 6000); }
  function leave() { if (real()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); soft = false; sync(); }
  b.onclick = () => on() ? leave() : enter();
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { if (real()) soft = false; sync(); });
  for (const n of ['pointermove', 'pointerdown', 'pointerup', 'wheel', 'keydown', 'touchstart']) addEventListener(n, e => { if (n === 'keydown' && e.key === 'Escape' && soft) return leave(); if (on()) wake(); }, { passive: true, capture: true });

  /* ---- 直式手機：請轉成橫向 ---- */
  if (can && screen.orientation?.lock) { $('rotateGo').hidden = false; $('rotateGo').onclick = enter; }
  $('rotateSkip').onclick = () => body.classList.add('portrait-ok');
  matchMedia('(orientation:landscape)').addEventListener('change', e => { if (e.matches) body.classList.remove('portrait-ok'); });
  return { enter, leave, get on() { return on(); } };
}
