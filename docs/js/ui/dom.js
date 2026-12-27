/** 建立畫面元素的小工具。文字一律走 textContent，網址只收 https，資料裡就算混進標籤也不會被執行 */
import { t } from '../i18n.js';
export const $ = id => document.getElementById(id);
export const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k !== undefined && k !== null)); return e; };
export const btn = (cls, text, onclick) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = onclick; return b; };
/** 對外連結：另開分頁、不帶來源頁資訊 */
export const link = (url, cls, ...kids) => { const a = el('a', cls, ...kids); let ok = false; try { ok = new URL(url).protocol === 'https:'; } catch { } if (ok) { a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; } return a; };
/** 站內連結 */
export const to = (hash, cls, ...kids) => { const a = el('a', cls, ...kids); a.href = hash; return a; };
const NS = 'http://www.w3.org/2000/svg';
/** 線條圖示：給 path 的 d 即可 */
export const icon = (box, d, fill = false) => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', box); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); for (const [k, v] of fill ? [['fill', 'currentColor']] : [['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']]) p.setAttribute(k, v); s.append(p); return s; };
const CAMERA = 'M9 4 7.4 6.2H4.5A2.5 2.5 0 0 0 2 8.7v8.8A2.5 2.5 0 0 0 4.5 20h15a2.5 2.5 0 0 0 2.5-2.5V8.7a2.5 2.5 0 0 0-2.5-2.5h-2.9L15 4zM12 8.3a4.7 4.7 0 1 1 0 9.4 4.7 4.7 0 0 1 0-9.4zM12 10.3a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4z';
/** 實心相機圖示（鏡頭挖空，樣式要設 fill-rule:evenodd） */
export const camera = () => icon('0 0 24 24', CAMERA, true);
/** 「拍過」的標記：紅色相機 */
export const gotMark = () => { const s = el('span', 'got', camera()); s.setAttribute('role', 'img'); s.setAttribute('aria-label', t('拍過', 'Photographed')); return s; };
/** 完成的成就蓋上的紅印章：雙框、大字。字寬用 textLength 固定，每種裝置的字型不同也一樣大 */
export const stamp = () => {
  const make = (tag, o, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in o) e.setAttribute(k, o[k]); e.append(...kids); return e; }, box = (i, w, r) => make('rect', { x: i, y: i, width: 220 - i * 2, height: 72 - i * 2, rx: r, fill: 'none', stroke: 'currentColor', 'stroke-width': w });
  return make('svg', { viewBox: '0 0 220 72', class: 'stamp', role: 'img', 'aria-label': t('達成', 'Achieved') }, box(3, 5, 9), box(10, 1.8, 4), make('text', { x: 110, y: 51, 'text-anchor': 'middle', textLength: 182, lengthAdjust: 'spacingAndGlyphs', fill: 'currentColor' }, 'ACHIEVED'));
};
/** 每一頁共用的頂欄 */
export const bar = (title, back = '#/', backText = t('回到窗邊', 'Back to window'), extra) => el('header', 'bar', to(back, 'back', backText), el('h1', '', title), extra);
