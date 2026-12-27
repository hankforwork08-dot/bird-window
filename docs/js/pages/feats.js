/** 成就頁：每個成就要看哪些鳥做什麼、去哪裡看。內容全部來自 feats/list.js 與各場景的出沒規則 */
import { el, bar, gotMark, stamp } from '../ui/dom.js';
import { setThumb } from '../ui/thumbs.js';
import { birdById } from '../birds/registry.js';
import { SCENES, scenesOf } from '../scenes/index.js';
import { t as tr, TITLE, list as series } from '../i18n.js';
import { PERIODS, periodName } from '../core/time.js';
import { seen } from '../core/photo.js';
import { FEATS, need } from '../feats/list.js';
import { gotPart, progress, isDone, record } from '../feats/tracker.js';
/** 這個場景裡哪些時段看得到；夜裡在睡覺的鳥，那個時段不算 */
export const timesOf = (t, s) => { const R = SCENES[s].rules; return PERIODS.filter(p => R.weights[p][t.bird] && (!t.when || t.when.includes(p)) && !(p === '夜晚' && R.sleepers.includes(t.bird))); };
/** 去哪裡、什麼時候看得到，例如「公園（白天、黃昏）、都市（白天）」 */
export const whereOf = t => series((t.in || scenesOf(t.bird)).map(s => { const p = timesOf(t, s); return SCENES[s].name + (p.length === 4 ? '' : tr(`（${series(p.map(periodName))}）`, ` (${series(p.map(periodName))})`)); }));
function part(f, bird, title, sub) {
  const i = el('img'), ok = !!bird && gotPart(f, bird); i.alt = ''; i.width = 130; i.height = 100; if (bird) setThumb(i, bird); else i.hidden = true;
  return el('li', (ok ? 'ok' : '') + (bird && !seen.data[bird] ? ' locked' : ''), bird ? i : el('span', 'blank', tr('？', '?')), el('div', '', el('b', '', title), el('span', '', sub)), ok ? gotMark() : null);
}
function rows(f) {
  if (f.parts) return f.parts.map(t => part(f, t.bird, birdById[t.bird].name + tr('', ' ') + t.does, whereOf(t)));
  const got = Object.keys(record[f.id] || {}).slice(0, f.any), where = series(f.in.map(s => SCENES[s].name)) + tr('（夜晚除外）', ' (except at night)');
  return Array.from({ length: f.any }, (_, i) => got[i] ? part(f, got[i], birdById[got[i]].name + tr('', ' ') + f.does, where) : part(f, null, (got.length ? tr('另一種小鳥', 'Another small bird') : tr(`第${'一二三'[i]}種小鳥`, ['One', 'A second', 'A third'][i] + ' small bird')) + tr('', ' ') + f.does, where));
}
export function featsPage(page) {
  document.title = `${tr('成就', 'Badges')}｜${TITLE}`; const list = el('div', 'feats');
  for (const f of FEATS) { const d = isDone(f); list.append(el('section', d ? 'feat done' : 'feat', el('header', '', el('h2', '', f.name), d ? null : el('span', '', `${progress(f)} / ${need(f)}`)), d ? stamp() : null, el('p', '', f.text), el('ul', '', ...rows(f)))); }
  page.append(bar(tr('成就', 'Badges'), '#/', undefined, el('span', '', `${tr('達成', 'Earned')} ${FEATS.filter(isDone).length} / ${FEATS.length}`)), el('div', 'wrap', el('p', 'hint', tr('看到鳥在做這些事，就拍張照。早一點、晚一點按快門都算，不用急。', 'When you see a bird doing one of these things, take a photo. A little early or a little late still counts, so there is no rush.')), list));
}
