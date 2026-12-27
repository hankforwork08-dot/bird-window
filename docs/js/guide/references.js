/**
 * 比例尺的參照物，全部用程式做成實際大小（單位公尺）。
 * 要加新的參照物：在 REFS 多一列 { name, note, build }，圖鑑的按鈕會自己多一個。
 */
import * as THREE from 'three';
import { t } from '../i18n.js';
const mat = (color, roughness = .7, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const add = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
/** 兩點之間的圓管 */
const rod = (g, a, b, r, m) => { const o = add(g, new THREE.CylinderGeometry(r, r, a.distanceTo(b), 12), m); o.position.copy(a).lerp(b, .5); o.quaternion.setFromUnitVectors(V(0, 1), b.clone().sub(a).normalize()); return o; };

/** 張開的手掌：手腕到中指尖約 18 公分 */
function hand() {
  const g = new THREE.Group(), skin = mat(0xd9a37e, .75);
  const s = new THREE.Shape(); s.moveTo(-.026, 0); s.bezierCurveTo(-.034, .02, -.043, .035, -.042, .06); s.lineTo(-.038, .092); s.quadraticCurveTo(0, .108, .038, .09); s.lineTo(.04, .05); s.bezierCurveTo(.04, .03, .03, .02, .027, 0); s.closePath();
  const palm = new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelThickness: .007, bevelSize: .006, bevelSegments: 5, curveSegments: 14 }); add(g, palm, skin, 0, .006, -.006);
  // [根部 x, 根部 y, 長度, 粗細, 傾斜]
  for (const [x, y, len, r, tilt] of [[-.034, .088, .058, .0082, .13], [-.012, .097, .068, .0092, .04], [.012, .097, .063, .009, -.04], [.034, .086, .048, .0078, -.16], [-.036, .034, .062, .0108, .72]]) {
    const dir = V(-Math.sin(tilt), Math.cos(tilt)), a = V(x, y).addScaledVector(dir, -.012), f = add(g, new THREE.CapsuleGeometry(r, len, 6, 14), skin); f.position.copy(a).addScaledVector(dir, len / 2 + r * .4); f.rotation.z = tilt;
    const c = add(g, new THREE.SphereGeometry(r * .72, 12, 8), mat(0xefc3a6, .5)); c.scale.set(1, 1.25, .35); c.position.copy(a).addScaledVector(dir, len + r * .75); c.position.z = -r * .86;
  }
  const cuff = add(g, new THREE.CylinderGeometry(.036, .038, .022, 28), mat(0x3f5f73, .9), 0, .008); cuff.scale.z = .62;
  g.rotation.y = Math.PI; const out = new THREE.Group(); out.add(g); return out;
}

/** 十人份電鍋：鍋身直徑約 27 公分、連提把高約 27 公分 */
function cooker() {
  const g = new THREE.Group(), body = mat(0x4c8a5c, .35), steel = mat(0xd4d6d4, .25, { metalness: .55 }), dark = mat(0x26282a, .6);
  add(g, new THREE.CylinderGeometry(.118, .112, .016, 40), dark, 0, .008);
  add(g, new THREE.LatheGeometry([[0, .014], [.118, .014], [.132, .03], [.135, .06], [.135, .185], [.139, .19], [.139, .2], [0, .2]].map(p => new THREE.Vector2(...p)), 56), body);
  add(g, new THREE.LatheGeometry([[0, .198], [.134, .198], [.13, .204], [.1, .222], [.05, .238], [0, .243]].map(p => new THREE.Vector2(...p)), 56), steel);
  add(g, new THREE.CylinderGeometry(.02, .013, .026, 24), dark, 0, .256);
  for (const s of [-1, 1]) { const h = add(g, new THREE.TorusGeometry(.03, .008, 10, 24, Math.PI), dark, s * .134, .15); h.rotation.set(Math.PI / 2, 0, s * -Math.PI / 2); }
  const plate = add(g, new THREE.BoxGeometry(.062, .056, .014), steel, 0, .058, .132); plate.rotation.x = -.02; add(g, new THREE.BoxGeometry(.018, .026, .014), dark, 0, .05, .141); add(g, new THREE.SphereGeometry(.005, 12, 8), mat(0xe0532f, .3, { emissive: 0x7a1c08 }), 0, .076, .139);
  return g;
}

