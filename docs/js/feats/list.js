import { t } from '../i18n.js';
/**
 * 成就清單（純資料）。畫面、紀錄、檢查都讀這一份。
 *   parts  每一項要拍到的 { bird 鳥的 id, deed 動作（見 deeds.js）, does 畫面上的說法 }
 *     in    只有某些場景才做這個動作時，寫場景 id；不寫就是這種鳥出現的每個場景
 *     when  只有某些時段才做這個動作時才寫；不寫就照出沒規則
 *   any    改成「birds 裡任意 any 種」都算；此時用 deed、does、in 描述動作
 * 整體不超過 15 個，讓人慢慢看就好。
 */
export const FEATS = [
  { id: 'worms', name: t('捕蟲大師', 'Worm wranglers'), text: t('蚯蚓才剛露頭，就被牠們拉出來了。', 'The worm has barely shown itself before they pull it out.'), parts: [{ bird: 'nightheron', deed: 'worm', does: t('吃蚯蚓', 'eating a worm') }, { bird: 'pitta', deed: 'worm', does: t('吃蚯蚓', 'eating a worm') }] },
  { id: 'anglers', name: t('天才小釣手', 'Born to fish'), text: t('一個俯衝，一個苦等，都是抓魚的好手。', 'One dives, the other waits and waits. Both are expert fishers.'), parts: [{ bird: 'kingfisher', deed: 'plunge', does: t('捕魚', 'catching a fish') }, { bird: 'greyheron', deed: 'stab', does: t('捕魚', 'catching a fish') }] },
  { id: 'upend', name: t('屁股朝天', 'Bottoms up'), text: t('頭在水裡忙，尾巴在水面上晃。', 'Head busy under the water, tail waving above it.'), parts: [{ bird: 'mallard', deed: 'upend', does: t('倒栽進水裡', 'tipping up in the water') }, { bird: 'spotbill', deed: 'upend', does: t('倒栽進水裡', 'tipping up in the water') }] },
  { id: 'dust', name: t('沙子洗香香', 'Squeaky clean sand'), text: t('趴在乾土上打滾，也是一種洗澡。', 'Rolling in dry soil is a kind of bath too.'), parts: [{ bird: 'sparrow', deed: 'dustbath', does: t('洗沙浴', 'taking a dust bath') }, { bird: 'spotteddove', deed: 'dustbath', does: t('洗沙浴', 'taking a dust bath'), in: ['city'] }] },
  { id: 'bath', name: t('山中澡堂', 'Mountain bathhouse'), text: t('樹樁裡積了一池清水，小鳥會輪流來洗澡。', 'Clear water has filled an old stump, and small birds take turns bathing.'), any: 2, deed: 'bathe', does: t('在樹樁水池洗澡', 'bathing in the stump pool'), in: ['highmtn'], birds: ['blackthroatedtit', 'greenbackedtit', 'yellowtit', 'coaltit', 'yuhina', 'sibia', 'barwing', 'laughingthrush', 'flamecrest', 'rosefinch', 'wren', 'niltava'] },
  { id: 'hang', name: t('倒掛金鉤', 'Hanging around'), text: t('搆不到的好料，倒過來就吃到了。', 'Snack out of reach? Just hang upside down.'), parts: [{ bird: 'whiteeye', deed: 'hang', does: t('倒掛在枝頭', 'hanging upside down') }, { bird: 'greenbackedtit', deed: 'hang', does: t('倒掛在枝頭', 'hanging upside down') }] },
  { id: 'trunk', name: t('樹幹特技員', 'Trunk acrobats'), text: t('一個敲敲打打，一個頭朝下走路。', 'One hammers away, the other walks headfirst down the tree.'), parts: [{ bird: 'woodpecker', deed: 'drum', does: t('敲樹幹', 'drumming on a trunk') }, { bird: 'nuthatch', deed: 'headdown', does: t('頭朝下爬樹', 'climbing down headfirst') }] },
  { id: 'owls', name: t('脖子轉轉', 'Heads will turn'), text: t('身體不動，頭自己轉到旁邊去。', 'The body stays still while the head turns right round.'), parts: [{ bird: 'scopsowl', deed: 'headturn', does: t('轉頭', 'turning its head') }, { bird: 'mountainscops', deed: 'headturn', does: t('轉頭', 'turning its head') }] },
  { id: 'sweep', name: t('撈湯高手', 'Soup scoopers'), text: t('嘴放進水裡左右掃，像在撈湯裡的料。', 'They sweep their bills through the water as if fishing the good bits out of a soup.'), parts: [{ bird: 'avocet', deed: 'sweep', does: t('掃水找吃的', 'sweeping the water for food') }, { bird: 'spoonbill', deed: 'sweep', does: t('掃水找吃的', 'sweeping the water for food') }] },
  { id: 'treasure', name: t('海灘尋寶', 'Beach treasure hunt'), text: t('石頭底下、泥洞裡面，都藏著點心。', 'There are snacks hidden under stones and down muddy holes.'), parts: [{ bird: 'turnstone', deed: 'flip', does: t('翻石頭', 'flipping stones') }, { bird: 'whimbrel', deed: 'probe', does: t('掏螃蟹', 'digging out a crab') }] },
  { id: 'fan', name: t('開扇表演', 'Fan dance'), text: t('尾巴一開一合，像小小的扇子。', 'Their tails open and close like little fans.'), parts: [{ bird: 'whitetailedrobin', deed: 'fan', does: t('展開尾巴', 'fanning its tail') }, { bird: 'plumbeous', deed: 'fan', does: t('展開尾巴', 'fanning its tail') }] },
  { id: 'nap', name: t('偷懶一下', 'A lazy moment'), text: t('縮起脖子，什麼都不想。你也休息一下。', 'Tuck in your neck and think of nothing. You take a break too.'), parts: [{ bird: 'spoonbill', deed: 'nap', does: t('縮著脖子打盹', 'dozing with its neck tucked in'), when: ['白天'] }, { bird: 'blackcrowned', deed: 'nap', does: t('縮著脖子打盹', 'dozing with its neck tucked in') }] },
  { id: 'hover', name: t('空中煞車', 'Mid-air brakes'), text: t('最大的和最小的，都會停在半空中。', 'One is huge and one is tiny, and both can stop in mid-air.'), parts: [{ bird: 'osprey', deed: 'hover', does: t('在空中定點拍翅', 'hovering in mid-air') }, { bird: 'flamecrest', deed: 'hover', does: t('在空中定點拍翅', 'hovering in mid-air') }] },
  { id: 'manners', name: t('紳士的禮數', 'Perfect gentlemen'), text: t('先鞠躬，再轉圈，追求對象要有禮貌。', 'First a bow, then a twirl. Good manners matter in courtship.'), parts: [{ bird: 'spotteddove', deed: 'bow', does: t('鞠躬', 'bowing') }, { bird: 'pigeon', deed: 'court', does: t('鼓著喉嚨轉圈', 'puffing its throat and circling') }] },
  { id: 'dive', name: t('咦，鳥呢？', 'Wait, where did it go?'), text: t('剛剛還在，一眨眼就潛下去了。', 'It was right there. Blink, and it has dived.'), parts: [{ bird: 'grebe', deed: 'dive', does: t('潛水', 'diving') }, { bird: 'dipper', deed: 'dive', does: t('潛水', 'diving') }] },
];
/** 某個成就要看的（鳥, 動作）清單，兩種寫法攤平成同一種 */
export const targets = f => f.parts || f.birds.map(bird => ({ bird, deed: f.deed, does: f.does, in: f.in }));
export const need = f => f.any || f.parts.length;
