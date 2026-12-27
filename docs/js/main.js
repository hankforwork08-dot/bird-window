/** 進入點：組裝引擎＋場景＋鳥，並接上操作介面 */
import { Engine } from './core/engine.js';
import { BirdSystem } from './core/birdSystem.js';
import { PERIODS, periodName } from './core/time.js';
import { t, list, quote, switchLang } from './i18n.js';
import { SCENES } from './scenes/index.js';
import { BIRDS } from './birds/registry.js';
import { takePhoto, savePhoto, seen } from './core/photo.js';
import { IOS, ANDROID } from './core/device.js';
import { Voice } from './core/voice.js';
import { Ambience } from './core/ambience.js';
import { $, el, btn, camera, gotMark } from './ui/dom.js';
import { setThumb } from './ui/thumbs.js';
import { startRouter } from './ui/router.js';
import { setupImmersive } from './ui/immersive.js';
import { fillScreen } from './ui/screen.js';
import { setupPwa } from './ui/pwa.js';
import { guidePage } from './guide/guide.js';
import { creditsPage } from './pages/credits.js';
import { featsPage } from './pages/feats.js';
import { FeatTracker } from './feats/tracker.js';


fillScreen();
const engine = new Engine($('stage')), voice = new Voice(engine.camera, engine.time), ambience = new Ambience(voice); engine.time.snap();
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
$('place').append(...Object.entries(SCENES).map(([id, s]) => { const b = btn('', s.name); b.dataset.s = id; return b; }));
let scene, birds;
const feats = new FeatTracker(won);
/** 螢幕太窄、場景列要左右滑時，把目前的場景捲到看得到的地方 */
const showPlace = () => { const r = $('place'), b = r.querySelector('[aria-pressed=true]'); if (b) r.scrollLeft = b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2; };
addEventListener('resize', showPlace);
const periodsOf = id => PERIODS.filter(p => scene.rules.weights[p][id]);
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
/** 只在某些月份自然出現的鳥，名單上註明月份 */
const monthsOf = id => { const m = scene.rules.birds[id].months; return m ? t(`${m[0]}–${m.at(-1)}月，`, `${MONTHS[m[0] - 1]}–${MONTHS[m.at(-1) - 1]}, `) : ''; };
function enter(id) {
  birds?.stop(); voice.clear(); engine.camera.follow = null; scene = SCENES[id]; if (!scene.birds) { scene.place = scene.create({ low: engine.low }); scene.birds = new BirdSystem(engine, scene.place, scene.rules); scene.birds.voice = voice; scene.birds.on = event; }
  birds = scene.birds; engine.setPlace(scene.place); engine.systems = [birds, voice, feats]; feats.birds = birds; birds.resume(); ambience.set(id, engine.time.period); if (LOCAL) window.birdWindow = { engine, birds, voice, ambience, feats, scene: id }; // 只在自己電腦上開發時，方便在主控台檢視
  document.querySelectorAll('#place button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === id)); showPlace(); $('ptitle').textContent = scene.name + t('的鳥', ' birds'); buildList();
}

/* ---------- 時段 ---------- */
const times = [...document.querySelectorAll('#times button')];
const showTime = () => times.forEach(b => { const on = b.dataset.p === (engine.time.mode === 'auto' ? 'auto' : engine.time.period); b.setAttribute('aria-pressed', on); b.classList.toggle('now', engine.time.mode === 'auto' && b.dataset.p === engine.time.period); });
times.forEach(b => b.onclick = () => { b.dataset.p === 'auto' ? engine.time.auto() : engine.time.hold(b.dataset.p); showTime(); });
engine.time.onChange(p => { ambience.set(undefined, p); showTime(); markActive(); });

/* ---------- 提示 ---------- */
let tipT; const tip = (s, ms = 4200) => { $('tip').textContent = s; $('tip').classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => $('tip').classList.remove('on'), ms); };
function event(e, who) { tip({ soar: t(`${who}在天上盤旋，小鳥都安靜了下來。`, `A ${who} is circling overhead. The small birds have gone quiet.`), wave: t('鳥浪來了！好幾種小鳥混群穿過樹冠。', 'Here comes a bird wave! Several kinds of small birds are crossing the treetops together.'), mob: t(`小鳥發現${who}了，正圍著牠叫鬧。`, `Small birds have found a ${who} and are crowding round to scold it.`), hawk: t('鳳頭蒼鷹來了，大家躲起來！', 'A Crested Goshawk is here. Everybody hide!'), hawkgone: t('鷹飛走了，等一會兒鳥才會回來。', 'The hawk has gone. The birds will be back in a while.'), crowd: scene.rules.scatterText || t('太熱鬧了，全部驚飛！', 'Too crowded! They all took off.'), fog: scene.rules.fogText }[e]); }

