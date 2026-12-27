/**
 * 高山林木下方的出沒規則（純資料，共用欄位見 parkRules.js 與 streamRules.js）
 *   fog   濃霧事件：every 相隔秒數、last 持續秒數、boost 濃霧期間各鳥種的權重倍率、call 點名這些鳥時一併起霧
 *   duet  同伴會接著對唱
 */
import { t } from '../i18n.js';
export const ALPINE_RULES = {
  tick: 10, maxSpecies: 5, scatterPause: 4, fogText: t('起霧了，留意平常躲著的雉雞。', 'The fog is rolling in. Watch for pheasants that usually stay hidden.'), scatterText: t('太熱鬧了，全都鑽進林子裡！', 'Too crowded! They all slipped into the forest.'),
  fog: { every: [55, 100], last: [38, 55], boost: { mikado: 6, swinhoe: 5, hillpartridge: 3 }, call: ['mikado'] },
  weights: {
    清晨: { hillpartridge: 15, swinhoe: 12, mikado: 10, collaredrobin: 15, whitetailedrobin: 10, shortwing: 10, cupwing: 10, scalythrush: 8 },
    白天: { collaredrobin: 15, whitetailedrobin: 12, shortwing: 12, cupwing: 12, scalythrush: 10, hillpartridge: 8, swinhoe: 5, mikado: 4 },
    黃昏: { hillpartridge: 15, swinhoe: 12, mikado: 10, collaredrobin: 10, whitetailedrobin: 8, shortwing: 8, cupwing: 8, scalythrush: 8 },
    夜晚: { scalythrush: 15, collaredrobin: 15, shortwing: 10 },
  },
  sleepers: ['scalythrush', 'collaredrobin', 'shortwing'],
  birds: {
    hillpartridge: { limit: 4, stay: [60, 180], group: [2, 5], brood: [2, 3], gap: [.5, 1.6], home: ['litter'], ground: ['litter', 'litter', 'trail'], gait: 'walk', speed: .24, enter: 'cover', exit: 'cover', near: 1.4, space: .45, tempo: [.2, 1.2], act: { scratch: 7, walk: 5, dab: 3, look: 2, sing: 1.6 }, nod: .5, duet: true, callFirst: true },
    swinhoe: { limit: 2, stay: [120, 240], group: [1, 2], gap: [1.5, 4], home: ['stage'], ground: ['stage'], males: .75, gait: 'walk', speed: .2, enter: 'cover', exit: 'cover', near: 1.8, space: .9, tempo: [.5, 2], act: { walk: 7, scratch: 4, dab: 3, look: 3, flap: .8, sing: .5 }, nod: .4 },
    mikado: { limit: 1, stay: [120, 300], group: [1, 1], home: ['stage'], ground: ['stage'], males: .75, gait: 'walk', speed: .15, enter: 'cover', exit: 'cover', space: 1, tempo: [.8, 2.6], act: { walk: 8, look: 3, dab: 3, freeze: 1.5, sing: .5 }, nod: .3 },
    collaredrobin: { limit: 3, stay: [30, 90], group: [1, 2], gap: [.8, 3], home: ['low', 'low', 'stone', 'log', 'trail'], ground: ['trail', 'litter'], gait: 'hop', move: [6, 13], tempo: [.2, 1.1], act: { tailwag: 6, look: 3, hop: 3, dab: 2, sing: 2.4, sidestep: 1.5 }, near: 3 },
    whitetailedrobin: { limit: 2, stay: [30, 90], group: [1, 1], home: ['low', 'log', 'stone'], ground: ['litter', 'moss'], gait: 'hop', move: [10, 20], tempo: [.5, 2], act: { fan: 6, look: 4, hop: 2, dab: 1.5, sing: 1.6 } },
    shortwing: { limit: 2, stay: [30, 90], group: [1, 1], home: ['moss', 'moss', 'log'], ground: ['moss', 'litter'], gait: 'hop', move: [12, 24], tempo: [.15, .9], act: { hop: 7, dab: 4, look: 2, sing: 2.6 }, sleepHome: ['low'] },
    cupwing: { limit: 2, stay: [30, 60], group: [1, 1], home: ['moss', 'moss', 'log', 'stone'], ground: ['moss', 'moss', 'litter'], gait: 'walk', speed: .8, runner: true, move: [9, 18], tempo: [.05, .3], act: { walk: 9, dab: 4, sing: 2 } },
    scalythrush: { limit: 2, stay: [60, 120], group: [1, 1], home: ['litter', 'litter', 'trail'], ground: ['litter', 'trail'], gait: 'hop', tempo: [.4, 1.6], act: { hop: 6, worm: 4, dab: 2, look: 3, sing: .8 }, sleepHome: ['low'] },
  },
};
