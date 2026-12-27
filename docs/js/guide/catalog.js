/**
 * 圖鑑的資料入口：把分散在各檔、用同一個 id 串起來的資料併成一筆。
 *   基本資料 birds/registry.js　介紹 birds/intros.js　外觀 birds/looks.js　叫聲 audio/manifest.js　場景 scenes/*Rules.js
 * 圖鑑畫面只讀這裡，不直接碰其他檔案。
 */
import { BIRDS, birdById } from '../birds/registry.js';
import { LOOKS } from '../birds/looks.js';
import '../birds/looks2.js';
import { CALLS } from '../audio/manifest.js';
import { t, list } from '../i18n.js';
import { SCENES, scenesOf } from '../scenes/index.js';
/** 圖鑑的目標鳥種數，用來顯示還缺幾種 */
export const TARGET = 100;
const SEASON = { resident: t('留鳥，全年可見', 'Resident, seen all year'), winter: t('冬候鳥，秋冬到隔年春天', 'Winter visitor, autumn to spring'), summer: t('夏候鳥，春夏', 'Summer visitor, spring and summer') };
const NAMES = { male: t('雄鳥', 'Male'), female: t('雌鳥', 'Female'), juvenile: t('幼鳥', 'Young') };
export const entries = BIRDS.map(b => ({ id: b.id, name: b.name, zh: b.zh, en: b.en, sci: b.sci, scenes: scenesOf(b.id) }));
export const sceneNames = Object.entries(SCENES).map(([id, s]) => [id, s.name]);
export function entry(id) {
  if (!Object.hasOwn(birdById, id)) return null; const b = birdById[id], L = LOOKS[id], looks = ['female', 'juvenile'].filter(v => L[v] && b.variants.includes(v));
  return { ...b, seasonText: SEASON[b.season], sceneText: list(scenesOf(id).map(s => SCENES[s].name)), calls: CALLS[id] || [], looks: looks.length ? [[looks[0] === 'female' ? 'male' : 'adult', looks[0] === 'female' ? NAMES.male : t('成鳥', 'Adult')], ...looks.map(v => [v, NAMES[v]])] : [] };
}
