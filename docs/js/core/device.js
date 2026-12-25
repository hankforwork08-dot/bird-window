/** 分辨裝置。iPad 的 Safari 會自稱是 Mac，所以再看有沒有觸控 */
export const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, ANDROID = /Android/.test(navigator.userAgent);
