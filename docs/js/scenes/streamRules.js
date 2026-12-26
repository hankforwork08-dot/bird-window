/**
 * 溪流的出沒規則（純資料，欄位說明見 parkRules.js，以下是溪流多用到的欄位）
 *   ground   走動時偏好的地面：beach 石灘 / shallow 淺水 / mud 泥灘 / grass 草地
 *   speed    步行速度   amphib 可下水游   enter、exit 進退場：fly 飛 / cover 草叢 / dive 潛水
 *   brood    帶頭的成鳥身後跟幾隻雛鳥（見 core/brood.js，外觀寫在 looks 的 chick）
 *   big      大型鷺科（會嚇到害羞的鳥）   shy 一受驚就跑進草叢   avoid 停棲時避開大型鷺
 *   wag 尾巴上下擺   cock 翹尾   flick 彈尾   bound 波浪飛行   flightCall 起飛時鳴叫機率
 */
export const STREAM_RULES = {
  tick: 10, maxSpecies: 5, scatterPause: 4,
  weights: {
    清晨: { whitewagtail: 12, greywagtail: 10, kingfisher: 10, moorhen: 12, waterhen: 12, littleegret: 10, greyheron: 8, spotbill: 10, grebe: 6, blackcrowned: 5, plainprinia: 5 },
    白天: { swift: 8, whitewagtail: 8, greywagtail: 6, kingfisher: 12, plainprinia: 6, yellowprinia: 5, moorhen: 8, littleegret: 12, greategret: 8, greyheron: 6, cattleegret: 8, grebe: 6, spotbill: 10 },
    黃昏: { whitewagtail: 8, greywagtail: 6, kingfisher: 6, moorhen: 8, waterhen: 10, littleegret: 10, greategret: 6, greyheron: 8, spotbill: 10, grebe: 5, swift: 6, blackcrowned: 12 },
    夜晚: { blackcrowned: 40, waterhen: 10, moorhen: 10, spotbill: 10 },
  },
  sleepers: ['waterhen', 'moorhen', 'spotbill'],
  birds: {
    swift: { limit: 16, stay: [10, 30], group: [10, 14], gap: 0, home: ['air'], special: 'aerial', act: { sing: 1 } },
    whitewagtail: { limit: 3, stay: [30, 60], group: [1, 1], home: ['beach', 'beach', 'shallow', 'rock'], ground: ['beach', 'beach', 'shallow'], gait: 'walk', speed: .55, move: [9, 20], tempo: [.2, 1], act: { walk: 7, peck: 4, look: 2, sing: 2 }, wag: [.34, 9], bound: true, flightCall: .8 },
    greywagtail: { limit: 2, stay: [30, 60], group: [1, 1], home: ['rock', 'rock', 'rock', 'beach'], ground: ['beach', 'shallow'], gait: 'walk', speed: .5, move: [6, 14], tempo: [.3, 1.2], act: { walk: 4, peck: 3, look: 3, sing: 2 }, wag: [.55, 8], bound: true, flightCall: .8 },
    kingfisher: { limit: 1, stay: [20, 40], group: [1, 1], home: ['over', 'over', 'rock'], move: [999, 999], tempo: [.4, 1.5], act: { still: 5, nod: 3, plunge: 3, look: 2, sing: .8 }, avoid: true, flightCall: .7, callFirst: true },
    plainprinia: { limit: 2, stay: [20, 40], group: [1, 1], home: ['reed'], move: [5, 11], tempo: [.2, 1], act: { sing: 6, look: 3, sidestep: 3, tailwag: 1 }, cock: .75, callFirst: true },
    yellowprinia: { limit: 2, stay: [20, 40], group: [1, 1], home: ['reed'], move: [5, 11], tempo: [.2, 1], act: { sing: 6, look: 3, sidestep: 3, tailwag: 1 }, cock: .85, callFirst: true },
    moorhen: { limit: 2, stay: [60, 120], group: [1, 1], brood: [2, 3], home: ['mud'], ground: ['mud', 'shallow'], gait: 'walk', speed: .3, amphib: true, enter: 'cover', exit: 'cover', shy: true, tempo: [.4, 1.8], act: { swim: 5, walk: 4, peck: 4, look: 2, sing: 1 }, flick: 1, nod: 1 },
    waterhen: { limit: 1, stay: [60, 120], group: [1, 1], home: ['mud'], ground: ['mud', 'mud', 'beach'], gait: 'walk', speed: .34, enter: 'cover', exit: 'cover', shy: true, tempo: [.4, 2], act: { walk: 6, peck: 4, look: 3, sing: 1.4 }, flick: .8, nod: .6 },
    littleegret: { limit: 3, stay: [30, 90], group: [1, 1], home: ['shallow', 'shallow', 'shallow', 'rock'], ground: ['shallow'], gait: 'walk', speed: .3, move: [22, 45], tempo: [.3, 1.6], act: { walk: 5, stab: 4, stir: 3, freeze: 2, preen: .8, sing: .3 }, big: true, space: 1.2 },
    greategret: { limit: 2, stay: [60, 180], group: [1, 1], home: ['shallow'], ground: ['shallow'], gait: 'walk', speed: .17, tempo: [.8, 2.5], act: { walk: 4, stab: 2.5, freeze: 5, preen: .6, sing: .25 }, big: true, space: 1.6 },
    greyheron: { limit: 1, stay: [60, 180], group: [1, 1], home: ['shallow', 'shallow', 'beach'], ground: ['shallow'], gait: 'walk', speed: .13, tempo: [1, 3], act: { freeze: 9, walk: 1.5, stab: 1.6, neck: 1, sing: .3 }, big: true, space: 1.8, flightCall: .7 },
    cattleegret: { limit: 6, stay: [60, 120], group: [3, 5], gap: 0, home: ['grass'], ground: ['grass'], gait: 'walk', speed: .3, near: 1.5, tempo: [.3, 1.8], act: { walk: 6, peck: 4, look: 2, preen: 1.2, neck: 1, sing: .3 }, space: .7 },
    grebe: { limit: 2, stay: [60, 180], group: [1, 1], home: ['water'], enter: 'dive', exit: 'dive', tempo: [.4, 1.8], act: { swim: 5, submerge: 5, look: 2, preen: .8, sing: 1 }, avoid: true },
    spotbill: { limit: 3, stay: [60, 180], group: [2, 3], gap: 0, home: ['water'], ground: ['beach', 'shallow'], gait: 'walk', speed: .2, amphib: true, near: 1.5, tempo: [.5, 2.6], act: { swim: 6, upend: 3, preen: 2, walk: 1, look: 1.5, sing: 1 } },
    blackcrowned: { limit: 3, stay: [60, 180], group: [1, 1], home: ['shallow', 'over', 'rock', 'bigrock'], ground: ['shallow', 'mud'], gait: 'walk', speed: .18, move: [30, 60], tempo: [.6, 2.2], act: { hunch: 3, stab: 4, walk: 3, freeze: 2, neck: 1, sing: .5 }, acts: { 白天: { hunch: 8, look: 1, preen: 1 } }, homes: { 白天: ['over', 'bigrock'] }, space: 1, flightCall: .6 },
  },
};
