# 賞鳥窗戶

坐在窗邊，看台灣的鳥飛來飛去。八個場景、100 種鳥、一本會動的圖鑑。中文、英文兩種介面。純靜態網站，沒有後端、沒有追蹤、不蒐集任何資料。

## 執行

網站本體在 `docs/`，不需要編譯。瀏覽器不允許直接雙擊開啟模組，請開一個本機伺服器：

```
cd docs && python3 -m http.server 8000
```

再打開 http://localhost:8000 。

## 放上 GitHub Pages

儲存庫的 Settings → Pages，Source 選「Deploy from a branch」，分支 `main`，資料夾 `/docs`。

## 目錄

| 位置 | 內容 |
| --- | --- |
| `docs/js/config.js` | 各種授權條款的官方說明連結 |
| `docs/js/birds/registry.js` | 鳥種資料（名稱、體長、習性、比例尺） |
| `docs/js/birds/intros.js` | 圖鑑介紹文字 |
| `docs/js/i18n.js`、`docs/js/en/birds.js` | 語言切換、鳥類資料的英文版 |
| `docs/js/birds/looks.js`、`looks2.js` | 每種鳥的 3D 外觀參數（雛鳥在 `chicks.js`） |
| `docs/js/audio/manifest.js` | 叫聲檔名、錄音者、出處、授權 |
| `docs/js/scenes/` | 場景（`場景.js`）與出沒規則（`場景Rules.js`） |
| `docs/js/core/` | 引擎、相機、天空、窗戶、樹影、鳥的動作 |
| `docs/js/feats/` | 成就清單（`list.js`）、動作判斷與紀錄 |
| `docs/js/guide/`、`docs/js/pages/` | 圖鑑、成就頁、授權頁 |
| `tools/` | 開發工具，不會被網站載入 |

## 新增鳥種

用同一個 id 依序加：`registry.js`、`looks.js`、`intros.js`、`en/birds.js`（英文版）、`audio/manifest.js`（音檔放 `docs/audio/`），最後在場景的 `Rules.js` 加出沒規則。圖鑑會自動出現新鳥。

## 新增場景

在 `docs/js/scenes/` 寫好 `create` 與 `rules` 兩個檔，再到 `scenes/index.js` 加一列。場景蓋得比較窄時，在回傳的物件加 `view: { side, up, down }`（角度），視角就不會轉到沒蓋的地方。窗外有樹的場景加 `shade: { kind, cover }`（闊葉 `broad`／針葉 `needle`，多寡 0–1），窗沿就會有樹影。

## 改文字時，兩種語言一起改

畫面上的字寫成 `t('中文', 'English')`，`index.html` 裡的寫在標籤的 `data-en`。英文版的安裝名稱在 `manifest.en.json`。

## 每次修改後，發佈前

```
npm install        # 第一次才需要
npm run assets     # 有新增鳥種時：產生圖鑑小圖
npm run release    # 一定要跑：更新離線快取版本、SRI 雜湊與 CREDITS.md
npm run check      # 檢查資料有沒有漏
npm test           # 模擬電腦、手機、離線（需要 Chrome）
npm run single     # 需要時：打包成單一 HTML
```

新增文字後若有字變成別的字體，用 `tools/fonts.py` 重新產生字型。沒有跑 `release` 就發佈，已經開過網站的人會繼續看到舊版。

## 授權

程式碼與自製素材**保留所有權利**，未經同意不得複製、修改、散布或用於其他專案，詳見 [LICENSE](LICENSE)。

鳥叫聲、環境音錄音、字型與 Three.js 不在此限，各自依原本的授權，逐項列在 [CREDITS.md](CREDITS.md)。部分叫聲是 CC BY-SA，剪輯後的音檔以相同授權提供。
