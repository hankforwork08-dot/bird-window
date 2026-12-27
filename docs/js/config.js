/**
 * 網站設定：日後要改的連結都在這裡，不必動其他檔案。
 */
import { t } from './i18n.js';
/** 授權條款的官方說明頁 */
const deed = t('deed.zh-hant', 'deed.en');
export const LICENSES = {
  'CC0 1.0': `https://creativecommons.org/publicdomain/zero/1.0/${deed}`,
  'CC BY 4.0': `https://creativecommons.org/licenses/by/4.0/${deed}`,
  'CC BY-SA 4.0': `https://creativecommons.org/licenses/by-sa/4.0/${deed}`,
  'CC BY-SA 3.0': `https://creativecommons.org/licenses/by-sa/3.0/${deed}`,
  'CC BY-SA 3.0 DE': 'https://creativecommons.org/licenses/by-sa/3.0/de/deed.de',
};
