/** 鳥類圖鑑：全部鳥種的清單，以及每一種鳥的詳細頁 */
import { el, btn, link, to, bar, icon, gotMark } from '../ui/dom.js';
import { setThumb } from '../ui/thumbs.js';
import { seen } from '../core/photo.js';
import { entries, entry, sceneNames, TARGET } from './catalog.js';
import { REFS } from './references.js';
import { birdStage } from './stage.js';
import { LICENSES } from '../config.js';

const got = id => Object.hasOwn(seen.data, id); let filter = 'all', words = '';

export const guidePage = voice => (page, id) => id ? detail(page, id, voice) : list(page);

function list(page) {
  document.title = '鳥類圖鑑｜賞鳥窗戶'; const grid = el('div', 'grid'), none = el('p', 'none', '找不到符合的鳥，換個名字或分類試試。'), cards = entries.map(b => {
    const i = el('img'); i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; i.width = 130; i.height = 100; setThumb(i, b.id); const kids = [i, el('b', '', b.zh), el('span', '', b.en)], c = got(b.id) ? to('#/guide/' + b.id, 'card', ...kids, gotMark()) : el('div', 'card locked', ...kids); /* 沒拍過的鳥只有剪影，不能點進去 */ grid.append(c); return [b, c]; });
  const draw = () => { const w = words.trim().toLowerCase(); let n = 0; for (const [b, c] of cards) { const on = (filter === 'all' || b.scenes.includes(filter)) && (!w || b.zh.includes(w) || b.en.toLowerCase().includes(w)); c.hidden = !on; n += on; } none.hidden = !!n; tabs.forEach(([k, t]) => t.setAttribute('aria-pressed', k === filter)); };
  const tabs = [['all', '全部'], ...sceneNames].map(([k, n]) => [k, btn('', `${n} ${k === 'all' ? entries.length : entries.filter(b => b.scenes.includes(k)).length}`, () => { filter = k; draw(); })]);
  const q = el('input'); q.type = 'search'; q.placeholder = '找鳥名'; q.setAttribute('aria-label', '用中文或英文名找鳥'); q.value = words; q.oninput = () => { words = q.value; draw(); };
  const lack = TARGET - entries.length; page.append(bar('鳥類圖鑑', '#/', '回到窗邊', el('span', '', `拍過 ${entries.filter(b => got(b.id)).length} / ${entries.length}`)), el('div', 'wrap', el('div', 'filter', ...tabs.map(t => t[1]), q), el('p', 'hint', '灰色的鳥還沒拍過。到窗邊拍到牠，就能看彩圖和介紹。'), lack > 0 ? el('p', '', `目前 ${entries.length} 種，還差 ${lack} 種就到 ${TARGET} 種。`) : null, grid, none)); draw();
}

function detail(page, id, voice) {
  const b = entry(id); if (!b) { page.append(bar('鳥類圖鑑', '#/guide', '回圖鑑'), el('p', 'none', '圖鑑裡沒有這種鳥。')); return; }
  if (!got(id)) { page.append(bar('鳥類圖鑑', '#/guide', '回圖鑑'), el('p', 'none', `還沒拍過${b.zh}。到窗邊拍到牠，就能看介紹。`)); return; }
  document.title = `${b.zh}｜鳥類圖鑑`; let look = b.looks[0]?.[0] || 'adult', ref = b.scale, stage;
  const view = el('div', 'view'), note = el('p'), info = el('div', 'info'); view.append(note);
  const choose = (label, items, get, set) => { const bs = items.map(([k, n]) => [k, btn('', n, () => { set(k); mark(); draw(); })]), mark = () => bs.forEach(([k, e]) => e.setAttribute('aria-pressed', k === get())); mark(); return el('div', 'pick', el('span', '', label), ...bs.map(e => e[1])); };
  const draw = () => { note.textContent = `體長約 ${b.lengthCm} 公分${REFS[ref] ? '，' + REFS[ref].note : ''}。地面一格 10 公分。`; stage?.show(b, look, ref); };
  const sizes = choose('比例尺', [...Object.entries(REFS).map(([k, r]) => [k, r.name]), ['none', '只看鳥']], () => ref, k => ref = k), show = el('div', 'show', view, sizes, b.looks.length ? choose('外觀', b.looks, () => look, k => look = k) : null);

  const facts = el('dl', 'facts'); for (const [k, v] of [['體長', `約 ${b.lengthCm} 公分`], ['出現季節', b.seasonText], ['喜歡待在', b.where], ['吃什麼', b.diet], ['本站場景', b.sceneText], ['活動時段', b.periods.join('、')]]) facts.append(el('dt', '', k), el('dd', '', v));
  let stop = null; const plays = b.calls.map((c, i) => {
    const t = el('span', '', ''), p = btn('play', null, async () => { const mine = p.getAttribute('aria-pressed') === 'true'; stop?.(); if (mine) return; label(true); let alive = true; stop = () => { alive = false; end?.(); label(false); if (stage) stage.env = null; stop = null; }; let end = null;
      const q = await voice.preview(c.f, () => { if (alive) stop(); }); if (!q) { if (alive) { stop(); t.textContent = '沒有播出來，再按一次'; } return; } if (!alive) return q.stop(); end = q.stop; if (stage) stage.env = q.env; });
    const label = on => { p.setAttribute('aria-pressed', on); t.textContent = on ? '正在播放，按一下停止' : b.calls.length > 1 ? `播放叫聲 ${i + 1}` : '播放叫聲'; }; p.replaceChildren(icon('0 0 20 20', 'M5 3l12 7-12 7z', true), t); label(false);
    return el('div', '', p, el('small', '', '錄音：', link(c.url, '', c.by), '，', link(LICENSES[c.lic], '', c.lic), '，經剪輯與降噪')); });
  const calls = el('div', 'calls', el('h3', '', `叫聲：${b.callText}`), ...(plays.length ? plays : [el('p', '', '這種鳥還沒有找到可以公開使用的錄音，所以暫時沒有聲音。')]));
  const open = entries.filter(e => got(e.id)), n = open.indexOf(b), prev = open.at(n - 1), next = open[(n + 1) % open.length]; // 上一種、下一種只在拍過的鳥之間切換
  info.append(el('h2', '', b.zh), el('p', 'sci', `${b.en}　`, el('i', '', b.sci)), el('p', 'intro', b.intro || b.story), b.intro ? el('p', 'story', b.story) : '', calls, facts, open.length > 1 ? el('nav', 'turns', to('#/guide/' + prev.id, '', '上一種：' + prev.zh), to('#/guide/' + next.id, '', '下一種：' + next.zh)) : '');
  page.append(bar(b.zh, '#/guide', '回圖鑑'), el('div', 'wrap', el('div', 'bird-page', show, info)));
  try { stage = birdStage(); stage.mount(view); } catch { stage = null; note.textContent = '這個瀏覽器沒辦法顯示 3D 模型。'; } if (stage) draw();
  return () => { stop?.(); stage?.unmount(); };
}
