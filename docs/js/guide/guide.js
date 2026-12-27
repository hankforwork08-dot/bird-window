/** 鳥類圖鑑：全部鳥種的清單，以及每一種鳥的詳細頁 */
import { el, btn, link, to, bar, icon, gotMark } from '../ui/dom.js';
import { setThumb } from '../ui/thumbs.js';
import { seen } from '../core/photo.js';
import { entries, entry, sceneNames, TARGET } from './catalog.js';
import { REFS } from './references.js';
import { birdStage } from './stage.js';
import { EN, TITLE, t, list as series } from '../i18n.js';
import { periodName } from '../core/time.js';
import { LICENSES } from '../config.js';

const got = id => Object.hasOwn(seen.data, id); let filter = 'all', words = '';

const BACK = () => t('回圖鑑', 'Back to guide');

export const guidePage = voice => (page, id) => id ? detail(page, id, voice) : list(page);

function list(page) {
  document.title = `${t('鳥類圖鑑', 'Bird Guide')}｜${TITLE}`; const grid = el('div', 'grid'), none = el('p', 'none', t('找不到符合的鳥，換個名字或分類試試。', 'No birds match. Try another name or category.')), cards = entries.map(b => {
    const i = el('img'); i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; i.width = 130; i.height = 100; setThumb(i, b.id); const kids = [i, el('b', '', b.name), el('span', '', EN ? b.sci : b.en)], c = got(b.id) ? to('#/guide/' + b.id, 'card', ...kids, gotMark()) : el('div', 'card locked', ...kids); /* 沒拍過的鳥只有剪影，不能點進去 */ grid.append(c); return [b, c]; });
  const draw = () => { const w = words.trim().toLowerCase(); let n = 0; for (const [b, c] of cards) { const on = (filter === 'all' || b.scenes.includes(filter)) && (!w || b.zh.includes(w) || b.en.toLowerCase().includes(w)); c.hidden = !on; n += on; } none.hidden = !!n; tabs.forEach(([k, e]) => e.setAttribute('aria-pressed', k === filter)); };
  const tabs = [['all', t('全部', 'All')], ...sceneNames].map(([k, n]) => [k, btn('', `${n} ${k === 'all' ? entries.length : entries.filter(b => b.scenes.includes(k)).length}`, () => { filter = k; draw(); })]);
  const q = el('input'); q.type = 'search'; q.placeholder = t('找鳥名', 'Search birds'); q.setAttribute('aria-label', t('用中文或英文名找鳥', 'Search birds by English or Chinese name')); q.value = words; q.oninput = () => { words = q.value; draw(); };
  const lack = TARGET - entries.length; page.append(bar(t('鳥類圖鑑', 'Bird Guide'), '#/', undefined, el('span', '', `${t('拍過', 'Photographed')} ${entries.filter(b => got(b.id)).length} / ${entries.length}`)), el('div', 'wrap', el('div', 'filter', ...tabs.map(x => x[1]), q), el('p', 'hint', t('灰色的鳥還沒拍過。到窗邊拍到牠，就能看彩圖和介紹。', 'Grey birds are ones you have not photographed yet. Take their picture from the window to unlock the full page.')), lack > 0 ? el('p', '', t(`目前 ${entries.length} 種，還差 ${lack} 種就到 ${TARGET} 種。`, `${entries.length} species so far, ${lack} more to reach ${TARGET}.`)) : null, grid, none)); draw();
}