/* ---------- 畫面裡有誰 ---------- */
setInterval(() => {
  const n = new Map(); for (const v of birds.inView(engine.camera.cam)) if (v.size > .014) n.set(v.b.info.name, (n.get(v.b.info.name) || 0) + 1);
  $('who').textContent = list([...n].slice(0, 5).map(([k, c]) => c > 1 ? `${k} ×${c}` : k)); $('who').hidden = !n.size;
}, 200);
$('home').onclick = () => { const c = engine.camera; c.follow = null; c.zoomTo = 0; c.track({ gone: false, flying: false, size: 1, center: o => o.set(0, 1.565, -1) }); c.follow.locked = true; setTimeout(() => { if (c.follow?.bird.size === 1) c.follow = null; }, 1600); };

/* ---------- 鳥類名單（跟著目前場景） ---------- */
let cards = {}; const closeAll = () => { $('panel').hidden = $('photo').hidden = $('install').hidden = true; };
function buildList() {
  cards = {}; $('list').replaceChildren();
  for (const b of BIRDS.filter(b => scene.rules.birds[b.id])) {
    const c = el('button', 'bird'); c.type = 'button'; const i = el('img'); i.alt = ''; i.width = 130; i.height = 100; const nm = el('span', 'nm', b.name), s = el('span', 'sub', monthsOf(b.id) + periodsOf(b.id).map(periodName).join('・')), k = gotMark(); i.loading = 'lazy'; c.append(i, nm, s, k); $('list').append(c); cards[b.id] = { c, i, k, id: b.id }; lock(b.id);
    c.onclick = () => { closeAll(); if (birds.hawk && b.id !== 'goshawk') return tip(t('老鷹還在附近，等牠離開再找。', 'The hawk is still around. Wait until it leaves.')); const P = periodsOf(b.id); if (!P.includes(engine.time.period)) { engine.time.hold(P[0]); showTime(); }
      voice.warm(b.id); const q = birds.summon(b.id); if (q) { engine.camera.track(q); tip(b.name + t('：', ': ') + b.story, 7000); } };
  } markActive(); count(); if (!$('panel').hidden) drawThumbs();
}
/** 沒拍過的鳥只有剪影，不能點；拍到後開放 */
function lock(id) { const { c, k } = cards[id], no = !seen.data[id]; c.disabled = k.hidden = no; c.classList.toggle('locked', no); }
function markActive() { for (const id in cards) cards[id].c.classList.toggle('off', !periodsOf(id).includes(engine.time.period)); }
function count() { const ids = Object.keys(cards); $('cnt').textContent = t('拍到 ', 'Photographed: ') + `${ids.filter(id => seen.data[id]).length} / ${ids.length}` + t(' 種', ''); }
const drawThumbs = () => { for (const c of Object.values(cards)) if (!c.i.src) setThumb(c.i, c.id); };
$('birds').onclick = () => { const open = $('panel').hidden; closeAll(); $('panel').hidden = !open; if (!$('panel').hidden) { drawThumbs(); $('px').focus(); } };
document.querySelectorAll('.x').forEach(x => x.onclick = closeAll); addEventListener('keydown', e => { if (document.body.classList.contains('paging')) { if (e.key === 'Escape') location.hash = '#/'; return; } if (e.key === 'Escape') closeAll(); if (e.key === ' ' && e.target === document.body) { e.preventDefault(); $('shoot').click(); } });

