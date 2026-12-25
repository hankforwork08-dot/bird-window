/** 核心引擎：畫布、燈光、窗、天空、時間、相機與主迴圈。不認識任何特定鳥種或場景 */
import * as THREE from 'three';
import { TimeSystem } from './time.js';
import { createSky } from './sky.js';
import { createWindow } from './window.js';
import { BirdCamera } from './camera.js';

export class Engine {
  constructor(host) {
    this.low = matchMedia('(pointer:coarse)').matches || innerWidth < 700;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; host.prepend(r.domElement); r.domElement.style.touchAction = 'none';
    this.ratio = Math.min(devicePixelRatio, this.low ? 1.6 : 2);
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog(0xffffff, 10, 80);
    this.hemi = new THREE.HemisphereLight(); this.sun = new THREE.DirectionalLight(); const s = this.sun.shadow; this.sun.castShadow = true; s.mapSize.setScalar(this.low ? 1024 : 2048);
    Object.assign(s.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 50 }); s.bias = -.0006; s.normalBias = .025; s.radius = 3;
    this.sky = createSky(); this.win = createWindow(this.low); this.scene.add(this.hemi, this.sun, this.sun.target, this.sky.mesh, this.win.group);
    this.time = new TimeSystem(); this.camera = new BirdCamera(r.domElement); this.clock = 0; this.frame = 0; this.systems = [];
    r.shadowMap.autoUpdate = false; this.host = host; this.watch(); this.resize();
  }
  /** 換場景只要呼叫這裡 */
  setPlace(p) { if (this.place) this.scene.remove(this.place.group); this.place = p; this.scene.add(p.group); this.camera.edge = { ...BirdCamera.OUTDOOR, ...p.view }; }
  /** 視窗縮放、手機轉向、進出全螢幕都會改變 #stage 的大小，所以直接盯著它 */
  watch() { new ResizeObserver(() => this.resize()).observe(this.host); addEventListener('orientationchange', () => setTimeout(() => this.resize(), 300)); document.addEventListener('fullscreenchange', () => this.resize()); }
  resize() { const w = this.host.clientWidth || innerWidth, h = this.host.clientHeight || innerHeight; if (!w || !h) return; this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h); this.camera.resize(w, h); if (this.place) { this.camera.update(0); this.render(); } }
  step(dt) {
    this.clock += dt; this.time.update(dt); const T = this.place?.grade ? this.place.grade(this.time.cur) : this.time.cur;
    this.sun.color.copy(T.sunCol); this.sun.intensity = T.sunI; this.sun.target.position.set(0, .5, -6.5); this.sun.position.copy(T.sun).normalize().multiplyScalar(24).add(this.sun.target.position);
    this.hemi.color.copy(T.sky); this.hemi.groundColor.copy(T.gnd); this.hemi.intensity = T.hemi; this.scene.fog.color.copy(T.fog); this.scene.fog.near = T.fogN; this.scene.fog.far = T.fogF; this.renderer.toneMappingExposure = T.expo;
    this.sky.update(T, this.clock, this.place?.land); this.win.update(T, this.clock, this.place?.shade); this.place?.update(T, this.clock, dt);
    for (const s of this.systems) s.update(dt); this.camera.update(dt);
  }
  render() { this.renderer.shadowMap.needsUpdate = !this.low || this.frame % 2 === 0; this.frame++; this.renderer.render(this.scene, this.camera.cam); }
  start() {
    let last = performance.now(), slow = 0;
    this.loop = now => { if (now - last > 500) last = now - 16; const raw = (now - last) / 1000; last = now; this.step(Math.min(raw, .05)); this.render();
      // 跟不上時自動降解析度，保持順暢
      slow = raw < .5 && raw > .03 ? slow + 1 : Math.max(0, slow - 1); if (slow > 70 && this.ratio > .8) { this.ratio = Math.max(.8, this.ratio * .8); slow = 0; this.resize(); } };
    if (!this.paused) this.renderer.setAnimationLoop(this.loop);
  }
  /** 看圖鑑或授權頁時暫停窗外，省電也省效能 */
  pause(on) { this.paused = on; this.renderer.setAnimationLoop(on ? null : this.loop || null); }
}
