/**
 * 淺山溪流的出沒規則（純資料，共用欄位見 parkRules.js 與 streamRules.js）
 *   special 'turf' 驅趕 turf 名單裡靠近的鳥（預設為同類）   spread 開合尾羽   pairs 雌雄成對   haul 會從水裡上岸休息
 *   exit 'low' 貼地直線飛進林子
 */
import { t } from '../i18n.js';
export const GORGE_RULES = {
  tick: 10, maxSpecies: 5, scatterPause: 4, scatterText: t('太熱鬧了，全都沿著溪谷飛走了！', 'Too crowded! They all flew off down the gorge.'),
  weights: {
    清晨: { plumbeous: 12, whistlingthrush: 12, whitewagtail: 10, greywagtail: 8, dipper: 10, forktail: 8, kingfisher: 8, mandarin: 8, bigscimitar: 8, duskyfulvetta: 10, emeralddove: 6 },
    白天: { plumbeous: 10, whitewagtail: 10, greywagtail: 8, commonsand: 8, kingfisher: 10, dipper: 8, whistlingthrush: 8, forktail: 6, mandarin: 8, emeralddove: 6, bigscimitar: 6, duskyfulvetta: 8, flowerpecker: 8, whitebacked: 6 },
    黃昏: { whistlingthrush: 12, plumbeous: 10, whitewagtail: 8, greywagtail: 6, dipper: 8, forktail: 6, kingfisher: 6, mandarin: 10, emeralddove: 6, bigscimitar: 6, duskyfulvetta: 6 },
    夜晚: { mandarin: 20, emeralddove: 10, duskyfulvetta: 10 },
  },
  sleepers: ['mandarin', 'emeralddove', 'duskyfulvetta'],
  birds: {
    whitewagtail: { limit: 3, stay: [30, 60], group: [1, 2], gap: [1, 4], home: ['gravel', 'gravel', 'rock'], ground: ['gravel', 'gravel', 'shallow'], gait: 'walk', speed: .55, move: [9, 20], tempo: [.2, 1], act: { walk: 7, peck: 4, look: 2, sing: 2 }, wag: [.34, 9], bound: true, flightCall: .8 },
    greywagtail: { limit: 2, stay: [30, 60], group: [1, 1], home: ['rock', 'rock', 'gravel'], ground: ['gravel', 'shallow'], gait: 'walk', speed: .5, move: [6, 14], tempo: [.3, 1.2], act: { walk: 4, peck: 3, look: 3, sing: 2 }, wag: [.55, 8], bound: true, flightCall: .8 },
    commonsand: { limit: 3, stay: [60, 120], group: [1, 2], gap: [1, 5], home: ['gravel', 'rock', 'gravel'], ground: ['gravel', 'shallow'], gait: 'walk', speed: .45, move: [12, 26], tempo: [.2, 1], act: { walk: 6, dab: 5, look: 2, sing: 1.4 }, wag: [.4, 7], stiff: true, flightCall: .8 },
    kingfisher: { limit: 1, stay: [20, 40], group: [1, 1], home: ['over', 'over', 'rock'], tempo: [.4, 1.5], act: { still: 5, nod: 3, plunge: 3, look: 2, sing: .8 }, flightCall: .7, callFirst: true },
    plumbeous: { limit: 2, stay: [60, 120], group: [1, 2], gap: [2, 6], home: ['rock', 'rock', 'fallrock'], ground: ['gravel'], gait: 'hop', move: [8, 16], tempo: [.3, 1.3], act: { fan: 4, sally: 3, look: 3, sing: 2.5 }, wag: [.3, 6], spread: 1.1, after: 'fan', special: 'turf', flightCall: .3 },
    dipper: { limit: 1, stay: [60, 120], group: [1, 1], home: ['rock', 'fallrock', 'rock'], move: [22, 40], tempo: [.3, 1.2], act: { bob: 7, wade: 2.4, look: 2, sing: 1.6 }, flightCall: .8 },
    whistlingthrush: { limit: 1, stay: [60, 120], group: [1, 1], home: ['rock', 'fallrock', 'bank', 'gravel'], ground: ['gravel', 'shallow'], gait: 'hop', move: [12, 24], tempo: [.4, 1.6], act: { fan: 4, hop: 4, dab: 3, look: 2, sing: 3 }, spread: .4, special: 'turf', turf: ['whistlingthrush', 'plumbeous', 'forktail'], callFirst: true, flightCall: .6 },
    forktail: { limit: 1, stay: [60, 120], group: [1, 1], home: ['fallrock', 'fallrock', 'rock'], ground: ['shallow', 'gravel'], gait: 'hop', move: [10, 20], tempo: [.2, 1], act: { fan: 6, dab: 5, look: 2, sing: 1 }, wag: [.22, 4], spread: 1.3 },
    mandarin: { limit: 4, stay: [60, 180], group: [2, 2], gap: 0, pairs: true, home: ['water', 'water', 'bank'], ground: ['gravel'], near: 1.4, haul: true, move: [22, 45], tempo: [.5, 2.6], act: { swim: 6, preen: 3, look: 2, upend: 1, sing: 1.2 }, sleepHome: ['water', 'bank'] },
    emeralddove: { limit: 2, stay: [60, 120], group: [1, 1], home: ['trail'], ground: ['trail', 'trail', 'forest'], gait: 'walk', speed: .3, exit: 'low', tempo: [.4, 1.8], act: { walk: 7, peck: 5, look: 2, coo: 2 }, nod: .8, sleepHome: ['low'] },
    bigscimitar: { limit: 3, stay: [30, 90], group: [2, 3], gap: [.4, 1.2], home: ['low', 'low', 'mid'], move: [8, 16], near: 2.2, tempo: [.3, 1.3], act: { sing: 4, peck: 4, sidestep: 3, look: 2 }, duet: true, callFirst: true },
    duskyfulvetta: { limit: 4, stay: [30, 60], group: [3, 4], gap: [.2, .8], home: ['low'], ground: ['forest'], move: [5, 10], near: 2, tempo: [.1, .7], act: { sidestep: 5, peck: 4, look: 2, sing: 2.5 } },
    flowerpecker: { limit: 4, stay: [20, 40], group: [2, 4], gap: [.2, .8], home: ['mistle', 'mistle', 'canopy'], move: [2.5, 6], near: 2, tempo: [.05, .5], act: { peck: 5, hang: 3, look: 2, sidestep: 3, sing: 2.5 } },
    whitebacked: { limit: 1, stay: [30, 60], group: [1, 1], home: ['trunk'], tempo: [.2, .8], act: { climb: 5, drum: 5, look: 1, sing: 1.5 } },
  },
};
