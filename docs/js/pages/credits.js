/** 素材來源與授權。叫聲清單直接讀 audio/manifest.js，換錄音時這裡會跟著變 */
import { el, link, bar } from '../ui/dom.js';
import { LICENSES } from '../config.js';
import { CALLS } from '../audio/manifest.js';
import { birdById } from '../birds/registry.js';
import { t, TITLE } from '../i18n.js';
import { AMBIENCE_CREDITS } from '../core/ambience.js';
const HEAD = t('素材來源與授權', 'Credits and licences'), SEP = t('，', ', '), COLON = t('：', ': ');
const lic = n => link(LICENSES[n], '', n);
export function creditsPage(page) {
  document.title = `${HEAD}｜${TITLE}`; const beds = el('ul'), calls = el('ul');
  for (const c of AMBIENCE_CREDITS) beds.append(el('li', '', c.name + COLON, c.url ? link(c.url, '', c.by) : c.by, c.lic ? SEP : '', c.lic ? lic(c.lic) : ''));
  for (const id in CALLS) for (const c of CALLS[id]) calls.append(el('li', '', birdById[id].name + COLON + c.by + SEP, link(c.url, '', c.src), SEP, lic(c.lic)));
  page.append(bar(HEAD), el('div', 'wrap credits', el('h2', '', t('畫面', 'Visuals')), el('p', '', t('場景、窗戶、鳥的 3D 模型、比例尺參照物與圖示，都是這個專案用程式做出來的，沒有使用外部圖片或模型。', 'The scenes, the window, the 3D birds, the size comparison objects and the icons were all made in code for this project. No outside images or models are used.')),
    el('p', '', t('程式碼與這些素材保留所有權利，未經同意不得修改、散布或用於其他專案。下面列出的程式庫、字型與錄音，各自依原本的授權。', 'All rights reserved for the code and these materials. They may not be modified, distributed or used in other projects without permission. The library, fonts and recordings listed below keep their own licences.')),
    el('h2', '', t('程式庫與字型', 'Library and fonts')), el('ul', '', el('li', '', 'Three.js 0.170.0' + COLON, link('https://github.com/mrdoob/three.js', '', 'three.js authors'), t('，MIT 授權', ', MIT License')), el('li', '', t('霞鶩文楷 TC：', 'LXGW WenKai TC: '), link('https://github.com/lxgw/LxgwWenkaiTC', '', 'The LXGW WenKai Project Authors'), t('，SIL Open Font License 1.1（只保留本站用到的字）', ', SIL Open Font License 1.1 (only the characters used on this site)'))),
    el('h2', '', t('環境音', 'Ambient sound')), beds, el('h2', '', t('鳥叫聲', 'Bird calls')), el('p', '', t('全部是野外或錄音資料庫的實錄，經過剪輯、降噪與音量調整。標 BY 的須註明錄音者；標 SA 的，剪輯後的聲音檔也以相同授權釋出。', 'All are real recordings from the field or from sound archives, edited, denoised and adjusted in volume. Those marked BY must credit the recordist. For those marked SA, the edited files are released under the same licence.')), calls));
}
