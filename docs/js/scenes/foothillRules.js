/**
 * 淺山的出沒規則（純資料，共用欄位見 parkRules.js 與 streamRules.js）
 *   months 只在這些月份自然出現   special 'soar' 猛禽盤旋（orbit 軌道：c 圓心、r 半徑、w 角速度、loops 圈數、far 從多遠的天邊飛來與離開；全程要高過樹冠）   after 空中捕蟲回枝後接的動作
 */
import { t } from '../i18n.js';
const canopy = ['canopy', 'canopy', 'mid', 'top'];
export const FOOTHILL_RULES = {
  tick: 10, maxSpecies: 5, scatterPause: 4, scatterText: t('太熱鬧了，全都鑽進林子裡！', 'Too crowded! They all slipped into the forest.'),
  weights: {
    清晨: { bamboopartridge: 15, bulbul: 10, blackbulbul: 8, scimitar: 12, fulvetta: 12, rufousbabbler: 10, liocichla: 10, barbet: 6, bronzeddrongo: 5, bluemagpie: 8, pitta: 3 },
    白天: { bulbul: 10, blackbulbul: 8, barbet: 10, fulvetta: 10, rufousbabbler: 8, liocichla: 8, monarch: 8, bronzeddrongo: 8, minivet: 10, bluemagpie: 10, maroonoriole: 6, serpenteagle: 5, kite: 4, pitta: 3 },
    黃昏: { bamboopartridge: 12, bulbul: 8, scimitar: 10, fulvetta: 8, rufousbabbler: 8, liocichla: 8, bluemagpie: 8, barbet: 5, bronzeddrongo: 5, blackbulbul: 6, pitta: 3 },
    夜晚: { mountainscops: 50, bulbul: 10, fulvetta: 10 },
  },
  sleepers: ['bulbul', 'fulvetta'],
  birds: {
    bulbul: { limit: 5, stay: [110, 130], group: [2, 4], gap: [2, 5], home: ['snag', 'top', 'low', 'mid'], move: [25, 50], tempo: [.5, 2], act: { look: 4, sing: 4, peck: 2, flutter: 1.6, sidestep: 1 }, special: 'social', near: 2.5, callFirst: true, sleepHome: ['mid', 'low'] },
    blackbulbul: { limit: 8, stay: [55, 65], group: [6, 7], gap: 0, home: ['top', ...canopy], move: [7, 15], tempo: [.4, 1.5], act: { look: 4, peck: 3, sing: 3, sidestep: 2 } },
    barbet: { limit: 1, stay: [28, 34], group: [1, 1], home: ['mid', 'canopy', 'snag'], move: [14, 22], tempo: [.6, 2], act: { sing: 6, look: 3, peck: 3 }, callFirst: true },
    bamboopartridge: { limit: 4, stay: [60, 180], group: [3, 4], brood: [2, 3], gap: [.5, 1.6], home: ['litter'], ground: ['litter', 'edge', 'trail'], gait: 'walk', speed: .26, enter: 'cover', exit: 'cover', near: 1.4, space: .5, tempo: [.2, 1.2], act: { scratch: 6, walk: 5, dab: 3, look: 2, sing: 1 }, acts: { 清晨: { scratch: 4, walk: 4, dab: 2, look: 2, sing: 4 }, 黃昏: { scratch: 4, walk: 4, dab: 2, look: 2, sing: 4 } }, nod: .5, duet: true, callFirst: true },
    liocichla: { limit: 3, stay: [30, 90], group: [1, 2], gap: [1, 3], home: ['low'], move: [8, 16], near: 2.2, tempo: [.3, 1.4], act: { sing: 4, look: 3, sidestep: 4, peck: 2 }, duet: true },
    bluemagpie: { limit: 6, stay: [60, 120], group: [4, 6], gap: [.8, 1.3], home: ['mid', 'mid', 'canopy', 'snag'], file: [14, 26], near: 2.4, tempo: [.4, 1.6], act: { sing: 4, look: 3, tailwag: 3, peck: 1 }, flightCall: .4 },
    maroonoriole: { limit: 2, stay: [30, 90], group: [1, 2], gap: [1, 3], home: ['canopy', 'canopy', 'mid'], move: [12, 24], tempo: [.6, 2.2], act: { sing: 4, look: 4, peck: 2, sidestep: 1 }, callFirst: true },
    scimitar: { limit: 4, stay: [30, 90], group: [3, 4], gap: [.4, 1.2], home: ['low'], move: [7, 14], near: 2, tempo: [.2, 1.1], act: { sing: 4, sidestep: 4, peck: 3, look: 2 }, duet: true, callFirst: true },
    fulvetta: { limit: 10, stay: [30, 60], group: [7, 10], gap: [.1, .5], home: ['low', 'low', 'mid'], move: [4, 9], near: 2.6, tempo: [.1, .7], act: { sidestep: 5, peck: 4, look: 3, sing: 2.5, hang: 1 } },
    rufousbabbler: { limit: 6, stay: [30, 60], group: [4, 6], gap: [.2, .8], home: ['low'], move: [4, 9], near: 2.2, tempo: [.1, .6], act: { sidestep: 5, peck: 4, look: 2, sing: 3 } },
    monarch: { limit: 2, stay: [30, 60], group: [1, 2], gap: [1, 4], home: ['mid', 'mid', 'low'], move: [8, 16], tempo: [.2, 1], act: { sally: 4, fan: 3, look: 3, sing: 2.5, sidestep: 1 }, after: 'fan' },
    bronzeddrongo: { limit: 2, stay: [30, 60], group: [1, 2], gap: [1, 4], home: ['snag', 'canopy', 'mid'], move: [16, 30], tempo: [.3, 1.1], act: { sally: 4, sing: 4, tailwag: 3, look: 2 }, special: 'mob' },
    minivet: { limit: 8, stay: [30, 60], group: [6, 8], gap: [.05, .4], home: ['top', ...canopy], move: [6, 12], near: 2.8, tempo: [.3, 1.2], act: { look: 4, sing: 3, peck: 2, sidestep: 3, sally: .5 } },
    pitta: { limit: 1, stay: [30, 90], group: [1, 1], home: ['litter', 'stage'], ground: ['litter', 'stage'], gait: 'hop', tempo: [.3, 1.4], act: { hop: 6, dab: 3, worm: 2.5, look: 3, sing: 2 }, callFirst: true },
    mountainscops: { limit: 2, stay: [60, 180], group: [1, 1], home: ['mid', 'mid', 'snag', 'low'], tempo: [1, 4], act: { hoot: 6, headturn: 4, freeze: 2, mouse: .7 }, callFirst: true },
    serpenteagle: { limit: 1, group: [1, 1], special: 'soar', orbit: { c: [.35, 8.6, -30], r: [3.1, 3.4], w: .8, loops: 3.5, far: [3, 26, -105] }, act: { sing: 1 }, home: ['air'] },
    kite: { limit: 2, group: [1, 2], special: 'soar', twist: true, orbit: { c: [.35, 7.9, -28], r: [2.8, 3.2], w: .85, loops: 3.5, far: [3, 24, -105] }, act: { sing: 1 }, home: ['air'] },
  },
};
