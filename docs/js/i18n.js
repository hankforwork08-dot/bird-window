/**
 * 語言：中文（zh）與英文（en）。
 *   第一次來先在開場畫面選，之後記在瀏覽器裡；右上角的按鈕可以隨時換，換的時候重新載入頁面。
 *   其他檔案都用 t('中文', 'English') 寫畫面上的字，兩種語言放在一起，改字時不會漏掉一邊。
 *   index.html 裡固定的字寫在 data-en、data-en-label；鳥的英文資料在 en/birds.js。
 * 選好之前這個模組不會往下走，所以其他模組載入時語言一定已經確定。用 node 執行工具時一律是中文。
 */
const KEY = 'birdwindow.lang.v1', LANGS = ['zh', 'en'], browser = typeof document !== 'undefined';
const saved = () => { try { const v = localStorage.getItem(KEY); return LANGS.includes(v) ? v : null; } catch { return null; } };
const save = v => { try { localStorage.setItem(KEY, v); } catch { } };
const $ = id => document.getElementById(id);

/** 開場畫面的兩個按鈕，等人選 */
const ask = () => new Promise(done => { $('langs').hidden = false; $('lt').hidden = true; $('langs').querySelectorAll('button').forEach(b => b.onclick = () => { save(b.lang.slice(0, 2)); $('langs').hidden = true; $('lt').hidden = false; done(b.lang.slice(0, 2)); }); });

export const LANG = browser ? saved() || await ask() : 'zh';
export const EN = LANG === 'en';
export const t = (zh, en) => EN ? en : zh;
/** 並列的項目：甲、乙、丙／A, B, C */
export const list = a => a.join(t('、', ', '));
/** 句子裡的引號 */
export const quote = s => t(`「${s}」`, `“${s}”`);
export const TITLE = t('賞鳥窗戶', 'Bird Window');
/** 換成另一種語言 */
export const switchLang = () => { save(EN ? 'zh' : 'en'); location.reload(); };

if (browser) {
  const root = document.documentElement; root.lang = t('zh-Hant', 'en'); document.title = $('lh').textContent = TITLE;
  if (EN) {
    document.querySelectorAll('[data-en]').forEach(e => e.textContent = e.dataset.en);
    document.querySelectorAll('[data-en-label]').forEach(e => { for (const k of ['aria-label', 'title', 'alt']) if (e.hasAttribute(k)) e.setAttribute(k, e.dataset.enLabel); });
    $('lang').textContent = '中文'; $('lang').lang = 'zh-Hant'; $('lang').setAttribute('aria-label', '切換成中文');
    document.querySelector('meta[name=apple-mobile-web-app-title]')?.setAttribute('content', TITLE); document.querySelector('link[rel=manifest]')?.setAttribute('href', './manifest.en.json');
  }
}
