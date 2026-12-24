/**
 * 都市的出沒規則（純資料，共用欄位見 parkRules.js 與 streamRules.js）
 *   restless 每隔幾秒起飛繞一圈   airShare 加入時直接在空中盤旋的機率   air 空中盤旋的範圍   gape 飛行時張嘴兜蟲
 *   actsAt 站在特定地面時改用的動作比重（沙坑裡多半在洗沙浴）
 *   file 整群魚貫換位置的間隔秒   wheel 整群起飛繞圈的間隔秒
 */
export const CITY_RULES = {
  tick: 10, maxSpecies: 5, scatterPause: 4,
  weights: {
    清晨: { sparrow: 15, whiteeye: 8, bulbul: 12, spotteddove: 10, pigeon: 12, treepie: 6, barnswallow: 8, pacificswallow: 6, magpie: 6, bluemagpie: 5, drongo: 5 },
    白天: { sparrow: 12, whiteeye: 7, bulbul: 10, myna: 15, spotteddove: 8, pigeon: 15, drongo: 8, magpie: 8, bluemagpie: 8, treepie: 5, barnswallow: 8, pacificswallow: 6, swift: 8, nightheron: 8 },
    黃昏: { sparrow: 12, bulbul: 10, myna: 8, spotteddove: 8, pigeon: 12, magpie: 8, bluemagpie: 6, treepie: 5, barnswallow: 10, pacificswallow: 8, swift: 8, drongo: 5, nightjar: 5 },
    夜晚: { nightjar: 50, sparrow: 10, pigeon: 10 },
  },
  sleepers: ['sparrow', 'pigeon'],
  birds: {
    barnswallow: { limit: 8, stay: [30, 90], group: [4, 6], gap: [.3, 1.2], home: ['wire', 'wire', 'wire', 'nest', 'eave'], restless: [7, 18], airShare: .4, air: { c: [-.4, 2.5, -9.5], r: [4.4, .6, 2.6], w: 1.15, beat: 40, dip: .5 }, near: 2, tempo: [.4, 1.6], act: { look: 3, preen: 4, sing: 3, sidestep: 1 } },
    pacificswallow: { limit: 6, stay: [30, 90], group: [3, 5], gap: [.3, 1.2], home: ['wire', 'wire', 'nest', 'eave'], restless: [7, 18], airShare: .35, air: { c: [.2, 2.7, -10], r: [4, .6, 2.6], w: 1.05, beat: 38, dip: .5 }, near: 2, tempo: [.4, 1.6], act: { look: 3, preen: 4, sing: 3, sidestep: 1 } },
    sparrow: { limit: 17, stay: [30, 90], group: [2, 5], gap: [.6, 3], home: ['wire', 'eave', 'plaza', 'sandpit', 'sandpit', 'bush'], ground: ['plaza', 'plaza', 'lawn', 'sandpit', 'sandpit'], actsAt: { sandpit: { dustbath: 6, look: 2, hop: 1.4, preen: 2, peck: 1, sing: 1 } }, gait: 'hop', move: [9, 22], tempo: [.25, 1.5], act: { look: 5, sidestep: 2, hop: 5, peck: 5, preen: 2, sing: 2, dustbath: .6 }, special: 'crowd', branchMax: 10, groundMax: 7, sleepHome: ['eave', 'bush'] },
    whiteeye: { limit: 8, stay: [10, 15], group: [5, 6], gap: 0, home: ['bush', 'branch', 'branch'], move: [1.4, 3.4], tempo: [.05, .4], act: { look: 5, peck: 3, hang: 2, sing: 1.4, sidestep: 3 }, near: 1.6 },
    bulbul: { limit: 5, stay: [110, 130], group: [2, 4], gap: [2, 5], home: ['top', 'wire', 'branch'], move: [25, 50], tempo: [.5, 2], act: { look: 4, sing: 4, peck: 2, flutter: 1.6, sidestep: 1 }, special: 'social', near: 2.5, callFirst: true },
    myna: { limit: 5, stay: [30, 60], group: [3, 5], gap: [.3, 1.2], home: ['plaza', 'plaza', 'lawn', 'wire'], ground: ['plaza', 'lawn'], gait: 'walk', move: [14, 30], tempo: [.3, 1.6], act: { look: 2, walk: 6, hop: 1.5, peck: 3, sing: 3 }, special: 'bully', space: .75 },
    spotteddove: { limit: 2, stay: [30, 60], group: [1, 2], gap: [1, 3], home: ['plaza', 'lawn', 'sandpit', 'wire'], ground: ['plaza', 'lawn', 'sandpit'], actsAt: { sandpit: { dustbath: 5, look: 2, walk: 2, peck: 2, preen: 2, coo: 1 } }, gait: 'walk', move: [14, 28], tempo: [.4, 1.8], act: { look: 2, walk: 6, peck: 5, coo: 2, bow: 2 } },
    pigeon: { limit: 12, stay: [60, 180], group: [5, 7], gap: [.1, .5], home: ['plaza', 'plaza', 'plaza', 'roof', 'ledge'], ground: ['plaza'], gait: 'walk', speed: .3, move: [20, 45], near: 1.9, tempo: [.3, 1.6], act: { walk: 7, peck: 5, court: 2.2, look: 2, preen: 1, coo: 1 }, nod: .9, space: .45, wheel: [35, 70], sleepHome: ['ledge', 'roof', 'eave'] },
    drongo: { limit: 1, stay: [28, 34], group: [1, 1], home: ['wire', 'top'], move: [999, 999], tempo: [.3, 1], act: { sing: 4, tailwag: 5, look: 2, sally: 2.4 }, special: 'mob' },
    magpie: { limit: 3, stay: [60, 120], group: [1, 3], gap: [1, 3], home: ['lawn', 'plaza', 'top', 'wire'], ground: ['lawn', 'plaza'], gait: 'walk', speed: .42, move: [16, 34], tempo: [.3, 1.5], act: { walk: 6, peck: 4, look: 2, sing: 2.5, tailwag: 3 }, space: .8 },
    bluemagpie: { limit: 6, stay: [60, 120], group: [4, 6], gap: [.8, 1.3], home: ['branch', 'branch', 'top', 'wire'], file: [14, 26], near: 2.4, tempo: [.4, 1.6], act: { sing: 4, look: 3, tailwag: 3, peck: 1 }, flightCall: .4 },
    treepie: { limit: 2, stay: [10, 30], group: [1, 2], gap: 0, home: ['top', 'branch'], move: [9, 16], tempo: [.4, 1.4], act: { sing: 5, look: 3, tailwag: 3 } },
    swift: { limit: 16, stay: [10, 30], group: [9, 13], gap: 0, home: ['air'], special: 'aerial', air: { c: [.4, 4.9, -16], r: [6, .8, 5], w: 1.25, beat: 62, dip: 0 }, act: { sing: 1 } },
    nightheron: { limit: 1, stay: [60, 180], group: [1, 1], home: ['lawn'], ground: ['lawn'], gait: 'walk', tempo: [.6, 2], act: { freeze: 5, walk: 4, neck: 2, worm: 2.5, sing: .3 } },
    nightjar: { limit: 2, stay: [60, 120], group: [1, 2], gap: [3, 8], home: ['roof', 'roof', 'plaza'], ground: ['plaza'], restless: [16, 30], airShare: .3, air: { c: [.2, 2.9, -10], r: [4.4, .5, 2.6], w: .75, beat: 26, dip: 0 }, gape: true, near: 9, tempo: [.4, 1.8], act: { sing: 6, still: 4, look: 1 }, callFirst: true },
  },
};
