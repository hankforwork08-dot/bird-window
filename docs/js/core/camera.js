/**
 * 賞鳥相機：OrbitControls 負責拖曳與慣性，這裡把「繞著物體轉」改成「站在原地轉頭」，
 * 並以改變視角（fov）做變焦。拉近時會自然往窗邊靠，窗框就退出畫面。
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { clamp, lerp, smooth } from './util.js';

/** 窗的外框（含窗框與窗台），用來算「整扇窗剛好入鏡」的距離與視角；單位公尺 */
const ROOM = { halfW: 1.88, halfH: 1.25, eyeY: 1.62, wallZ: .1, dist: 2.35, maxDist: 3.3, side: 24, over: 12 };
/**
 * 靠到窗邊往外看時，「畫面邊緣」最多能轉到幾度（從正前方算起）。
 * 場景只蓋在這個範圍內，再過去就是空的。某個場景蓋得比較寬或比較窄時，
 * 在該場景回傳的物件加 view: { side, up, down } 就能個別調整。
 */
const OUTDOOR = { side: 54, up: 50, down: 38 };
const DEG = Math.PI / 180;

export class BirdCamera {
  static OUTDOOR = OUTDOOR;
  constructor(dom) {
    this.near = 2.8; this.base = 56; this.back = ROOM.dist; this.edge = OUTDOOR; this.cam = new THREE.PerspectiveCamera(58, 1, .05, 200); this.dom = dom; this.zoom = 0; this.zoomTo = 0; this.follow = null; this.d = new THREE.Vector3(0, 0, -1); this.v = new THREE.Vector3();
    const c = this.ctl = new OrbitControls(this.cam, dom); c.enablePan = c.enableZoom = false; c.enableDamping = true; c.dampingFactor = .09;
    c.touches.TWO = null;
    this.place(); this.ctl.target.copy(this.cam.position).add(new THREE.Vector3(0, .015, -1)); c.update();
    // 移動視角與縮放互不牽動：按下的瞬間停住還沒跑完的縮放；只有兩指捏合、滾輪、縮放桿能改變縮放
    const pt = new Map(), drop = e => { pt.delete(e.pointerId); gap = 0; pinch = false; }; let gap = 0, pinch = false;
    const spread = () => { const [a, b] = [...pt.values()]; return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); };
    dom.addEventListener('pointerdown', e => { if (e.isPrimary) pt.clear(); pt.set(e.pointerId, e); this.follow = null; this.zoomTo = this.zoom; gap = pt.size === 2 ? spread() : 0; pinch = false; });
    dom.addEventListener('pointermove', e => {
      if (!pt.has(e.pointerId)) return; pt.set(e.pointerId, e); if (pt.size !== 2 || e.pointerType !== 'touch' || !gap) return;
      const g = spread(); if (!pinch) { if (Math.abs(Math.log(g / gap)) < .08) return; pinch = true; gap = g; return; } // 兩指距離明顯改變才算捏合
      this.zoomBy(Math.log(g / gap) * .5); gap = g;
    });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) dom.addEventListener(n, drop);
    addEventListener('blur', () => { pt.clear(); gap = 0; });
    dom.addEventListener('wheel', e => { e.preventDefault(); if (pt.size || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; this.zoomBy(-clamp(e.deltaY, -120, 120) * .0009); }, { passive: false });
  }
  zoomBy(d) { this.zoomTo = clamp(this.zoomTo + d); if (this.follow) this.follow.locked = true; }
  place() { const k = smooth(0, .3, this.zoom); this.cam.position.set(0, ROOM.eyeY, lerp(ROOM.wallZ + this.back, -.02, k)); }
  /** 依畫面比例決定站多遠、視角多大：橫式時整扇窗都在畫面裡；直式站近一點，窗外才不會太小 */
  resize(w, h) {
    const a = w / h; this.base = a < 1 ? 66 : 2 * Math.atan(ROOM.halfH / ROOM.dist) / DEG;
    this.back = Math.min(ROOM.maxDist, Math.max(ROOM.dist, ROOM.halfW / (Math.tan(this.base * DEG / 2) * a)));
    this.cam.aspect = a; this.cam.updateProjectionMatrix();
  }
  /**
   * 視角夾限：限制的是「畫面邊緣」而不是鏡頭中心，所以不論縮放或螢幕比例，都看不到沒有蓋的地方。
   * 在室內時以窗為準，靠到窗邊後以場景寬度為準，中間平順過渡。
   */
  limit() {
    const c = this.ctl, k = smooth(0, .3, this.zoom), v = this.cam.fov * DEG / 2, h = Math.atan(Math.tan(v) * this.cam.aspect), E = this.edge;
    const side = lerp(Math.atan(ROOM.halfW / this.back) / DEG + ROOM.side, E.side, k) * DEG, tall = Math.atan(ROOM.halfH / this.back) / DEG + ROOM.over;
    const az = Math.max(4 * DEG, side - h), up = Math.max(3 * DEG, lerp(tall, E.up, k) * DEG - v), down = Math.max(3 * DEG, lerp(tall, E.down, k) * DEG - v);
    c.minAzimuthAngle = -az; c.maxAzimuthAngle = az; c.minPolarAngle = Math.PI / 2 - down; c.maxPolarAngle = Math.PI / 2 + up;
  }
  /** 跟拍一隻鳥，自動選擇合適的焦段 */
  track(bird, fill = .3) { this.follow = { bird, fill, locked: false }; }
  update(dt) {
    const c = this.cam, f = this.follow;
    if (f) {
      if (f.bird.gone) this.follow = null; else {
        f.bird.center(this.v); const dist = this.v.distanceTo(c.position);
        if (!f.locked) { const want = 2 * Math.atan(f.bird.size / f.fill / 2 / dist) * 57.3; this.zoomTo = clamp(this.zoomFor(want), .12, f.bird.id === 'goshawk' || f.bird.orb ? .85 : f.bird.flying ? .62 : 1); }
        this.d.copy(this.ctl.target).sub(c.position).normalize().lerp(this.v.sub(c.position).normalize(), 1 - Math.exp(-dt * 4.5)).normalize(); this.ctl.target.copy(c.position).add(this.d);
      }
    }
    this.zoom += (this.zoomTo - this.zoom) * (1 - Math.exp(-dt * 5));
    c.fov = this.base * Math.pow(this.near / this.base, this.zoom); c.updateProjectionMatrix();
    this.limit(); this.ctl.rotateSpeed = -.42 * c.fov / 56; this.ctl.update();
    this.d.copy(this.ctl.target).sub(c.position).normalize(); this.place(); this.ctl.target.copy(c.position).add(this.d);
  }
  zoomFor(fov) { return Math.log(fov / this.base) / Math.log(this.near / this.base); }
  get power() { return this.base / this.cam.fov; }
}
