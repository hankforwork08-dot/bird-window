/** 成就頁：每個成就要看哪些鳥做什麼、去哪裡看。內容全部來自 feats/list.js 與各場景的出沒規則 */
import { el, bar, gotMark, stamp } from '../ui/dom.js';
import { setThumb } from '../ui/thumbs.js';
import { birdById } from '../birds/registry.js';
import { SCENES, scenesOf } from '../scenes/index.js';
import { PERIODS } from '../core/time.js';
import { seen } from '../core/photo.js';
import { FEATS, need } from '../feats/list.js';
import { gotPart, progress, isDone, record } from '../feats/tracker.js';
/** 這個場景裡哪些時段看得到；夜裡在睡覺的鳥，那個時段不算 */
export const timesOf = (t, s) => { const R = SCENES[s].rules; return PERIODS.filter(p => R.weights[p][t.bird] && (!t.when || t.when.includes(p)) && !(p === '夜晚' && R.sleepers.includes(t.bird))); };
/** 去哪裡、什麼時候看得到，例如「公園（白天、黃昏）、都市（白天）」 */
export const whereOf = t => (t.in || scenesOf(t.bird)).map(s => { const p = timesOf(t, s); return SCENES[s].name + (p.length === 4 ? '' : `（${p.join('、')}）`); }).join('、');
function part(f, bird, title, sub) {
  const i = el('img'), ok = !!bird && gotPart(f, bird); i.alt = ''; i.width = 130; i.height = 100; if (bird) setThumb(i, bird); else i.hidden = true;
  return el('li', (ok ? 'ok' : '') + (bird && !seen.data[bird] ? ' locked' : ''), bird ? i : el('span', 'blank', '？'), el('div', '', el('b', '', title), el('span', '', sub)), ok ? gotMark() : null);
}
function rows(f) {
  if (f.parts) return f.parts.map(t => part(f, t.bird, birdById[t.bird].zh + t.does, whereOf(t)));
  const got = Object.keys(record[f.id] || {}).slice(0, f.any), where = `${f.in.map(s => SCENES[s].name).join('、')}（夜晚除外）`;
  return Array.from({ length: f.any }, (_, i) => got[i] ? part(f, got[i], birdById[got[i]].zh + f.does, where) : part(f, null, (got.length ? '另一種小鳥' : `第${'一二三'[i]}種小鳥`) + f.does, where));
}
export function featsPage(page) {
  document.title = '成就｜賞鳥窗戶'; const list = el('div', 'feats');
  for (const f of FEATS) { const d = isDone(f); list.append(el('section', d ? 'feat done' : 'feat', el('header', '', el('h2', '', f.name), d ? null : el('span', '', `${progress(f)} / ${need(f)}`)), d ? stamp() : null, el('p', '', f.text), el('ul', '', ...rows(f)))); }
  page.append(bar('成就', '#/', '回到窗邊', el('span', '', `達成 ${FEATS.filter(isDone).length} / ${FEATS.length}`)), el('div', 'wrap', el('p', 'hint', '看到鳥在做這些事，就拍張照。早一點、晚一點按快門都算，不用急。'), list));
}
