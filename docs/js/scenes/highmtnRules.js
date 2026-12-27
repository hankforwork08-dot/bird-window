/**
 * 高山的出沒規則（純資料，共用欄位見 parkRules.js 與 streamRules.js）
 *   wave  鳥浪：ids 各鳥種一次來幾隻、min 至少幾種才成浪、stay 停留、every 相隔、first 進場後第一次
 *   bath  樹樁水池洗澡（流程見 core/bath.js）：birds 會洗的小型鳥、group 一次幾隻、every 相隔、first 進場後第一次
 *   mobPerches  圍攻鵂鶹時小鳥聚集的位置   headDown 頭下腳上爬樹幹   fog 雲霧飄過（帶一點雪）
 */
import { t } from '../i18n.js';
const tips = ['bough', 'bough', 'limb', 'top'];
export const HIGHMTN_RULES = {
  tick: 10, maxSpecies: 5, scatterPause: 4, scatterText: t('太熱鬧了，全都飛進霧林裡！', 'Too crowded! They all flew into the misty forest.'), fogText: t('雲霧飄過來了，還夾著細雪。', 'Mist is drifting over, with a little fine snow.'),
  fog: { every: [130, 210], last: [30, 45], boost: {}, call: [] },
  wave: { ids: { blackthroatedtit: [6, 8], yuhina: [5, 8], coaltit: [3, 5], flamecrest: [3, 4], barwing: [2, 3] }, min: 3, stay: [26, 36], every: [90, 150], first: [45, 80] },
  bath: { birds: ['blackthroatedtit', 'greenbackedtit', 'yellowtit', 'coaltit', 'yuhina', 'sibia', 'barwing', 'laughingthrush', 'flamecrest', 'rosefinch', 'wren', 'niltava'], group: [1, 3], every: [14, 28], first: [8, 16] },
  mobPerches: ['snag', 'limb', 'bough', 'top', 'shrub'],
  weights: {
    清晨: { yuhina: 15, sibia: 12, blackthroatedtit: 12, greenbackedtit: 10, laughingthrush: 12, barwing: 8, flamecrest: 8, coaltit: 8, nuthatch: 6, rosefinch: 6, wren: 6, owlet: 5 },
    白天: { yuhina: 12, sibia: 10, blackthroatedtit: 10, greenbackedtit: 10, laughingthrush: 10, flamecrest: 10, coaltit: 8, nuthatch: 8, barwing: 8, niltava: 6, yellowtit: 5, nutcracker: 6, rosefinch: 6, wren: 5, owlet: 4 },
    黃昏: { yuhina: 12, sibia: 10, laughingthrush: 12, blackthroatedtit: 10, greenbackedtit: 8, barwing: 6, rosefinch: 8, wren: 6, owlet: 6, woodowl: 5 },
    夜晚: { woodowl: 50, laughingthrush: 10, yuhina: 10 },
  },
  sleepers: ['laughingthrush', 'yuhina'],
  birds: {
    blackthroatedtit: { limit: 10, stay: [30, 60], group: [7, 10], gap: [.05, .4], home: ['bough', 'limb', 'shrub', 'cane'], move: [3, 7], near: 2.4, tempo: [.05, .4], act: { sidestep: 5, peck: 4, hang: 3, look: 3, sing: 2 } },
    greenbackedtit: { limit: 3, stay: [30, 60], group: [1, 3], gap: [.5, 2], home: ['limb', 'bough', 'shrub'], move: [7, 14], tempo: [.2, 1], act: { sing: 4, peck: 4, hang: 2, look: 3, sidestep: 2 }, callFirst: true },
    yuhina: { limit: 10, stay: [30, 60], group: [6, 10], gap: [.05, .5], home: ['limb', 'shrub', 'bough', 'cane'], move: [4, 9], near: 2.6, tempo: [.1, .7], act: { sing: 4, peck: 4, sidestep: 4, hang: 2, look: 3 }, callFirst: true, sleepHome: ['limb', 'shrub'] },
    sibia: { limit: 4, stay: [30, 90], group: [2, 4], gap: [.5, 2], home: ['limb', 'limb', 'top', 'shrub'], move: [9, 18], tempo: [.4, 1.6], act: { sing: 5, look: 3, peck: 3, sidestep: 2 }, duet: true, callFirst: true },
    laughingthrush: { limit: 4, stay: [60, 120], group: [2, 4], gap: [.5, 2], home: ['terrace', 'terrace', 'log', 'shrub', 'sill', 'rock'], ground: ['terrace', 'rocky'], gait: 'hop', move: [10, 22], near: 2.6, tempo: [.3, 1.3], act: { hop: 6, dab: 4, look: 3, sing: 2.5 }, sleepHome: ['shrub', 'cane'] },
    yellowtit: { limit: 2, stay: [30, 60], group: [1, 2], gap: [1, 3], home: ['limb', 'bough', 'top'], move: [8, 16], tempo: [.3, 1.2], act: { sing: 4, peck: 4, hang: 2, look: 3 }, callFirst: true },
    nuthatch: { limit: 2, stay: [30, 60], group: [1, 2], gap: [2, 6], home: ['trunk'], headDown: true, tempo: [.1, .6], act: { climb: 7, peck: 3, look: 2, sing: 2.5 } },
    flamecrest: { limit: 6, stay: [20, 40], group: [3, 5], gap: [.1, .6], home: ['top', 'bough', 'bough'], move: [3, 7], near: 2.2, tempo: [.05, .4], act: { hover: 4, peck: 4, sidestep: 3, look: 3, sing: 2 } },
    nutcracker: { limit: 2, stay: [60, 120], group: [1, 2], gap: [2, 6], home: ['top', 'snag', 'top'], move: [18, 34], tempo: [.5, 2], act: { sing: 4, peck: 4, look: 3, tailwag: 1 }, callFirst: true, flightCall: .5 },
    barwing: { limit: 3, stay: [30, 90], group: [2, 3], gap: [.4, 1.6], home: ['limb', 'limb', 'bough', 'snag'], move: [9, 18], tempo: [.3, 1.2], act: { sidestep: 5, peck: 5, hang: 3, look: 2, sing: 2 } },
    coaltit: { limit: 6, stay: [30, 60], group: [4, 6], gap: [.1, .5], home: tips, move: [4, 9], near: 2.4, tempo: [.05, .5], act: { peck: 4, hang: 3, sidestep: 4, look: 3, sing: 3 } },
    rosefinch: { limit: 2, stay: [60, 120], group: [1, 2], gap: [1, 3], home: ['terrace', 'shrub', 'rock', 'log'], ground: ['terrace', 'rocky'], gait: 'hop', move: [14, 28], near: 2, tempo: [.4, 1.6], act: { hop: 4, dab: 5, look: 3, peck: 2, sing: 1.6 }, pairs: true },
    wren: { limit: 2, stay: [30, 90], group: [1, 1], home: ['rock', 'log', 'log', 'rock'], ground: ['rocky'], gait: 'hop', move: [6, 13], tempo: [.1, .8], act: { sing: 4, sidestep: 3, hop: 3, dab: 3, look: 2 }, cock: .9, callFirst: true },
    niltava: { limit: 2, stay: [30, 90], group: [1, 2], gap: [1, 4], home: ['limb', 'shrub', 'snag', 'cane'], move: [12, 24], tempo: [.4, 1.6], act: { sally: 4, look: 4, sing: 2.4, tailwag: 1 } },
    woodowl: { limit: 1, stay: [60, 180], group: [1, 1], home: ['limb', 'limb', 'snag'], tempo: [1, 4], act: { hoot: 5, headturn: 4, freeze: 2, mouse: .8 }, callFirst: true },
    owlet: { limit: 1, stay: [60, 120], group: [1, 1], home: ['snag', 'limb', 'snag'], tempo: [.8, 3], act: { hoot: 5, headturn: 4, look: 2 }, special: 'mobbed', callFirst: true },
  },
};
