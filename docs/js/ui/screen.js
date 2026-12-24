/**
 * iPhone 從主畫面開啟、直著拿時，系統回報的網頁高度會少一條狀態列，畫面最底下就露出一條空白。
 * 量出少了多少，寫進 --short，由 CSS 把畫面往下補滿。其他裝置量出來是 0，不受影響。
 */
export function fillScreen() {
  if (navigator.standalone !== true) return; // 只有 iOS 從主畫面開啟時才是 true
  const root = document.documentElement, fit = () => {
    const w = root.clientWidth, h = root.clientHeight, a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height), [sw, sh] = h > w ? [a, b] : [b, a], d = sh - h;
    root.style.setProperty('--short', (w === sw && d > 0 && d <= 80 ? d : 0) + 'px'); // iPad 分割畫面時寬度對不上，不補
  };
  fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 300));
}
