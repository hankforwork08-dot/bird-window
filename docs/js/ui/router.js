/**
 * 頁面切換：用網址的 # 後面決定顯示哪一頁，整個網站仍是同一個網頁。
 *   #/ 觀景窗   #/guide 圖鑑   #/guide/鳥的id 詳細頁   #/feats 成就   #/credits 素材授權
 * 要加新頁面：在 main.js 的 routes 多一列 名稱: (容器, 參數) => 離開時的清理函式。
 */
import { $ } from './dom.js';
import { TITLE } from '../i18n.js';
export function startRouter(routes, { onOpen, onClose }) {
  const page = $('page'), scroll = {}; let leave = null, at = '';
  const go = () => {
    const [name, ...rest] = location.hash.replace(/^#\/?/, '').split('/'), arg = rest.join('/'), route = Object.hasOwn(routes, name) ? routes[name] : null;
    if (at) scroll[at] = page.scrollTop; leave?.(); leave = null; const was = at; at = route ? name + '/' + arg : ''; page.replaceChildren();
    page.hidden = !route; $('stage').inert = !!route; document.querySelectorAll('.ui').forEach(e => e.inert = !!route); document.body.classList.toggle('paging', !!route);
    if (route) { if (!was) onOpen(); leave = route(page, arg); page.scrollTop = scroll[at] || 0; page.focus({ preventScroll: true }); } else { document.title = TITLE; if (was) onClose(); }
  };
  addEventListener('hashchange', go); go();
}
