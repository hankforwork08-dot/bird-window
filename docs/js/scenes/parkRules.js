/**
 * 公園的出沒規則（純資料）
 * ------------------------------------------------------------------
 * weights  各時段相對權重，系統自動換算比例
 * birds[id]
 *   limit 同時上限   stay 停留秒數   group 一次來幾隻   gap 跟隨者間隔秒（0 = 同時）
 *   home  停棲偏好（可重複以加權）   act 閒暇動作權重   tempo 動作間隔秒
 *   huddle 停在同一根枝條時會擠在一起（見 core/huddle.js）
 *   gait  地面移動方式   move 換位置間隔秒   special 特殊行為（見 core/behaviors.js）
 */
export const PARK_RULES = {
  tick: 10, maxSpecies: 5, scatterPause: 4, hawkPause: [20, 30],
  weights: {
    清晨: { sparrow: 15, bulbul: 10, redcollareddove: 10, spotteddove: 10, treepie: 15, barbet: 5, woodpecker: 5, munia: 10, drongo: 4, thrush: 2 },
    白天: { sparrow: 12, whiteeye: 7, bulbul: 22, myna: 17, nightheron: 12, munia: 5, drongo: 10, goshawk: 5, thrush: 1, mallard: 10 },
    黃昏: { sparrow: 10, bulbul: 10, blackbulbul: 10, myna: 5, redcollareddove: 10, spotteddove: 5, treepie: 10, barbet: 5, nightheron: 10, munia: 10, drongo: 5, brownshrike: 2, longtailedshrike: 5, mallard: 10 },
    夜晚: { sparrow: 30, whiteeye: 30, bulbul: 30, scopsowl: 10, nightheron: 10 },
  },
  sleepers: ['sparrow', 'whiteeye', 'bulbul'],
  birds: {
    sparrow: { limit: 17, stay: [30, 90], group: [2, 5], gap: [.6, 3], home: ['front', 'front', 'front', 'ground'], gait: 'hop', move: [9, 22], tempo: [.25, 1.5], act: { look: 5, sidestep: 2, hop: 5, peck: 5, preen: 2, sing: 2, dustbath: 1 }, special: 'crowd', branchMax: 10, groundMax: 7 },
    whiteeye: { limit: 8, stay: [10, 15], group: [5, 6], gap: 0, home: ['fruit', 'fruit', 'branch'], move: [1.2, 3], tempo: [.05, .4], act: { look: 5, peck: 3, hang: 2, sing: 1, sidestep: 3 }, near: 1.6 },
    bulbul: { limit: 5, stay: [90, 125], group: [2, 4], gap: [2.5, 6], home: ['top', 'top', 'fruit'], move: [30, 60], tempo: [.5, 2], act: { look: 4, sing: 4, peck: 2, flutter: 1.6, sidestep: 1 }, special: 'social', near: 2.5, callFirst: true },
    blackbulbul: { limit: 8, stay: [50, 70], group: [6, 7], gap: 0, home: ['top', 'fruit', 'fruit'], move: [7, 15], tempo: [.4, 1.5], act: { look: 4, peck: 3, sing: 2, sidestep: 2 } },
    myna: { limit: 5, stay: [30, 60], group: [3, 5], gap: [.3, 1.2], home: ['ground', 'path'], gait: 'walk', move: [999, 999], tempo: [.3, 1.6], act: { look: 2, walk: 6, hop: 1.5, peck: 3, sing: 3 }, special: 'bully', space: .75 },
    redcollareddove: { limit: 2, stay: [30, 60], group: [1, 1], home: ['ground'], gait: 'walk', move: [16, 34], alt: 'sill', tempo: [.4, 1.8], act: { look: 2, walk: 6, peck: 5, coo: 3 } },
    spotteddove: { limit: 2, stay: [30, 60], group: [1, 1], home: ['ground'], gait: 'walk', move: [16, 34], alt: 'sill', tempo: [.4, 1.8], act: { look: 2, walk: 6, peck: 5, coo: 2, bow: 2 } },
    treepie: { limit: 2, stay: [10, 30], group: [1, 2], gap: 0, home: ['top', 'camtop', 'branch'], move: [9, 16], tempo: [.4, 1.4], act: { sing: 5, look: 3, tailwag: 3 } },
    barbet: { limit: 1, stay: [28, 34], group: [1, 1], home: ['fruit', 'fruit', 'branch'], move: [14, 22], tempo: [.6, 2], act: { sing: 6, look: 3, peck: 3 } },
    nightheron: { limit: 1, stay: [60, 180], group: [1, 1], home: ['ground', 'ground', 'path'], gait: 'walk', move: [999, 999], tempo: [.6, 2], act: { freeze: 5, walk: 4, neck: 2, worm: 2.5, sing: .3 }, acts: { 夜晚: { freeze: 3, sing: 3, walk: 2, neck: 2, worm: 1 } } },
    woodpecker: { limit: 1, stay: [20, 40], group: [1, 1], home: ['trunk'], tempo: [.2, .8], act: { climb: 5, drum: 5, look: 1, sing: 1.5 }, special: 'hole' },
    munia: { limit: 10, stay: [30, 60], group: [6, 9], gap: 0, home: ['low'], move: [10, 20], tempo: [.3, 1.4], act: { look: 5, sidestep: 3, peck: 4, preen: 1, sing: 2 }, huddle: { start: [.8, 3], gap: [.25, 1], act: { look: 5, snuggle: 5, preen: 2, sing: 1.5, hunch: .5 } } },
    drongo: { limit: 1, stay: [28, 34], group: [1, 1], home: ['snag', 'top'], move: [999, 999], tempo: [.3, 1], act: { sing: 4, tailwag: 5, look: 2, sally: 1.6 }, special: 'mob' },
    brownshrike: { limit: 1, stay: [50, 65], group: [1, 1], home: ['snag', 'top'], move: [999, 999], tempo: [.5, 2], act: { look: 6, tailwag: 4, sally: 1, sing: .4 } },
    longtailedshrike: { limit: 1, stay: [50, 65], group: [1, 1], home: ['snag', 'top'], move: [999, 999], tempo: [.5, 2], act: { look: 6, tailwag: 4, sally: 1, sing: .4 } },
    thrush: { limit: 8, stay: [30, 60], group: [5, 7], gap: 0, home: ['low', 'low', 'ground'], gait: 'hop', move: [5, 11], tempo: [.15, .9], act: { look: 4, hop: 6, sidestep: 3, peck: 3 } },
    scopsowl: { limit: 2, stay: [60, 180], group: [1, 1], home: ['branch', 'branch', 'fruit'], move: [999, 999], tempo: [1, 4], act: { hoot: 5, headturn: 4, freeze: 2, mouse: 1 } },
    mallard: { limit: 3, stay: [60, 180], group: [2, 3], gap: 0, home: ['water'], enter: 'swim', exit: 'swim', tempo: [.5, 3], act: { swim: 7, upend: 2, preen: 1, sing: 1 } },
    goshawk: { limit: 1, special: 'predator' },
  },
};
