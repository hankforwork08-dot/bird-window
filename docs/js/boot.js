// 載入失敗時的提示。獨立成檔案，頁面就不需要開放行內程式碼
addEventListener('error', function (e) {
  var t = document.getElementById('lt'), src = e.target && e.target.tagName;
  if (t && src !== 'IMG' && !window.birdWindowReady) t.textContent = '場景沒有載入成功，請確認網路連線後重新整理。';
}, true);
