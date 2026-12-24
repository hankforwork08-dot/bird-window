/**
 * 鳥的小圖。預先算好的圖放在 img/birds/<id>.webp（npm run assets 產生），載入快又省電；
 * 新加的鳥還沒有圖時，會用同一批 3D 模型當場算一張。
 */
import * as THREE from 'three';
import { createBird, restPose, applyPose } from '../birds/model.js';
const made = {}, waiting = new Map(); let busy = false;
export const thumbUrl = id => made[id] || window.__IMG?.[id] || `./img/birds/${id}.webp`;
/** 把小圖放進 <img>；沒有現成檔案就排隊現算 */
export function setThumb(img, id) { img.onerror = () => { img.onerror = null; if (made[id]) { img.src = made[id]; return; } if (!waiting.has(id)) waiting.set(id, []); waiting.get(id).push(img); drain(); }; img.src = thumbUrl(id); }
async function drain() { if (busy) return; busy = true; await null; while (waiting.size) await renderThumbs([...waiting.keys()], (id, url) => { made[id] = url; waiting.get(id)?.forEach(i => i.src = url); waiting.delete(id); }); busy = false; }

export async function renderThumbs(ids, onReady, type = 'image/png') {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(260, 200); r.toneMapping = THREE.ACESFilmicToneMapping;
  const s = new THREE.Scene(), c = new THREE.OrthographicCamera(-.65, .65, .5, -.5, .1, 20); c.position.set(0, 0, 6); s.add(new THREE.HemisphereLight(0xffffff, 0xa8a890, 2.3)); const d = new THREE.DirectionalLight(0xfff2e0, 2.6); d.position.set(-2, 4, 5); s.add(d);
  const box = new THREE.Box3(), z = new THREE.Vector3(), m = new THREE.Vector3();
  for (const id of ids) {
    const b = createBird(id, 'male'), g = b.userData.rig; const p = restPose(g.L); if (id === 'mallard') p.pitch = .1; p.headYaw = .25; applyPose(g, p); b.rotation.y = -1.0; b.updateMatrixWorld(true);
    boxOf(b, box); box.getSize(z); box.getCenter(m); const k = Math.min(1.16 / z.x, .88 / z.y); b.scale.multiplyScalar(k); b.position.set(-m.x * k, -m.y * k, 0); s.add(b); r.render(s, c); onReady(id, r.domElement.toDataURL(type, .82)); s.remove(b); await new Promise(q => setTimeout(q, 16));
  } r.dispose(); r.forceContextLoss();
}
/** 只算看得見的零件的外框 */
export function boxOf(obj, box = new THREE.Box3()) { box.makeEmpty(); const one = new THREE.Box3(); obj.updateMatrixWorld(true); obj.traverseVisible(o => { if (o.isMesh) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(one.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } }); return box; }