/** 一般腳踏車：全長約 170 公分、把手高約 100 公分 */
function bicycle() {
  const g = new THREE.Group(), frame = mat(0x2f6f8f, .35), black = mat(0x1e1f21, .7), steel = mat(0xc4c7c8, .3, { metalness: .6 }), seatM = mat(0x5a3a26, .7);
  const R = .34, A = V(-.53, R), B = V(.53, R), bb = V(-.08, .29), seat = V(-.2, .83), head = V(.36, .83), headLow = V(.4, .7);
  for (const c of [A, B]) { add(g, new THREE.TorusGeometry(R - .019, .019, 12, 60), black, c.x, c.y); add(g, new THREE.TorusGeometry(R - .045, .008, 8, 60), steel, c.x, c.y); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; rod(g, c, V(c.x + Math.cos(a) * (R - .05), c.y + Math.sin(a) * (R - .05)), .0016, steel); } const hub = add(g, new THREE.CylinderGeometry(.018, .018, .1, 16), steel, c.x, c.y); hub.rotation.x = Math.PI / 2; }
  rod(g, bb, seat, .016, frame); rod(g, bb, headLow, .019, frame); rod(g, V(-.185, .77), head, .016, frame); rod(g, V(.35, .87), headLow, .02, frame);
  for (const s of [-1, 1]) { rod(g, V(bb.x, bb.y, s * .03), V(A.x, A.y, s * .055), .009, frame); rod(g, V(-.185, .77, s * .012), V(A.x, A.y, s * .055), .008, frame); rod(g, V(headLow.x, headLow.y, s * .045), V(B.x, B.y, s * .055), .011, frame); }
  rod(g, seat, V(-.225, .93), .012, steel); const sd = add(g, new THREE.SphereGeometry(1, 24, 14), seatM, -.22, .945); sd.scale.set(.13, .028, .065);
  rod(g, V(.35, .87), V(.33, .98), .012, steel); rod(g, V(.33, .98, -.27), V(.33, .98, .27), .011, steel); for (const s of [-1, 1]) { rod(g, V(.33, .98, s * .27), V(.22, .985, s * .3), .011, steel); rod(g, V(.27, .982, s * .285), V(.19, .988, s * .305), .017, black); }
  const ring = add(g, new THREE.TorusGeometry(.09, .006, 8, 40), steel, bb.x, bb.y, .05); ring.castShadow = false; for (const s of [-1, 1]) { rod(g, V(bb.x, bb.y, s * .06), V(bb.x + s * .1, bb.y - s * .135, s * .07), .009, steel); add(g, new THREE.BoxGeometry(.09, .02, .08), black, bb.x + s * .1, bb.y - s * .135, s * .115); }
  rod(g, V(bb.x, bb.y + .09, .05), V(A.x, A.y + .035, .05), .004, black); rod(g, V(bb.x, bb.y - .09, .05), V(A.x, A.y - .035, .05), .004, black);
  return g;
}

export const REFS = {
  hand: { name: t('手掌', 'Hand'), note: t('手掌長約 18 公分', 'hand about 18 cm'), build: hand },
  cooker: { name: t('電鍋', 'Rice cooker'), note: t('電鍋寬約 27 公分', 'rice cooker about 27 cm wide'), build: cooker },
  bicycle: { name: t('腳踏車', 'Bicycle'), note: t('腳踏車長約 170 公分', 'bicycle about 170 cm'), build: bicycle },
};
