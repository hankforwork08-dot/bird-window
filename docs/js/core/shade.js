/**
 * 樹影：窗外的枝葉落在窗框、窗沿與小物上的影子。
 * 影子順著陽光的方向投下來，所以清晨與黃昏從兩側斜斜拉長，白天短而清楚，夜裡是淡淡的月影。
 * 場景用 place.shade = { kind, cover } 決定樣子：kind 是 broad 闊葉或 needle 針葉，cover 是多寡（0–1）；沒寫就沒有樹影。
 */
import * as THREE from 'three';
import { clamp, seeded } from './util.js';
const TAU = Math.PI * 2, SPAN = 2.3; // 一張影子貼圖涵蓋的寬度（公尺），四方連續

/** 闊葉：彎彎的小枝，兩側互生葉片 */
function broad(x, R, u) {
  const n = 7 + Math.floor(R() * 5), bend = (R() - .5) * .16; x.lineWidth = .009 * u;
  for (let i = 0; i < n; i++) {
    x.beginPath(); x.moveTo(0, 0); x.lineTo(.05 * u, 0); x.stroke(); x.translate(.05 * u, 0); x.rotate(bend);
    const L = (.075 + R() * .05) * u, w = L * .3; x.save(); x.rotate((i % 2 ? 1 : -1) * (.55 + R() * .6)); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L * .3, w * 1.2, L * .7, w, L, 0); x.bezierCurveTo(L * .7, -w, L * .3, -w * 1.2, 0, 0); x.fill(); x.restore();
  }
}
/** 針葉：羽狀的扁平枝條，越往尖端越短 */
function needle(x, R, u) {
  const n = 9, len = (.4 + R() * .2) * u; x.lineWidth = .012 * u; x.beginPath(); x.moveTo(0, 0); x.lineTo(len, 0); x.stroke();
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const k = i / n, L = (.19 * (1 - k) + .04) * u * (.8 + R() * .4); x.save(); x.translate(len * k, 0); x.rotate(s * (.85 + R() * .2)); x.lineWidth = .005 * u; x.beginPath(); x.moveTo(0, 0); x.lineTo(L, 0);
    for (let q = .012 * u; q < L; q += .011 * u) for (const e of [-1, 1]) { x.moveTo(q, 0); x.lineTo(q + .016 * u, e * .02 * u); } x.stroke(); x.restore();
  }
}
function shadeTex({ kind, cover }, size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), u = size / SPAN, one = kind === 'needle' ? needle : broad;
  x.fillStyle = '#fff'; x.fillRect(0, 0, size, size); x.fillStyle = x.strokeStyle = '#000'; x.lineCap = 'round';
  const R = seeded(23), boughs = Math.round(1 + cover * 10), joints = Math.round(3 + cover * 3.5);
  for (let b = 0; b < boughs; b++) {
    // 平均散開再加一點偏移，影子才不會擠成一團；超出邊界的部分從另一側接回來
    const px = ((b * .618 + .1) % 1) * size, py = (b + .5 + (R() - .5) * .6) / boughs * size, a = (R() < .5 ? 0 : Math.PI) + (R() - .5) * 1.3, seed = Math.floor(R() * 1e6);
    for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
      const r = seeded(seed); x.save(); x.translate(px + dx, py + dy); x.rotate(a);
      for (let i = 0; i < joints; i++) { x.lineWidth = (.026 - i * .0035) * u; x.beginPath(); x.moveTo(0, 0); x.lineTo(.14 * u, 0); x.stroke(); x.translate(.14 * u, 0); x.rotate((r() - .5) * .3); for (const s of [-1, 1]) { x.save(); x.rotate(s * (.5 + r() * .5)); one(x, r, u * (.75 + r() * .35)); x.restore(); } }
      x.restore();
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

const PARS = `
  varying vec3 vShadeP; uniform sampler2D shadeMap; uniform vec3 shadeX, shadeY; uniform vec3 shadeK; uniform float shadeT;
  float shadeTap(vec2 p, float r){ float b=log2(1.+r*300.); return (texture2D(shadeMap,p+vec2(r,r*.4),b).r+texture2D(shadeMap,p+vec2(-r*.4,r),b).r+texture2D(shadeMap,p-vec2(r,r*.4),b).r+texture2D(shadeMap,p+vec2(r*.4,-r),b).r)*.25; }
  /** 1 是照得到陽光，0 是全在影子裡。近的枝條清楚，遠的樹冠模糊而且晃得慢 */
  float treeShade(){
    vec2 p=vec2(dot(vShadeP,shadeX),dot(vShadeP,shadeY))/${SPAN.toFixed(1)}; float t=shadeT;
    vec2 w=vec2(sin(t*.8+p.y*5.)+.4*sin(t*2.1+p.x*11.),.7*sin(t*1.1+p.x*6.)+.3*sin(t*2.6+p.y*13.))*.005;
    float a=shadeTap(p+w,shadeK.y), b=shadeTap(vec2(p.y,-p.x)*.8+.37+w.yx*.7,shadeK.y*2.+.008);
    float k=shadeK.x*(1.-.45*smoothstep(.62,.9,vShadeP.y)); // 主角是窗沿，往上的窗框淡一些
    return 1.-k*(1.-a*mix(1.-shadeK.z,1.,b));
  }
`;

/** low：手機用小一點的貼圖。apply 套到會落影的材質；update 每格更新 */
export function createShade(low) {
  const none = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); none.needsUpdate = true;
  const u = { shadeMap: { value: none }, shadeX: { value: new THREE.Vector3(1, 0, 0) }, shadeY: { value: new THREE.Vector3(0, 0, 1) }, shadeK: { value: new THREE.Vector3() }, shadeT: { value: 0 } }, made = new Map(), sun = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  // 只擋陽光（月光），室內的燈與天光照舊
  const LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', m => m + ' directLight.color *= shadeLit;');
  return {
    apply(m) {
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, u);
        s.vertexShader = 'varying vec3 vShadeP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vShadeP=(modelMatrix*vec4(transformed,1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + PARS).replace('#include <lights_fragment_begin>', 'float shadeLit=treeShade();\n' + LIGHTS)
          .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse*=mix(1.,shadeLit,.35);');
      }; return m;
    },
    update(T, time, shade) {
      if (!shade) { u.shadeK.value.x = 0; return; }
      if (!made.has(shade)) made.set(shade, shadeTex(shade, low ? 512 : 1024));
      u.shadeMap.value = made.get(shade); u.shadeT.value = time;
      // 以垂直於陽光的平面取影子，太陽越低，窗沿上的影子就拉得越長
      sun.copy(T.sun).normalize(); u.shadeX.value.crossVectors(UP, sun).normalize(); u.shadeY.value.crossVectors(sun, u.shadeX.value);
      // 起霧時陽光變弱，影子跟著淡掉、變模糊
      const k = clamp(T.sunI / 1.5); u.shadeK.value.set(.9 * k * k, .0022 + .003 * clamp(T.mist + T.stars) + .006 * (1 - k), .2 + .4 * shade.cover);
    },
  };
}