function detail(page, id, voice) {
  const b = entry(id); if (!b) { page.append(bar(t('鳥類圖鑑', 'Bird Guide'), '#/guide', BACK()), el('p', 'none', t('圖鑑裡沒有這種鳥。', 'This bird is not in the guide.'))); return; }
  if (!got(id)) { page.append(bar(t('鳥類圖鑑', 'Bird Guide'), '#/guide', BACK()), el('p', 'none', t(`還沒拍過${b.name}。到窗邊拍到牠，就能看介紹。`, `You have not photographed the ${b.name} yet. Take its picture from the window to read about it.`))); return; }
  document.title = `${b.name}｜${t('鳥類圖鑑', 'Bird Guide')}`; let look = b.looks[0]?.[0] || 'adult', ref = b.scale, stage;
  const view = el('div', 'view'), note = el('p'), info = el('div', 'info'); view.append(note);
  const choose = (label, items, get, set) => { const bs = items.map(([k, n]) => [k, btn('', n, () => { set(k); mark(); draw(); })]), mark = () => bs.forEach(([k, e]) => e.setAttribute('aria-pressed', k === get())); mark(); return el('div', 'pick', el('span', '', label), ...bs.map(e => e[1])); };
  const draw = () => { note.textContent = t(`體長約 ${b.lengthCm} 公分${REFS[ref] ? '，' + REFS[ref].note : ''}。地面一格 10 公分。`, `Bird about ${b.lengthCm} cm${REFS[ref] ? ', ' + REFS[ref].note : ''}. Floor squares are 10 cm.`); stage?.show(b, look, ref); };
  const sizes = choose(t('比例尺', 'Compare with'), [...Object.entries(REFS).map(([k, r]) => [k, r.name]), ['none', t('只看鳥', 'Bird only')]], () => ref, k => ref = k), show = el('div', 'show', view, sizes, b.looks.length ? choose(t('外觀', 'Plumage'), b.looks, () => look, k => look = k) : null);

  const facts = el('dl', 'facts'); for (const [k, v] of [[t('體長', 'Length'), t(`約 ${b.lengthCm} 公分`, `About ${b.lengthCm} cm`)], [t('出現季節', 'Season'), b.seasonText], [t('喜歡待在', 'Likes'), b.where], [t('吃什麼', 'Eats'), b.diet], [t('本站場景', 'Scenes here'), b.sceneText], [t('活動時段', 'Active at'), series(b.periods.map(periodName))]]) facts.append(el('dt', '', k), el('dd', '', v));
  let stop = null; const plays = b.calls.map((c, i) => {
    const say = el('span', '', ''), p = btn('play', null, async () => { const mine = p.getAttribute('aria-pressed') === 'true'; stop?.(); if (mine) return; label(true); let alive = true; stop = () => { alive = false; end?.(); label(false); if (stage) stage.env = null; stop = null; }; let end = null;
      const q = await voice.preview(c.f, () => { if (alive) stop(); }); if (!q) { if (alive) { stop(); say.textContent = t('沒有播出來，再按一次', 'That did not play. Try again'); } return; } if (!alive) return q.stop(); end = q.stop; if (stage) stage.env = q.env; });
    const label = on => { p.setAttribute('aria-pressed', on); say.textContent = on ? t('正在播放，按一下停止', 'Playing. Tap to stop') : t('播放叫聲', 'Play call') + (b.calls.length > 1 ? ` ${i + 1}` : ''); }; p.replaceChildren(icon('0 0 20 20', 'M5 3l12 7-12 7z', true), say); label(false);
    return el('div', '', p, el('small', '', t('錄音：', 'Recorded by '), link(c.url, '', c.by), t('，', ', '), link(LICENSES[c.lic], '', c.lic), t('，經剪輯與降噪', ', edited and denoised'))); });
  const calls = el('div', 'calls', el('h3', '', t('叫聲：', 'Call: ') + b.callText), ...(plays.length ? plays : [el('p', '', t('這種鳥還沒有找到可以公開使用的錄音，所以暫時沒有聲音。', 'We have not found a recording of this bird that can be used publicly, so it has no sound for now.'))]));
  const open = entries.filter(e => got(e.id)), n = open.indexOf(b), prev = open.at(n - 1), next = open[(n + 1) % open.length]; // 上一種、下一種只在拍過的鳥之間切換
  info.append(el('h2', '', b.name), el('p', 'sci', `${t(b.en, b.zh)}　`, el('i', '', b.sci)), el('p', 'intro', b.intro || b.story), b.intro ? el('p', 'story', b.story) : '', calls, facts, open.length > 1 ? el('nav', 'turns', to('#/guide/' + prev.id, '', t('上一種：', 'Previous: ') + prev.name), to('#/guide/' + next.id, '', t('下一種：', 'Next: ') + next.name)) : '');
  page.append(bar(b.name, '#/guide', BACK()), el('div', 'wrap', el('div', 'bird-page', show, info)));
  try { stage = birdStage(); stage.mount(view); } catch { stage = null; note.textContent = t('這個瀏覽器沒辦法顯示 3D 模型。', 'This browser cannot display 3D models.'); } if (stage) draw();
  return () => { stop?.(); stage?.unmount(); };
}