/* ---------- 拍照 ---------- */
let shot = null, url; const HOW = IOS ? t('按「儲存照片」，再選「儲存影像」，就會存進相簿。', 'Tap “Save photo”, then “Save Image”, and it will go to your photo library.') : '';
$('shoot').append(camera());
$('shoot').onclick = async () => {
  const at = feats.clock, p = await takePhoto(engine, birds); $('flash').classList.remove('go'); void $('flash').offsetWidth; $('flash').classList.add('go');
  shot = p.blob; if (url) URL.revokeObjectURL(url); $('pic').src = url = URL.createObjectURL(p.blob);
  $('cap').textContent = p.birds.length ? list(p.birds.map(b => b.info.name + (b.n > 1 ? ` ×${b.n}` : ''))) : t('這張沒有拍到鳥', 'No birds in this one');
  const f = p.birds.filter(b => b.fresh).map(b => b.info.name); $('feat').textContent = ''; $('new').textContent = f.length ? t('第一次拍到：', 'First photo of: ') + list(f) : ''; p.birds.forEach(b => lock(b.info.id)); count(); $('panel').hidden = true; $('photo').hidden = false; $('how').textContent = HOW; feats.shoot(p.each, at); /* 要等照片視窗打開，說明才會寫在照片下面 */
};
/** 拍到成就要的動作：照片還開著就寫在照片下面，已經關掉就用提示 */
function won({ f, bird, does, done }) {
  const left = f.parts?.find(p => p.bird !== bird), name = id => BIRDS.find(b => b.id === id).name, s = done ? t('達成成就', 'Badge earned: ') + quote(f.name) + t('！', '') : quote(f.name) + t(`：拍到${name(bird)}${does}了，還差${left ? name(left.bird) + left.does : '另一種小鳥'}。`, `: you got the ${name(bird)} ${does}. Still to go: ${left ? `${name(left.bird)} ${left.does}` : 'another small bird'}.`);
  if ($('photo').hidden) tip(s, 6000); else $('feat').textContent += ($('feat').textContent ? '\n' : '') + s;
}
const SAVED = { shared: t('完成了。剛才選「儲存影像」的話，照片就在相簿裡。', 'Done. If you chose “Save Image”, the photo is in your photo library.'), cancel: HOW, download: IOS ? t('已下載到「檔案」。', 'Downloaded to Files.') : ANDROID ? t('已下載，通常在相簿的「Download」裡。', 'Downloaded. It is usually in the Download album of your gallery.') : t('已下載。', 'Downloaded.'), none: t('請長按上面的照片，再選儲存。', 'Press and hold the photo above, then choose Save.') };
$('save').onclick = async () => { let r = t('沒有存成，再試一次。', 'That did not save. Please try again.'); try { r = SAVED[await savePhoto(shot, `bird-window-${Date.now()}.jpg`)]; } catch { } $('how').textContent = r; };

/* ---------- 聲音：預設開啟，第一次點擊後出聲 ---------- */
// 手機要到「手指放開」才算一次點擊，所以按下與放開都聽
for (const n of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(n, () => { if (voice.on && voice.ctx?.state !== 'running') { voice.unlock(); ambience.set(); } }, true);
document.addEventListener('visibilitychange', () => { if (!voice.ctx) return; if (document.hidden) voice.ctx.suspend(); else if (voice.on || paging()) voice.ctx.resume(); });
$('snd').onclick = () => { voice.set(!voice.on); if (voice.on) ambience.set(); $('snd').setAttribute('aria-pressed', voice.on); $('snd').querySelector('span').textContent = voice.on ? t('聲音開', 'Sound') : t('聲音關', 'Muted'); };

/* ---------- 換語言：按鈕上寫的是另一種語言 ---------- */
$('lang').onclick = switchLang;

/* ---------- 換場景 ---------- */
document.querySelectorAll('#place button').forEach(b => b.onclick = () => { if (SCENES[b.dataset.s] === scene) return; closeAll(); $('lt').textContent = SCENES[b.dataset.s].wait; $('load').classList.remove('done'); setTimeout(() => { try { enter(b.dataset.s); engine.step(.016); engine.render(); } finally { $('load').classList.add('done'); } }, 420); });

/* ---------- 圖鑑、授權等頁面：打開時窗外暫停，關掉後接著看 ---------- */
const paging = () => document.body.classList.contains('paging');
enter('park'); showTime(); engine.start(); window.birdWindowReady = true; $('load').classList.add('done');
setupImmersive({ tip, stage: engine.renderer.domElement, busy: () => paging() || !$('panel').hidden || !$('photo').hidden || !$('install').hidden }); setupPwa({ tip, closeAll });
startRouter({ guide: guidePage(voice), feats: featsPage, credits: creditsPage }, {
  onOpen() { closeAll(); voice.clear(); voice.hold(true); engine.pause(true); },
  onClose() { voice.hold(false); engine.pause(false); buildList(); engine.resize(); },
});
setTimeout(() => tip((engine.low ? t('拖曳轉動視線，雙指拉近。', 'Drag to look around, pinch to zoom in. ') : t('拖曳轉動視線，滾輪拉近。', 'Drag to look around, scroll to zoom in. ')) + t('點一下畫面就會有聲音。', 'Tap the view to turn on the sound.'), 7000), 900);
