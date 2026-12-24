/**
 * 發佈前執行：npm run release
 *   1. 算出 Three.js 檔案的 SRI 雜湊，寫進 index.html（importmap 與 modulepreload）
 *   2. 產生 CSP（內容安全政策），行內 importmap 以雜湊放行
 *   3. 產生 sw.js 的快取清單與版本號
 *   4. 產生 CREDITS.md 的錄音清單
 */
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), DOCS = path.join(ROOT, 'docs'), CHECK = process.argv.includes('--check');
const VER = '0.170.0', BASE = `https://cdn.jsdelivr.net/npm/three@${VER}/`, FILES = ['build/three.module.min.js', 'examples/jsm/controls/OrbitControls.js'];
const hash = (d, a, e) => createHash(a).update(d).digest(e), read = f => fs.readFileSync(path.join(DOCS, f)), stale = [];
const write = (f, s) => { const old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; if (old === s) return; stale.push(path.relative(ROOT, f)); if (!CHECK) fs.writeFileSync(f, s); };
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules/three/package.json'), 'utf8')); if (pkg.version !== VER) throw new Error(`node_modules 裡的 three 是 ${pkg.version}，應為 ${VER}`);
const sri = Object.fromEntries(FILES.map(f => [BASE + f, 'sha384-' + hash(fs.readFileSync(path.join(ROOT, 'node_modules/three', f)), 'sha384', 'base64')]));

const map = JSON.stringify({ imports: { three: BASE + FILES[0], 'three/addons/': BASE + 'examples/jsm/' }, integrity: sri });
const csp = `default-src 'none'; script-src 'self' ${BASE} 'sha256-${hash(map, 'sha256', 'base64')}'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'`;
const block = `<!-- RELEASE-BEGIN 由 npm run release 產生 -->\n<meta http-equiv="Content-Security-Policy" content="${csp}">\n<script type="importmap">${map}</script>\n${Object.entries(sri).map(([u, i]) => `<link rel="modulepreload" href="${u}" integrity="${i}" crossorigin="anonymous">`).join('\n')}\n<!-- RELEASE-END -->`;
let html = fs.readFileSync(path.join(DOCS, 'index.html'), 'utf8');
html = html.includes('RELEASE-BEGIN') ? html.replace(/<!-- RELEASE-BEGIN.*?RELEASE-END -->/s, () => block) : html.replace('<meta charset="utf-8">', m => m + '\n' + block);
write(path.join(DOCS, 'index.html'), html);

const all = fs.readdirSync(DOCS, { recursive: true }).map(f => f.split(path.sep).join('/')).filter(f => fs.statSync(path.join(DOCS, f)).isFile() && !/(^|\/)\.|^sw\.js$|\.txt$/.test(f)).sort(), isMedia = f => /^(audio|img)\//.test(f), body = f => f === 'index.html' && CHECK ? Buffer.from(html) : read(f);
const media = Object.fromEntries(all.filter(isMedia).map(f => ['./' + f, hash(read(f), 'sha256', 'hex').slice(0, 8)])), core = all.filter(f => !isMedia(f)), swFile = path.join(DOCS, 'sw.js'), sw = fs.readFileSync(swFile, 'utf8'), logic = sw.replace(/\/\* RELEASE-BEGIN \*\/.*?\/\* RELEASE-END \*\//s, '');
const version = hash(core.map(f => f + hash(body(f), 'sha256', 'hex')).join() + JSON.stringify(media) + logic, 'sha256', 'hex').slice(0, 12);
write(swFile, sw.replace(/\/\* RELEASE-BEGIN \*\/.*?\/\* RELEASE-END \*\//s, () => `/* RELEASE-BEGIN */\nconst VERSION = '${version}';\nconst CORE = ${JSON.stringify(core.map(f => './' + f))};\nconst MEDIA = ${JSON.stringify(media)};\nconst CDN = ${JSON.stringify(sri)};\n/* RELEASE-END */`));

const { CALLS } = await import('../docs/js/audio/manifest.js'), { birdById } = await import('../docs/js/birds/registry.js'), { AMBIENCE_CREDITS } = await import('../docs/js/core/ambience.js').catch(() => ({ AMBIENCE_CREDITS: [] }));
const rows = Object.entries(CALLS).flatMap(([id, l]) => l.map(c => `| ${birdById[id].zh} | \`${c.f}\` | ${c.by} | [${c.src}](${c.url}) | ${c.lic} |`)), silent = Object.values(birdById).filter(b => !CALLS[b.id]).map(b => b.zh);
write(path.join(ROOT, 'CREDITS.md'), `# 素材來源與授權

| 素材 | 來源 | 授權 | 可商用 |
| --- | --- | --- | --- |
| 八個場景、窗戶、100 種鳥的 3D 模型、比例尺參照物 | 本專案以程式產生，沒有外部模型或貼圖 | 自製，保留所有權利（見 LICENSE） | 僅限著作權人 |
| 鳥的小圖、app 圖示 | 由上述 3D 模型算圖 | 自製，保留所有權利（見 LICENSE） | 僅限著作權人 |
| 海浪、街道、風聲（amb-waves、amb-city、amb-wind） | 本專案合成 | 自製，保留所有權利（見 LICENSE） | 僅限著作權人 |
| Three.js ${VER}（含 OrbitControls） | https://github.com/mrdoob/three.js | MIT | 是，保留授權聲明 |
| 霞鶩文楷 TC（只保留本站用到的字） | https://github.com/lxgw/LxgwWenkaiTC | SIL OFL 1.1（docs/fonts/OFL.txt） | 是，不可單獨販售字型 |
${AMBIENCE_CREDITS.filter(c => c.url).map(c => `| ${c.name} | [${c.by}](${c.url}) | ${c.lic} | 是${c.lic.startsWith('CC0') ? '' : '，須標示錄音者'} |`).join('\n')}

## 鳥叫聲（${rows.length} 段）

全部經過剪輯、降噪與音量調整。CC BY 須標示錄音者；CC BY-SA 的剪輯版以相同授權釋出。

| 鳥種 | 檔案 | 錄音者 | 出處 | 授權 |
| --- | --- | --- | --- | --- |
${rows.join('\n')}

## 沒有收錄叫聲的鳥

${silent.join('、')}：只找到不可商用（CC BY-NC、CC BY-NC-SA）的錄音，所以公開版不放。
`);
console.log(CHECK ? (stale.length ? '需要重跑 npm run release：' + stale.join('、') : '發佈檔案是最新的') : `版本 ${version}，核心 ${core.length} 檔，媒體 ${Object.keys(media).length} 檔，更新 ${stale.join('、') || '無'}`); if (CHECK && stale.length) process.exitCode = 1;
