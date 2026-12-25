/**
 * 成就清單（純資料）。畫面、紀錄、檢查都讀這一份。
 *   parts  每一項要拍到的 { bird 鳥的 id, deed 動作（見 deeds.js）, does 畫面上的說法 }
 *     in    只有某些場景才做這個動作時，寫場景 id；不寫就是這種鳥出現的每個場景
 *     when  只有某些時段才做這個動作時才寫；不寫就照出沒規則
 *   any    改成「birds 裡任意 any 種」都算；此時用 deed、does、in 描述動作
 * 整體不超過 15 個，讓人慢慢看就好。
 */
export const FEATS = [
  { id: 'worms', name: '捕蟲大師', text: '蚯蚓才剛露頭，就被牠們拉出來了。', parts: [{ bird: 'nightheron', deed: 'worm', does: '吃蚯蚓' }, { bird: 'pitta', deed: 'worm', does: '吃蚯蚓' }] },
  { id: 'anglers', name: '天才小釣手', text: '一個俯衝，一個苦等，都是抓魚的好手。', parts: [{ bird: 'kingfisher', deed: 'plunge', does: '捕魚' }, { bird: 'greyheron', deed: 'stab', does: '捕魚' }] },
  { id: 'upend', name: '屁股朝天', text: '頭在水裡忙，尾巴在水面上晃。', parts: [{ bird: 'mallard', deed: 'upend', does: '倒栽進水裡' }, { bird: 'spotbill', deed: 'upend', does: '倒栽進水裡' }] },
  { id: 'dust', name: '沙子洗香香', text: '趴在乾土上打滾，也是一種洗澡。', parts: [{ bird: 'sparrow', deed: 'dustbath', does: '洗沙浴' }, { bird: 'spotteddove', deed: 'dustbath', does: '洗沙浴', in: ['city'] }] },
  { id: 'bath', name: '山中澡堂', text: '樹樁裡積了一池清水，小鳥會輪流來洗澡。', any: 2, deed: 'bathe', does: '在樹樁水池洗澡', in: ['highmtn'], birds: ['blackthroatedtit', 'greenbackedtit', 'yellowtit', 'coaltit', 'yuhina', 'sibia', 'barwing', 'laughingthrush', 'flamecrest', 'rosefinch', 'wren', 'niltava'] },
  { id: 'hang', name: '倒掛金鉤', text: '搆不到的好料，倒過來就吃到了。', parts: [{ bird: 'whiteeye', deed: 'hang', does: '倒掛在枝頭' }, { bird: 'greenbackedtit', deed: 'hang', does: '倒掛在枝頭' }] },
  { id: 'trunk', name: '樹幹特技員', text: '一個敲敲打打，一個頭朝下走路。', parts: [{ bird: 'woodpecker', deed: 'drum', does: '敲樹幹' }, { bird: 'nuthatch', deed: 'headdown', does: '頭朝下爬樹' }] },
  { id: 'owls', name: '脖子轉轉', text: '身體不動，頭自己轉到旁邊去。', parts: [{ bird: 'scopsowl', deed: 'headturn', does: '轉頭' }, { bird: 'mountainscops', deed: 'headturn', does: '轉頭' }] },
  { id: 'sweep', name: '撈湯高手', text: '嘴放進水裡左右掃，像在撈湯裡的料。', parts: [{ bird: 'avocet', deed: 'sweep', does: '掃水找吃的' }, { bird: 'spoonbill', deed: 'sweep', does: '掃水找吃的' }] },
  { id: 'treasure', name: '海灘尋寶', text: '石頭底下、泥洞裡面，都藏著點心。', parts: [{ bird: 'turnstone', deed: 'flip', does: '翻石頭' }, { bird: 'whimbrel', deed: 'probe', does: '掏螃蟹' }] },
  { id: 'fan', name: '開扇表演', text: '尾巴一開一合，像小小的扇子。', parts: [{ bird: 'whitetailedrobin', deed: 'fan', does: '展開尾巴' }, { bird: 'plumbeous', deed: 'fan', does: '展開尾巴' }] },
  { id: 'nap', name: '偷懶一下', text: '縮起脖子，什麼都不想。你也休息一下。', parts: [{ bird: 'spoonbill', deed: 'nap', does: '縮著脖子打盹', when: ['白天'] }, { bird: 'blackcrowned', deed: 'nap', does: '縮著脖子打盹' }] },
  { id: 'hover', name: '空中煞車', text: '最大的和最小的，都會停在半空中。', parts: [{ bird: 'osprey', deed: 'hover', does: '在空中定點拍翅' }, { bird: 'flamecrest', deed: 'hover', does: '在空中定點拍翅' }] },
  { id: 'manners', name: '紳士的禮數', text: '先鞠躬，再轉圈，追求對象要有禮貌。', parts: [{ bird: 'spotteddove', deed: 'bow', does: '鞠躬' }, { bird: 'pigeon', deed: 'court', does: '鼓著喉嚨轉圈' }] },
  { id: 'dive', name: '咦，鳥呢？', text: '剛剛還在，一眨眼就潛下去了。', parts: [{ bird: 'grebe', deed: 'dive', does: '潛水' }, { bird: 'dipper', deed: 'dive', does: '潛水' }] },
];
/** 某個成就要看的（鳥, 動作）清單，兩種寫法攤平成同一種 */
export const targets = f => f.parts || f.birds.map(bird => ({ bird, deed: f.deed, does: f.does, in: f.in }));
export const need = f => f.any || f.parts.length;
