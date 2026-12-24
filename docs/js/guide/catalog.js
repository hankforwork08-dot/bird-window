/**
 * 圖鑑的資料入口：把分散在各檔、用同一個 id 串起來的資料併成一筆。
 *   基本資料 birds/registry.js　介紹 birds/intros.js　外觀 birds/looks.js　叫聲 audio/manifest.js　場景 scenes/*Rules.js
 * 圖鑑畫面只讀這裡，不直接碰其他檔案。
 */
import { BIRDS, birdById } from '../birds/registry.js';
import { LOOKS } from '../birds/looks.js';
import '../birds/looks2.js';
import { CALLS } from '../audio/manifest.js';
import { SCENES, scenesOf } from '../scenes/index.js';
/** 圖鑑的目標鳥種數，用來顯示還缺幾種 */
export const TARGET = 100;
const SEASON = { resident: '留鳥，全年可見', winter: '冬候鳥，秋冬到隔年春天', summer: '夏候鳥，春夏' };
const NAMES = { male: '雄鳥', female: '雌鳥', juvenile: '幼鳥' };
export const entries = BIRDS.map(b => ({ id: b.id, zh: b.zh, en: b.en, scenes: scenesOf(b.id) }));
export const sceneNames = Object.entries(SCENES).map(([id, s]) => [id, s.name]);
export function entry(id) {
  if (!Object.hasOwn(birdById, id)) return null; const b = birdById[id], L = LOOKS[id], looks = ['female', 'juvenile'].filter(v => L[v] && b.variants.includes(v));
  return { ...b, seasonText: SEASON[b.season], sceneText: scenesOf(id).map(s => SCENES[s].name).join('、'), calls: CALLS[id] || [], looks: looks.length ? [[looks[0] === 'female' ? 'male' : 'adult', looks[0] === 'female' ? NAMES.male : '成鳥'], ...looks.map(v => [v, NAMES[v]])] : [] };
}
