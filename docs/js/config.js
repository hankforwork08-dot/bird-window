/**
 * 網站設定：日後要改的連結都在這裡，不必動其他檔案。
 */
export const SITE = {
  /** Buy Me a Coffee 帳號名稱（網址 buymeacoffee.com/ 後面那一段）。留空時按鈕會顯示「尚未開放」 */
  buyMeACoffee: '',
};

/** 「支持公益」的官方捐款頁。2026-12-24 逐一打開確認過；網址若失效，請以各機構官網公告為準 */
export const CHARITIES = [
  { name: '中華民國野鳥學會', about: '全國性的野鳥保育團體，由各地鳥會組成', url: 'https://www.bird.org.tw/civicrm/contribute/transact?reset=1&id=1' },
  { name: '台北市野鳥學會', about: '推廣賞鳥教育、野鳥救傷，並經營關渡自然公園', url: 'https://www.wbst.org.tw/donate' },
  { name: '高雄市野鳥學會', about: '南台灣的濕地管理、草鴞保育與環境教育', url: 'https://kwbs.neticrm.tw/civicrm/contribute/transact?reset=1&id=10' },
  { name: '台灣猛禽研究會', about: '猛禽的研究、保育、教育推廣與傷鳥救援', url: 'https://raptor.org.tw/civicrm/contribute/transact?reset=1&id=4' },
];

/** 授權條款的官方說明頁 */
export const LICENSES = {
  'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/deed.zh-hant',
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/deed.zh-hant',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/deed.zh-hant',
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/deed.zh-hant',
  'CC BY-SA 3.0 DE': 'https://creativecommons.org/licenses/by-sa/3.0/de/deed.de',
};
