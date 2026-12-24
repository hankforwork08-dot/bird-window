/** 場景共用的地形工具：起伏地面、石頭、以及給鳥用的地面取點 */
import * as THREE from 'three';
import { seeded, smooth } from '../core/util.js';
import { canvasTex, instanced } from './flora.js';
const V = THREE.Vector3;
export const bump = (x, z) => Math.sin(x * 1.7 + z) * .5 + Math.sin(z * 2.3 - x * .8) * .5;

/** 由高度函式產生地面；look(x,z,h) → { b: 第二貼圖比例, c:[r,g,b] 明暗色調 } */
export function terrain({ height, look, texA, texB, low, uvA = .42, uvB = .5, far = 80, rough = 1, shine }) {
  const nx = low ? 120 : 190, nz = low ? 130 : 200, p = [], uv = [], sp = [], col = [], ix = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const b = j / nz, z = -1 - 15 * b - (far - 16) * b * b * b, u = i / nx * 2 - 1, x = u * (12 - z * 1.1) * (.55 + .45 * Math.abs(u)), y = height(x, z), k = look(x, z, y); p.push(x, y, z); uv.push(x, z); sp.push(k.b); col.push(...k.c); if (i && j) { const a = j * (nx + 1) + i; ix.push(a - nx - 2, a - 1, a - nx - 1, a - 1, a, a - nx - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('sp', new THREE.Float32BufferAttribute(sp, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(5) < 0) { g.setIndex(ix.reverse()); g.computeVertexNormals(); }
  const m = new THREE.MeshStandardMaterial({ map: texA, vertexColors: true, roughness: rough });
  m.onBeforeCompile = s => { s.uniforms.tB = { value: texB }; s.vertexShader = 'attribute float sp; varying float vB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vB=sp;'); s.fragmentShader = 'uniform sampler2D tB; varying float vB;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec3 a3=texture2D(map,vMapUv*${uvA.toFixed(3)}).rgb,b3=texture2D(tB,vMapUv*${uvB.toFixed(3)}).rgb; a3=mix(a3,texture2D(map,vMapUv*${(uvA * .23).toFixed(3)}).rgb,.35); float bk=smoothstep(.25,.75,vB+(b3.g-.35)*.4); diffuseColor.rgb*=mix(a3,b3,bk);`) + ''; if (shine) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n roughnessFactor=mix(${rough.toFixed(2)},${shine.toFixed(2)},smoothstep(.85,.5,vColor.b));`); };
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; return o;
}

/** 三種石形；moss 0–1 為頂面青苔量，wetY 為水線高度 */
export function stones(low, { moss = .5, wetY = -99, color = '#9b968a' } = {}) {
  const make = seed => { const g = new THREE.IcosahedronGeometry(1, low ? 2 : 3), p = g.attributes.position, v = new V(), r = seeded(seed), f = [r() * 9, r() * 9, r() * 9]; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const k = 1 + .16 * Math.sin(v.x * 2.4 + f[0]) + .12 * Math.sin(v.z * 3.1 + f[1]) + .05 * Math.sin(v.x * 7 + v.y * 6 + f[2]); p.setXYZ(i, v.x * k, Math.min(v.y * k, .86 + .05 * Math.sin(v.x * 3 + f[1])), v.z * k); } return smoothNormals(g); };
  const R = seeded(9), t = canvasTex(256, 256, x => { x.fillStyle = color; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${R() < .5 ? '58,54,46' : '214,210,198'},${.05 + R() * .16})`; x.beginPath(); x.arc(R() * 256, R() * 256, 1 + R() * 5, 0, 7); x.fill(); } });
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: .85 }); mossy(m, moss, wetY); m.userData.stone = true; return { kinds: [1, 2, 3].map(make), mat: m };
}
/** 位置相同的頂點共用法線，石頭才不會一面一面的 */
export function smoothNormals(g) { g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, H = new Map(), v = new V(), key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(q => q.toFixed(3)).join(); for (let i = 0; i < p.count; i++) { const k = key(i); (H.get(k) || H.set(k, new V()).get(k)).add(v.fromBufferAttribute(n, i)); } for (let i = 0; i < p.count; i++) { v.copy(H.get(key(i))).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; }
/** 替材質加上朝上那面的青苔與水線以下的濕色 */
export function mossy(m, moss, wetY = -99) {
  m.onBeforeCompile = s => { s.vertexShader = 'varying vec3 wP;varying float wN;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 q4=vec4(transformed,1.); vec3 n3=objectNormal;\n #ifdef USE_INSTANCING\n q4=instanceMatrix*q4; n3=mat3(instanceMatrix)*n3;\n #endif\n wP=(modelMatrix*q4).xyz; wN=normalize(n3).y;');
    s.fragmentShader = 'varying vec3 wP;varying float wN;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n float h=wP.y-(${wetY.toFixed(3)}); diffuseColor.rgb*=mix(.42,1.,smoothstep(.02,.13,h)); float mo=smoothstep(.1,.65,wN+.16*sin(wP.x*13.+sin(wP.z*9.)*2.)*sin(wP.z*17.+wP.y*9.)); float mg=.9+.16*sin(wP.x*61.+wP.y*83.)*sin(wP.z*71.+wP.y*37.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.2,.05)*mg,mo*${moss.toFixed(2)});`); }; return m;
}
export const scatterStones = (group, kit, list) => kit.kinds.forEach((k, i) => { const L = list.filter((_, n) => n % 3 === i), I = instanced(k, kit.mat, Math.max(1, L.length)); for (const s of L) I.put(...s.slice(0, 7), [s[7], s[7] * .98, s[7] * .94]); I.castShadow = I.receiveShadow = true; group.add(I); });

/** 地面取點：fits 為各種地面的判斷式，會避開障礙並確認從窗邊看得到 */
export function grounds({ eye, blocks, fits, height, home, near = -3.9, depth = 9, spread = [1.1, .5] }) {
  const a1 = new V(), a2 = new V(), inside = (x, z) => z < near && Math.abs(x) < 1.4 - z * .52;
  const seen = (x, y, z) => { a1.set(x, y + .2, z).sub(eye); const L2 = a1.lengthSq(); return !blocks.some(([c, r]) => { a2.copy(c).sub(eye); const k = a2.dot(a1) / L2; return k > 0 && k < .985 && a2.addScaledVector(a1, -k).length() < r; }); };
  const free = (x, z) => !blocks.some(([c, r, s]) => Math.hypot(c.x - x, c.z - z) < (s ?? r) + .1), ok = (kind, x, z) => inside(x, z) && !!fits[kind]?.(x, z, height(x, z)) && free(x, z);
  const clear = (a, b) => { for (let k = .15; k < 1; k += .17) if (!free(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k)) return false; return true; };
  const groundPoint = (kind, nr, rad = 1.5) => { let back; for (let i = 0; i < 160; i++) { let x, z; if (nr) { const a = Math.random() * 6.283, r = .25 + Math.random() * rad; x = nr.x + Math.cos(a) * r; z = nr.z + Math.sin(a) * r; } else { z = near - .2 - Math.random() * depth; x = (Math.random() * 2 - 1) * (spread[0] - z * spread[1]); } if (!ok(kind, x, z)) continue; const y = height(x, z) + .01; if (!seen(x, y, z)) { back ||= new V(x, y, z); continue; } return new V(x, y, z); } return back || (nr ? nr.clone() : home.clone()); };
  return { groundPoint, clear, free, seen, ok };
}
export { smooth };
