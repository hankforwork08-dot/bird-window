/** 資料與安全檢查：npm run check。新增鳥種或場景後執行，會列出漏掉的資料 */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const DOCS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs'), bad = [], say = s => bad.push(s), has = f => fs.existsSync(path.join(DOCS, f));
const { BIRDS } = await import('../docs/js/birds/registry.js'), { LOOKS } = await import('../docs/js/birds/looks.js'); await import('../docs/js/birds/looks2.js'); const { CALLS } = await import('../docs/js/audio/manifest.js'), { LICENSES } = await import('../docs/js/config.js');
const rules = {}; for (const f of fs.readdirSync(path.join(DOCS, 'js/scenes')).filter(f => f.endsWith('Rules.js'))) rules[f] = Object.values(await import('../docs/js/scenes/' + f)).find(r => r.birds);
const ids = new Set(BIRDS.map(b => b.id)), quiet = [];
if (ids.size !== BIRDS.length) say('有重複的 id');
for (const b of BIRDS) { if (!LOOKS[b.id]) say(`${b.zh}：looks.js 沒有外觀`); if (!b.intro) say(`${b.zh}：intros.js 沒有介紹`); if (!Object.values(rules).some(r => r.birds[b.id])) say(`${b.zh}：沒有出現在任何場景`); if (!has(`img/birds/${b.id}.webp`)) say(`${b.zh}：沒有小圖，請跑 npm run assets`); if (!CALLS[b.id]) quiet.push(b.zh); }
for (const [f, r] of Object.entries(rules)) for (const p in r.weights) for (const id in r.weights[p]) if (!r.birds[id] || !ids.has(id)) say(`${f}：${p} 的 ${id} 沒有對應資料`);
const { BIRDS_EN } = await import('../docs/js/en/birds.js');
for (const b of BIRDS) { const e = BIRDS_EN[b.id]; if (!e) { say(`${b.zh}：en/birds.js 沒有英文版`); continue; } for (const k of ['diet', 'where', 'callText', 'story', 'intro']) if (!e[k] || /\p{Script=Han}|\p{Script=Bopomofo}/u.test(e[k])) say(`${b.zh}：英文版的 ${k} 沒寫或還有中文`); }
for (const id in BIRDS_EN) if (!ids.has(id)) say(`en/birds.js 的 ${id} 沒有對應的鳥`);
const { FEATS, targets } = await import('../docs/js/feats/list.js'), { DEEDS } = await import('../docs/js/feats/deeds.js');
if (FEATS.length > 15) say('成就超過 15 個'); for (const f of FEATS) for (const t of targets(f)) { const at = (t.in || Object.keys(rules).map(k => k.replace('Rules.js', ''))).filter(s => rules[s + 'Rules.js']?.birds[t.bird]); if (!at.length) say(`成就 ${f.name}：${t.bird} 不在指定的場景`); if (!DEEDS[t.deed]) say(`成就 ${f.name}：deeds.js 沒有 ${t.deed}`); }
const used = new Set(); for (const [id, l] of Object.entries(CALLS)) for (const c of l) { used.add(c.f); if (!ids.has(id)) say(`叫聲 ${id} 沒有對應的鳥`); if (!has('audio/' + c.f)) say(`缺音檔 ${c.f}`); if (!LICENSES[c.lic]) say(`${c.f}：config.js 沒有「${c.lic}」的說明頁`); if (/NC|ND/.test(c.lic)) say(`${c.f}：${c.lic} 不適合公開或商用`); if (!c.url.startsWith('https://')) say(`${c.f}：出處不是 https`); }
for (const f of fs.readdirSync(path.join(DOCS, 'audio'))) if (!f.startsWith('amb-') && !used.has(f)) say(`多餘或未授權的音檔 ${f}`);
for (const f of fs.readdirSync(DOCS, { recursive: true }).filter(f => /\.(js|html|json|css)$/.test(f))) { const s = fs.readFileSync(path.join(DOCS, f), 'utf8'); for (const [re, why] of [[/\.(inner|outer)HTML\s*=|insertAdjacentHTML|document\.write|\beval\(|new Function\(/, '有可能造成 XSS 的寫法'], [/AKIA[0-9A-Z]{16}|AIza[\w-]{35}|gh[pousr]_\w{30,}|github_pat_\w+|sk-[\w-]{20,}|xox[abp]-|-----BEGIN [A-Z ]*PRIVATE KEY|eyJ[\w-]{20,}\.eyJ/, '疑似金鑰'], [/[\w.+-]+@(gmail|yahoo|hotmail|outlook|icloud)\.\w+/i, '疑似個人信箱'], [/["'(]http:\/\/(?!www\.w3\.org)/, '不安全的 http 連結']]) if (re.test(s)) say(`${f}：${why}`); }
console.log(`${BIRDS.length} 種鳥，${Object.keys(rules).length} 個場景，${used.size} 段叫聲；沒有叫聲：${quiet.join('、') || '無'}`); console.log(bad.length ? bad.map(s => '✗ ' + s).join('\n') : '✓ 沒有問題'); process.exitCode = bad.length ? 1 : 0;
