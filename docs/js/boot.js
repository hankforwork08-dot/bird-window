// 載入失敗時的提示。獨立成檔案，頁面就不需要開放行內程式碼
var lang; try { lang = localStorage.getItem('birdwindow.lang.v1'); } catch (e) { }
var en = lang ? lang === 'en' : !/^zh/i.test(navigator.language); // 還沒選語言時，看瀏覽器的語言
if (en && lang) { document.getElementById('lt').textContent = 'Opening the window…'; document.getElementById('lh').textContent = 'Bird Window'; }
addEventListener('error', function (e) {
  var t = document.getElementById('lt'), src = e.target && e.target.tagName;
  if (t && src !== 'IMG' && !window.birdWindowReady) t.textContent = en ? 'The scene did not load. Check your connection and refresh the page.' : '場景沒有載入成功，請確認網路連線後重新整理。';
}, true);
