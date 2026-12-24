/** 素材來源與授權。叫聲清單直接讀 audio/manifest.js，換錄音時這裡會跟著變 */
import { el, link, bar } from '../ui/dom.js';
import { LICENSES } from '../config.js';
import { CALLS } from '../audio/manifest.js';
import { birdById } from '../birds/registry.js';
import { AMBIENCE_CREDITS } from '../core/ambience.js';
const lic = n => link(LICENSES[n], '', n);
export function creditsPage(page) {
  document.title = '素材來源與授權｜賞鳥窗戶'; const beds = el('ul'), calls = el('ul');
  for (const c of AMBIENCE_CREDITS) beds.append(el('li', '', `${c.name}：`, c.url ? link(c.url, '', c.by) : c.by, c.lic ? '，' : '', c.lic ? lic(c.lic) : ''));
  for (const id in CALLS) for (const c of CALLS[id]) calls.append(el('li', '', `${birdById[id].zh}：${c.by}，`, link(c.url, '', c.src), '，', lic(c.lic)));
  page.append(bar('素材來源與授權'), el('div', 'wrap credits', el('h2', '', '畫面'), el('p', '', '場景、窗戶、鳥的 3D 模型、比例尺參照物與圖示，都是這個專案用程式做出來的，沒有使用外部圖片或模型。'),
    el('p', '', '程式碼與這些自製素材保留所有權利，未經同意不得修改、散布或用於其他專案。下面列出的程式庫、字型與錄音，各自依原本的授權。'),
    el('h2', '', '程式庫與字型'), el('ul', '', el('li', '', 'Three.js 0.170.0：', link('https://github.com/mrdoob/three.js', '', 'three.js authors'), '，MIT 授權'), el('li', '', '霞鶩文楷 TC：', link('https://github.com/lxgw/LxgwWenkaiTC', '', 'The LXGW WenKai Project Authors'), '，SIL Open Font License 1.1（只保留本站用到的字）')),
    el('h2', '', '環境音'), beds, el('h2', '', '鳥叫聲'), el('p', '', '全部是野外或錄音資料庫的實錄，經過剪輯、降噪與音量調整。標 BY 的須註明錄音者；標 SA 的，剪輯後的聲音檔也以相同授權釋出。'), calls));
}
