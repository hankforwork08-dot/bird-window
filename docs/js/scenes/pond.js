/**
 * 公園池塘：深色的水體、真的照出對岸樹影與天空的倒影、順著陽光方向晃動的波光，以及岸邊的濕土、石頭、水草和睡蓮。
 * 自己用一組亂數，加進場景時不會牽動其他植物的位置。
 *   lake：c 中心（y 為水面）、rx/rz 半徑、r(a) 各角度的伸縮
 *
 * 倒影的作法：人一直站在窗邊，倒影幾乎不隨視角改變，所以不必每格重畫。
 * 從「窗邊的眼睛」對水面的鏡像位置往上看，把岸上景物畫成一張圖存著，光線變了才更新；
 * 水面上有鳥時，另外每格只畫那幾隻鳥。
 */
import * as THREE from 'three';
import { seeded } from '../core/util.js';
import { bladeMat, clump, instanced, wind } from './flora.js';
import { stones, scatterStones } from './terrain.js';
const V = THREE.Vector3, TAU = Math.PI * 2, EYE = new V(0, 1.62, 0);

export function createPond({ lake, ground, low = false, seed = 47 }) {
  const group = new THREE.Group(), R = seeded(seed), { c, rx, rz } = lake;
  const at = (a, k, y = ground) => { const r = lake.r(a) * k; return new V(c.x + Math.cos(a) * r * rx, y, c.z + Math.sin(a) * r * rz); };

  /* ---------- 倒影 ---------- */
  // 視野只框住水面看得到的方向（單位是 tan：左右為方位、上下為仰角）
  const box = { l: 9, r: -9, b: 0, t: .8 }; for (let a = 0; a < TAU; a += .1) { const p = at(a, 1), k = (p.x - EYE.x) / (EYE.z - p.z); box.l = Math.min(box.l, k - .05); box.r = Math.max(box.r, k + .05); }
  const target = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
  const land = target(low ? 640 : 1024, low ? 384 : 640), fowl = target(low ? 640 : 1024, low ? 384 : 640), cam = new THREE.PerspectiveCamera(), N = .5;
  cam.position.set(EYE.x, 2 * c.y - EYE.y, EYE.z); cam.updateMatrixWorld(); cam.matrixAutoUpdate = false;
  cam.projectionMatrix.makePerspective(box.l * N, box.r * N, box.t * N, box.b * N, N, 140);
  { // 近平面改成水面，水面以下的東西不會入鏡
    const P = cam.projectionMatrix, e = P.elements, q = new THREE.Vector4(0, 1, 0, cam.position.y - c.y), s = new THREE.Vector4((Math.sign(q.x) + e[8]) / e[0], (Math.sign(q.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); q.multiplyScalar(2 / q.dot(s)); e[2] = q.x; e[6] = q.y; e[10] = q.z + 1; e[14] = q.w; cam.projectionMatrixInverse.copy(P).invert(); }
  let water, stale = true, since = 0, last = null, birdsOn = false; const clear = new THREE.Color();
  /** 只留下 keep 的東西，畫進 rt 後復原 */
  const snap = (r, scene, rt, keep) => {
    const hid = []; for (const o of [...scene.children, ...group.parent.children]) if (o.visible && !o.isLight && o !== group.parent && !keep(o)) { hid.push(o); o.visible = false; } water.visible = false; // 水面自己不入鏡
    const was = r.getRenderTarget(), auto = scene.matrixWorldAutoUpdate, sh = r.shadowMap.needsUpdate, alpha = r.getClearAlpha(); r.getClearColor(clear); scene.matrixWorldAutoUpdate = false; r.shadowMap.needsUpdate = false;
    const fog = scene.fog, was2 = [fog.near, fog.far]; fog.near *= 2; fog.far *= 2.2; // 倒影裡的霧淡一點，湖面才沉得下去
    r.setClearColor(0, 0); r.setRenderTarget(rt); r.clear(); r.render(scene, cam); r.setRenderTarget(was); [fog.near, fog.far] = was2; r.setClearColor(clear, alpha); scene.matrixWorldAutoUpdate = auto; r.shadowMap.needsUpdate = sh; for (const o of hid) o.visible = true; water.visible = true;
  };
  const reflect = (r, scene) => {
    const place = group.parent, ours = new Set(place.children), afloat = o => !ours.has(o) && Math.abs(o.position.y - c.y) < 1 && lake.has(o.position.x, o.position.z);
    if (stale) { stale = false; snap(r, scene, land, o => o.material?.side === THREE.BackSide || ours.has(o)); }
    const on = scene.children.some(o => o.visible && !o.isLight && afloat(o)); if (on || birdsOn) snap(r, scene, fowl, afloat); birdsOn = on;
  };

  /* ---------- 水面 ---------- */
  const col = () => ({ value: new THREE.Color() }), wu = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), deep: col(), shoal: col(), sky: col(), glint: col(), tL: { value: land.texture }, tB: { value: fowl.texture }, t: wind, lane: { value: -.3 }, night: { value: 0 }, eye: { value: cam.position }, box: { value: new THREE.Vector4(box.l, box.b, box.r - box.l, box.t - box.b) }, lk: { value: new THREE.Vector4(c.x, c.z, rx, rz) } };
  const m = new THREE.ShaderMaterial({ uniforms: wu, fog: true,
    vertexShader: 'varying vec3 w; varying float vFogDepth; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; vec4 mv=viewMatrix*p; vFogDepth=-mv.z; gl_Position=projectionMatrix*mv; }',
    fragmentShader: `varying vec3 w; varying float vFogDepth; uniform vec3 deep,shoal,sky,glint,eye,fogColor; uniform vec4 box,lk; uniform sampler2D tL,tB; uniform float t,lane,night,fogNear,fogFar;
      float h(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*p.y*7.13+p.x); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      // 一道波的斜率；波長比一個像素還小時自動淡掉，遠看才不會閃爍
      vec2 wv(vec2 p,vec2 k,float s,float amp,float px){ return k/length(k)*cos(dot(p,k)+t*s)*amp*(1.-smoothstep(.8,2.6,abs(k.y)*px)); }
      vec2 uvOf(vec2 q){ return vec2((q.x-box.x)/box.z,clamp((q.y-box.y)/box.w,.004,.99)); }
      vec3 look(vec2 q){ return texture2D(tL,uvOf(q)).rgb; }
      void main(){
        vec2 p=w.xz; float px=max(fwidth(p.y),.002);
        // 風一陣一陣吹過：有的地方起皺，有的地方平得像鏡子
        float gust=smoothstep(.3,.75,n(p*vec2(.28,.55)+vec2(t*.09,-t*.05))*.7+n(p*vec2(.8,1.7)-vec2(t*.13,t*.04))*.3);
        vec2 q=p+.35*vec2(n(p*.9+t*.11),n(p*.9+9.-t*.09));
        vec2 S=wv(q,vec2(.9,2.6),1.1,.010,px)+wv(q,vec2(-1.5,3.7),-1.35,.010,px)+wv(q,vec2(2.6,6.1),1.9,.012,px)*(.35+gust)+wv(q,vec2(-3.9,9.7),-2.4,.014,px)*(.25+gust)+wv(q,vec2(5.2,15.),3.1,.017,px)*gust+wv(q,vec2(-9.,23.),-3.9,.018,px)*gust+wv(q,vec2(17.,34.),4.8,.016,px)*gust;
        vec3 v=normalize(w-cameraPosition); float ndv=clamp(dot(-v,normalize(vec3(-S.x,1.,-S.y))),.02,1.);
        float F=.02+.98*pow(1.-ndv,5.);
        // 倒影：水波的傾斜會把倒影上下拉長、扯碎
        vec2 d=vec2((w.x-eye.x)/(eye.z-w.z),(w.y-eye.y)/(eye.z-w.z)); vec2 o=vec2(S.x*.25,-S.y*2.); float blur=.006+.03*gust;
        vec3 rf=look(vec2(d.x+o.x,abs(d.y+o.y)))*.4+look(vec2(d.x+o.x*1.3,abs(d.y+o.y+blur)))*.35+look(vec2(d.x+o.x*.7,abs(d.y+o.y+blur*2.4)))*.25;
        // 鳥貼著水面，倒影很矮，只輕輕扭動，不然會散到看不見
        vec4 b1=texture2D(tB,uvOf(d+o*.12)),b2=texture2D(tB,uvOf(d+o*.2+vec2(0.,.0015))); vec4 b=(b1+b2)*.5; rf=rf*(1.-b.a*.9)+b.rgb*.9;
        // 水體：岸邊看得到淺淺的底，往中間很快沉成深色
        vec2 e=(p-lk.xy)/lk.zw; float a=atan(e.y,e.x),k=length(e)/(1.+.12*sin(a*2.+1.)+.07*sin(a*3.)),sh=smoothstep(.8,1.02,k+.05*(n(p*1.6)-.5));
        vec3 body=mix(deep*(.7+.5*n(p*vec2(.35,.7)+t*.03)),shoal,sh*.75);
        vec3 col=mix(body,rf*mix(vec3(.62,.82,.9),vec3(1.),night*.5),clamp(F,0.,.74)*(1.-.3*sh));
        // 起皺的水面朝上，映出一抹天光
        col+=sky*(.05+.95*smoothstep(-.01,.04,-S.y+.3*S.x))*smoothstep(.35,.9,gust)*.16*(1.-sh);
        // 波光：沿著太陽那一側形成一道光路，隨波紋左右搖晃，邊緣散成點點碎光
        float sway=.03*sin(t*.42+p.y*.7)+.018*sin(t*.93+p.y*1.9), ln=(d.x-lane-sway)/.17, path=exp(-ln*ln), need=.016+.03*(1.-path);
        vec2 c2=q+.12*vec2(n(p*3.1+t*.5),n(p*3.1-t*.4)); float face=-S.y+.5*S.x+.016*sin(dot(c2,vec2(3.3,19.))+t*2.7)*sin(dot(c2,vec2(-5.1,8.))-t*1.7);
        float streak=smoothstep(need,need+.02,face)*(.3+.7*n(p*vec2(3.,9.)+vec2(t*.8,-t*.5)));
        vec2 g=p*vec2(7.,2.6)+vec2(sin(t*.5+p.y)*.4,t*.15), id=floor(g), f=fract(g)-.5; float r=h(id), tw=pow(max(0.,sin(t*(1.1+r*1.9)+r*40.)),14.); vec2 j=(vec2(h(id+3.7),h(id+8.1))-.5)*.6;
        float star=smoothstep(.2,.0,length((f-j)*vec2(.8,1.25)))*tw*step(.35,r);
        float shine=streak*(path*1.1+.14)+path*.05*(.5+gust)+star*(path*3.+.3)*(.4+gust);
        col+=glint*shine*(1.-sh*.6);
        col*=1.-.45*smoothstep(.965,1.,k); // 岸邊一線暗影
        col=mix(col,fogColor,smoothstep(fogNear,fogFar,vFogDepth)*.3); gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  { const s = new THREE.Shape(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, r = lake.r(-a); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * rx, Math.sin(a) * r * rz); }
    const g = new THREE.ShapeGeometry(s, 4); g.rotateX(-Math.PI / 2); const o = water = new THREE.Mesh(g, m); o.position.copy(c); o.onBeforeRender = (r, scene, from) => { if (from !== cam) reflect(r, scene); }; group.add(o); }

  /* ---------- 岸：一圈濕土，往外淡進草地 ---------- */
  { const n = 120, p = [], cl = [], ix = [], rows = [[.985, 1, .07], [1.02, 1, .13], [1.06, .75, .2], [1.13, 0, .22]];
    rows.forEach(([k, al, l], j) => { for (let i = 0; i <= n; i++) { const a = i / n * TAU, q = at(a, k + (j > 1 ? .02 * Math.sin(a * 9 + j) + .014 * Math.sin(a * 23) : 0), ground + .034 - j * .006); p.push(q.x, q.y, q.z); cl.push(l, l * .86, l * .55, al); if (i && j) { const b = j * (n + 1) + i, o = b - n - 1; ix.push(o - 1, o, b - 1, b - 1, o, b); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 4)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { g.setIndex(ix.reverse()); g.computeVertexNormals(); }
    const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: .7, depthWrite: false })); o.receiveShadow = true; group.add(o); }

  /* ---------- 石頭：大小成堆，水線附近濕而深 ---------- */
  { const kit = stones(low, { moss: .45, wetY: c.y - .02, color: '#8f8b7f' }), L = []; for (let i = 0; i < 30; i++) { const a = i / 30 * TAU + (R() - .5) * .16, big = .2 + R() * R() * .34, n = 1 + Math.floor(R() * 3.6); for (let k = 0; k < n; k++) { const s = k ? big * (.25 + R() * .35) : big, q = at(a + (k ? (R() - .5) * .12 : 0), k ? .975 + R() * .07 : 1.01); L.push([q.x, ground + s * .12, q.z, R() * 6, s * (1 + R() * .4), s * (.55 + R() * .35), s, .8 + R() * .3]); } } scatterStones(group, kit, L); }

  /* ---------- 水草：香蒲與莎草，長在兩側和對岸，不擋住湖心 ---------- */
  { const stand = (geo, n, spots, lo, hi, tint) => { const I = instanced(geo, bladeMat(.1), n); for (let i = 0; i < n; i++) { const [a, w] = spots[i % spots.length], q = at(a + (R() - .5) * w, .955 + R() * .09), s = lo + R() * (hi - lo); I.put(q.x, ground - .02, q.z, R() * 6, s, s, s, tint); } group.add(I); };
    const far = [[-2.75, .3], [-2.2, .22], [-1.72, .16], [-1.05, .24], [-.42, .26], [2.72, .3], [.12, .16]];
    stand(clump(R, 13, 1.05, .3, '#3c5226', '#8ea552', 0, .017), low ? 34 : 56, far, .6, 1.1, [.9, 1, .85]);
    stand(clump(R, 9, 1.0, .22, '#56602c', '#b3a867', 3, .012), 16, far, .75, 1.1, [.95, .95, .8]);
    stand(clump(R, 14, .34, .2, '#3f5a28', '#86a04c', 0, .012), low ? 40 : 64, [...far, [1.0, .5], [1.75, .5], [2.3, .4], [.6, .4]], .6, 1.15, [.9, 1, .85]); }

  /* ---------- 睡蓮：貼著岸邊幾叢，留出鴨子游的水面 ---------- */
  { const s = new THREE.Shape(); s.moveTo(0, 0); for (let i = 0; i <= 26; i++) { const a = .16 + i / 26 * (TAU - .32); s.lineTo(Math.cos(a), Math.sin(a)); } const pad = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), beds = [[-2.45, .8, 13], [-1.38, .8, 12], [-.72, .8, 11], [1.28, .86, 9], [2.05, .8, 12]];
    const I = instanced(pad, new THREE.MeshStandardMaterial({ roughness: .45 }), 60), petal = new THREE.SphereGeometry(1, 6, 4).scale(.028, .075, .012).translate(0, .06, 0), F = new THREE.InstancedMesh(petal, new THREE.MeshLambertMaterial({ color: 0xffffff }), 160), o = new THREE.Object3D(), k = new THREE.Color(); F.count = 0; F.frustumCulled = false; o.rotation.order = 'YXZ';
    for (const [a, d, n] of beds) { const m0 = at(a, d, c.y), got = []; for (let i = 0, tries = 0; i < n && tries < 200; tries++) { const s = .13 + R() * .13, q = new V(m0.x + (R() - .5) * 2, c.y + .012, m0.z + (R() - .5) * 1.3); if (!lake.has(q.x, q.z, .95) || got.some(g => Math.hypot(g[0] - q.x, g[1] - q.z) < (g[2] + s) * .95)) continue; got.push([q.x, q.z, s]); i++; const l = .75 + R() * .4; I.put(q.x, q.y + R() * .004, q.z, R() * 6, s, 1, s, [.16 * l, .3 * l, .09 * l]); }
      for (const [x, z, r] of got.slice(0, 2)) { const pink = R() < .5; for (const [cnt, tilt, sc] of [[8, 1.05, 1.15], [6, .55, 1]]) for (let i = 0; i < cnt; i++) { o.position.set(x + r * .8, c.y + .02, z); o.rotation.set(tilt, i / cnt * TAU + tilt, 0); o.scale.setScalar(sc * 1.25); o.updateMatrix(); F.setMatrixAt(F.count, o.matrix); F.setColorAt(F.count++, pink ? k.setRGB(.95, .5, .62) : k.setRGB(1, .97, .9)); } } }
    I.receiveShadow = true; group.add(I, F); }

  const light = new THREE.Color();
  return { group,
    update(T, time) {
      light.copy(T.sky).multiplyScalar(T.hemi / 1.5); wu.deep.value.setRGB(.01, .042, .048).multiply(light); wu.shoal.value.setRGB(.13, .13, .055).multiply(light);
      wu.sky.value.copy(T.hor).lerp(T.zen, .35); wu.night.value = T.stars; wu.lane.value = (-.36 + .16 * T.sun.x) * (1 - T.stars) - .4 * T.stars; wu.glint.value.copy(T.sunCol).lerp(light.copy(T.glow), .35).multiplyScalar(T.sunI * .62);
      // 光線有明顯改變、或隔一陣子（雲會走）才重畫倒影；time 變小代表剛重新開始
      const now = [T.hor.r, T.hor.g, T.hor.b, T.zen.b, T.sky.r, T.sky.b, T.sun.x, T.sun.y, T.sunI / 3, T.expo, T.stars], gone = Math.abs(time - since), moved = last ? Math.max(...now.map((x, i) => Math.abs(x - last[i]))) : 1;
      if (moved > .02 && gone > .25 || gone > 15) { stale = true; since = time; last = now; }
    } };
}
