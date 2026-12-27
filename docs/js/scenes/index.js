/**
 * 場景清單：觀景窗、圖鑑共用這一份。
 * 要加新場景，只要寫好 create／rules 兩個檔，再在這裡多一列；左上角的場景鈕和圖鑑的分類都會自己長出來。
 */
import { t } from '../i18n.js';
import { createParkScene } from './park.js';
import { PARK_RULES } from './parkRules.js';
import { createStreamScene } from './stream.js';
import { STREAM_RULES } from './streamRules.js';
import { createSeasideScene } from './seaside.js';
import { SEASIDE_RULES } from './seasideRules.js';
import { createAlpineScene } from './alpine.js';
import { ALPINE_RULES } from './alpineRules.js';
import { createCityScene } from './city.js';
import { CITY_RULES } from './cityRules.js';
import { createFoothillScene } from './foothill.js';
import { FOOTHILL_RULES } from './foothillRules.js';
import { createGorgeScene } from './gorge.js';
import { GORGE_RULES } from './gorgeRules.js';
import { createHighmtnScene } from './highmtn.js';
import { HIGHMTN_RULES } from './highmtnRules.js';

export const SCENES = {
  park: { name: t('公園', 'Park'), create: createParkScene, rules: PARK_RULES, wait: t('正在走回公園…', 'Walking back to the park…') },
  stream: { name: t('溪流', 'Stream'), create: createStreamScene, rules: STREAM_RULES, wait: t('正在走到溪邊…', 'Walking to the stream…') },
  seaside: { name: t('海邊', 'Seaside'), create: createSeasideScene, rules: SEASIDE_RULES, wait: t('正在走到海邊…', 'Walking to the sea…') },
  alpine: { name: t('高山林下', 'Forest'), create: createAlpineScene, rules: ALPINE_RULES, wait: t('正在走進山裡…', 'Walking into the mountain forest…') },
  city: { name: t('都市', 'City'), create: createCityScene, rules: CITY_RULES, wait: t('正在回到城裡…', 'Heading back to the city…') },
  foothill: { name: t('淺山', 'Foothills'), create: createFoothillScene, rules: FOOTHILL_RULES, wait: t('正在走進淺山…', 'Walking into the foothills…') },
  gorge: { name: t('淺山溪流', 'Gorge'), create: createGorgeScene, rules: GORGE_RULES, wait: t('正在走下溪谷…', 'Climbing down to the gorge…') },
  highmtn: { name: t('高山', 'Alpine'), create: createHighmtnScene, rules: HIGHMTN_RULES, wait: t('正在爬上高山…', 'Climbing the high mountains…') },
};
/** 某種鳥會出現在哪些場景（直接看出沒規則，不另外寫一份） */
export const scenesOf = id => Object.keys(SCENES).filter(s => SCENES[s].rules.birds[id]);
