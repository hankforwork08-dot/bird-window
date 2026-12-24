/**
 * 海邊的出沒規則（純資料，共用欄位見 parkRules.js 與 streamRules.js，以下是海邊多用到的）
 *   runner  跑—停—啄的步態   space 彼此間距   roost 夜裡留在灘上縮頸睡覺的鳥
 *   wheel   整群起飛、同步翻轉一圈再落下的間隔秒
 *   air     空中盤旋的樣子；airShare 為一群裡有多少比例在天上
 *   special fisher 魚鷹捕魚事件
 */
export const SEASIDE_RULES = {
  tick: 10, maxSpecies: 5, scatterPause: 4,
  weights: {
    清晨: { kentish: 10, stilt: 10, avocet: 8, spoonbill: 8, turnstone: 6, dunlin: 12, greenshank: 6, whimbrel: 6, commonsand: 6, gull: 8, teal: 8, shoveler: 6, greyheron: 5, greategret: 5 },
    白天: { kentish: 10, stilt: 10, avocet: 8, spoonbill: 6, turnstone: 6, dunlin: 12, greenshank: 6, whimbrel: 6, commonsand: 6, gull: 10, teal: 8, shoveler: 6, greategret: 6, greyheron: 5, osprey: 5 },
    黃昏: { kentish: 8, stilt: 8, avocet: 6, spoonbill: 12, dunlin: 10, greenshank: 6, whimbrel: 5, commonsand: 5, gull: 8, teal: 10, shoveler: 8, greyheron: 6 },
    夜晚: { spoonbill: 20, teal: 15, shoveler: 10 },
  },
  sleepers: [], roost: ['kentish', 'stilt', 'avocet', 'turnstone', 'dunlin', 'greenshank', 'whimbrel', 'commonsand'],
  birds: {
    greategret: { limit: 2, stay: [60, 180], group: [1, 1], home: ['shallow'], ground: ['shallow'], gait: 'walk', speed: .17, tempo: [.8, 2.5], act: { walk: 4, stab: 2.5, freeze: 5, preen: .6, sing: .25 }, space: 1.6 },
    greyheron: { limit: 1, stay: [60, 180], group: [1, 1], home: ['shallow', 'shallow', 'mud'], ground: ['shallow'], gait: 'walk', speed: .13, tempo: [1, 3], act: { freeze: 9, walk: 1.5, stab: 1.6, neck: 1, sing: .3 }, space: 1.8, flightCall: .7 },
    kentish: { limit: 6, stay: [60, 120], group: [3, 6], gap: 0, home: ['sand'], ground: ['sand', 'sand', 'mud'], gait: 'walk', speed: .95, runner: true, near: 1.7, space: .4, tempo: [.3, 1.6], act: { walk: 8, dab: 4, look: 3, sing: 1 } },
    stilt: { limit: 8, stay: [60, 180], group: [3, 6], gap: 0, home: ['shallow'], ground: ['shallow'], gait: 'walk', speed: .3, near: 2, space: .6, tempo: [.3, 1.4], act: { walk: 6, dab: 6, look: 2, sing: 1.6, preen: .6 }, flightCall: .5 },
    avocet: { limit: 6, stay: [60, 180], group: [3, 5], gap: 0, home: ['shallow'], ground: ['shallow'], gait: 'walk', speed: .26, near: 1.9, space: .7, tempo: [.2, .9], act: { sweep: 8, walk: 3, look: 1.5, sing: 1, preen: .6 } },
    spoonbill: { limit: 8, stay: [120, 300], group: [3, 6], gap: 0, home: ['shallow'], ground: ['shallow'], gait: 'walk', speed: .24, near: 2.1, space: .95, tempo: [.3, 1.2], act: { sweep: 8, walk: 3, look: 1, preen: 1, sing: .2 }, acts: { 白天: { hunch: 7, preen: 1.5, look: 1, sweep: 1.2, sing: .2 } } },
    turnstone: { limit: 5, stay: [60, 120], group: [2, 4], gap: 0, home: ['gravel'], ground: ['gravel'], gait: 'walk', speed: .6, near: 1.4, space: .4, tempo: [.2, .8], act: { flip: 7, walk: 5, dab: 2, look: 1.5, sing: .8 } },
    dunlin: { limit: 15, stay: [60, 180], group: [9, 14], gap: 0, home: ['mud'], ground: ['mud'], gait: 'walk', speed: .42, near: 1.5, space: .24, tempo: [.05, .5], act: { stitch: 10, walk: 4, look: 1, sing: .4 }, wheel: [16, 34] },
    greenshank: { limit: 4, stay: [60, 120], group: [1, 3], gap: 0, home: ['shallow'], ground: ['shallow'], gait: 'walk', speed: .3, near: 2, space: .8, tempo: [.3, 1.5], act: { dash: 5, walk: 4, dab: 3, look: 2.5, sing: 1.4 }, flightCall: .8 },
    whimbrel: { limit: 4, stay: [60, 120], group: [2, 3], gap: 0, home: ['mud', 'sand'], ground: ['mud', 'sand'], gait: 'walk', speed: .22, near: 1.9, space: .8, tempo: [.4, 1.6], act: { probe: 6, walk: 5, look: 2, sing: 1.2 }, flightCall: .6 },
    commonsand: { limit: 3, stay: [60, 120], group: [1, 1], home: ['rock', 'mud', 'gravel'], ground: ['mud', 'gravel'], gait: 'walk', speed: .42, move: [14, 28], tempo: [.2, 1], act: { walk: 6, dab: 4, look: 2, sing: 1 }, wag: [.5, 10], stiff: true, flightCall: .9 },
    gull: { limit: 12, stay: [60, 180], group: [5, 9], gap: 0, home: ['water', 'water', 'mud', 'post'], ground: ['mud'], gait: 'walk', speed: .24, near: 2.4, space: .7, amphib: true, restless: [9, 20], tempo: [.5, 2.4], act: { swim: 4, look: 3, snatch: 2.5, dab: 1.5, preen: 1.5, sing: 2 }, airShare: .5, air: { c: [0, 1.9, -13.5], r: [5.2, .9, 4.4], w: .55, beat: 17, dip: .5 }, flightCall: .3 },
    teal: { limit: 10, stay: [60, 180], group: [4, 8], gap: 0, home: ['water'], ground: ['mud'], gait: 'walk', speed: .2, near: 1.7, space: .5, amphib: true, tempo: [.4, 2.2], act: { swim: 6, upend: 4, filter: 2, preen: 1.5, look: 1, sing: 1 } },
    shoveler: { limit: 6, stay: [60, 180], group: [3, 5], gap: 0, home: ['water'], ground: ['mud'], gait: 'walk', speed: .2, near: 1.6, space: .6, amphib: true, tempo: [.1, .8], act: { filter: 9, swim: 3, preen: 1, look: .8, sing: .6 } },
    osprey: { limit: 1, special: 'fisher', act: { sing: 1 } },
  },
};
