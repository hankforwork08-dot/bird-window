/**
 * 圖鑑的 3D 展示台：一隻鳥＋一個參照物，照真實大小並排，可以拖曳旋轉、縮放。
 * 整個網站只開一個展示台，換鳥時重複使用。
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createBird, restPose, applyPose, BIRD_SCALE } from '../birds/model.js';
import { boxOf } from '../ui/thumbs.js';
import { t } from '../i18n.js';
import { REFS } from './references.js';

/** 每格 10 公分的地面 */
function floor() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#e4e2cd'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#b3b295'; x.lineWidth = 2; x.strokeRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(80, 80); t.offset.set(0, 0); t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.CircleGeometry(4, 64), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}

class BirdStage {
  constructor() {
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog(0xe6e8dc, 5, 9); this.cam = new THREE.PerspectiveCamera(28, 1, .01, 60);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb0ab90, 2.1)); const s = this.sun = new THREE.DirectionalLight(0xfff2e0, 2.7); s.castShadow = true; s.shadow.mapSize.setScalar(1024); s.shadow.radius = 4; this.scene.add(s, s.target); this.scene.add(floor());
    const c = this.ctl = new OrbitControls(this.cam, r.domElement); c.enableDamping = true; c.enablePan = false; c.maxPolarAngle = Math.PI / 2 - .03; c.minPolarAngle = .25; r.domElement.setAttribute('role', 'img');
    this.t = 0; this.env = null; this.watch = new ResizeObserver(() => { this.size(); this.frame(); });
  }
  mount(host) { this.host = host; host.prepend(this.r.domElement); this.watch.observe(host); this.size(); let last = performance.now(); this.r.setAnimationLoop(now => { const dt = Math.min(.05, (now - last) / 1000); last = now; this.tick(dt); }); }
  unmount() { this.r.setAnimationLoop(null); this.watch.disconnect(); this.r.domElement.remove(); this.env = null; }
  size() { const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  /** 放上一隻鳥與參照物；換參照物時鳥不動 */
  show(info, variant, ref) {
    if (this.bird) this.scene.remove(this.bird); if (this.ref) { this.scene.remove(this.ref); this.ref.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); }
    const b = this.bird = createBird(info.id, variant); this.rig = b.userData.rig; b.scale.multiplyScalar(1 / BIRD_SCALE); // 觀景窗裡略為放大，圖鑑用真實大小
    this.p = restPose(this.rig.L); applyPose(this.rig, this.p); b.rotation.y = -1.15; this.scene.add(b); const B = boxOf(b, new THREE.Box3()); b.position.y = -B.min.y; B.translate(new THREE.Vector3(0, -B.min.y, 0)); this.birdBox = B.clone();
    this.ref = REFS[ref]?.build() || null; if (this.ref) { const Q = boxOf(this.ref, new THREE.Box3()), gap = Math.max(.02, (B.max.x - B.min.x) * .12); if (ref === 'bicycle') { this.ref.position.set((B.min.x + B.max.x) / 2 + .1, -Q.min.y, B.min.z - .22); } else this.ref.position.set(B.max.x + gap - Q.min.x, -Q.min.y, (B.min.z + B.max.z) / 2); this.scene.add(this.ref); B.union(boxOf(this.ref, new THREE.Box3())); }
    this.box = B; this.r.domElement.setAttribute('aria-label', t(`${info.name}的 3D 模型，可拖曳旋轉`, `3D model of the ${info.name}. Drag to rotate`) + (this.ref ? t('，旁邊是', ', shown next to: ') + REFS[ref].name : '')); this.frame();
  }
  /** 把鳥和參照物剛好放進畫面 */
  frame() {
    if (!this.box) return; const c = this.box.getCenter(new THREE.Vector3()), z = this.box.getSize(new THREE.Vector3()), v = Math.tan(this.cam.fov / 2 * Math.PI / 180), d = Math.max(z.y / 2 / v, Math.hypot(z.x, z.z * .5) / 2 / v / this.cam.aspect) * 1.28 + z.z / 2;
    this.ctl.target.copy(c); this.cam.position.set(c.x + d * .1, c.y + d * .2, c.z + d); this.ctl.minDistance = Math.max(.08, this.birdBox.getSize(new THREE.Vector3()).length() * .8); this.ctl.maxDistance = d * 1.8; this.ctl.update();
    const s = this.sun, k = Math.max(z.x, z.y, z.z) * 1.1 + .05, q = s.shadow.camera; s.target.position.copy(c); s.position.copy(c).add(new THREE.Vector3(-.6, 1.2, .9).multiplyScalar(k * 1.6)); Object.assign(q, { left: -k, right: k, top: k, bottom: -k, near: .01, far: k * 6 }); q.updateProjectionMatrix(); s.shadow.normalBias = k * .012; s.shadow.bias = -.0004;
  }
  /** 平常呼吸、左右看；播放叫聲時嘴巴跟著聲音開合 */
  tick(dt) {
    if (!this.bird) return; this.t += dt; const t = this.t, g = restPose(this.rig.L), e = this.env?.() || 0, k = 1 - Math.exp(-dt * 7), look = Math.sin(t * .7) + Math.sin(t * 1.9) * .4;
    g.headYaw = this.env ? 0 : (look > .5 ? .55 : look < -.6 ? -.45 : 0); g.headRoll = this.env ? 0 : look > 1 ? .22 : 0; g.squash = Math.sin(t * 2.6) * .008; if (this.env) { g.headPitch = -.18; g.crest = .8; g.pitch += .05; }
    for (const n in g) this.p[n] += (g[n] - this.p[n]) * k; this.p.bill = e; this.p.throat = e * .8; applyPose(this.rig, this.p); this.ctl.update(); this.r.render(this.scene, this.cam);
  }
}
let one; export const birdStage = () => one ||= new BirdStage();
