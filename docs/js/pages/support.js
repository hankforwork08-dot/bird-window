/** 贊助頁：支持公益與支持開發者分成兩塊，各自標明錢會到誰手上。本站不經手任何款項 */
import { el, link, bar, icon } from '../ui/dom.js';
import { SITE, CHARITIES } from '../config.js';
const route = (...names) => { const r = el('p', 'route'); names.forEach((n, i) => { if (i) r.append(icon('0 0 28 14', 'M1 7h25M20 1l6 6-6 6')); r.append(el('span', '', n)); }); return r; };
export function supportPage(page) {
  document.title = '贊助｜賞鳥窗戶'; const name = SITE.buyMeACoffee.trim(), ok = /^[\w.-]+$/.test(name);
  const cup = icon('0 0 24 24', 'M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 2v3M12 2v3'), coffee = ok ? link('https://buymeacoffee.com/' + name, 'coffee', cup, 'Buy Me a Coffee') : el('span', 'coffee', cup, 'Buy Me a Coffee 尚未開放'); if (!ok) coffee.setAttribute('aria-disabled', 'true');
  page.append(bar('贊助'), el('div', 'wrap', el('p', 'lead', '賞鳥窗戶的所有功能都免費，贊助與否完全一樣。想出一份力的話，下面兩種方式的錢會到不同的地方，請先看清楚再決定。'), el('div', 'flows',
    el('section', 'flow good', el('h2', '', '支持公益'), route('你', '鳥會'), el('p', '', '按下去會到各機構自己的官方捐款頁，款項由該機構直接收取，收據也由他們開立。本站只提供連結，不經手也不抽成，和這些機構沒有合作關係。'), el('ul', 'orgs', ...CHARITIES.map(c => el('li', '', link(c.url, '', el('b', '', c.name), el('small', '', c.about), el('i', '', '官方捐款頁')))))),
    el('section', 'flow dev', el('h2', '', '支持開發者'), route('你', '本站開發者'), el('p', '', '這是給做這個網站的人的小額贊助，用在維護網站、增加場景與鳥種。這筆錢不是公益捐款，不會轉給鳥會，也不能抵稅。付款在 Buy Me a Coffee 的網站上進行，本站不會看到你的付款資料。'), coffee))));
}
