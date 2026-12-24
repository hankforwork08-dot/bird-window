/**
 * 海邊場景：沙洲海岸。由近到遠是草坡 → 礫石灘 → 沙灘 → 潮池 → 一道道往外海延伸的沙洲 → 海面與遠山。
 * 海浪一波波從外海推進，在沙洲外緣碎成白浪，再沖上沙灘、退下，留下泡沫與濕痕（參數集中在 SURF）。
 * 地面取點 gravel 礫石 / sand 沙灘 / mud 泥灘 / shallow 淺水；停棲點 post 漂流木 / rock 堤石 / sill 窗沿
 */
import * as THREE from 'three';
import { seeded, smooth, lerp } from '../core/util.js';
import { WIN } from '../core/window.js';
import { canvasTex, barkMat, Wood, wind, bladeMat, clump, instanced } from './flora.js';
import { bump, terrain, stones, scatterStones, grounds } from './terrain.js';
const V = THREE.Vector3, v3 = (x, y, z) => new V(x, y, z);

/** 海浪：每 period 秒一波、浪距 span 公尺；near / far 為內側與外海的浪高；
 *  浪從 calm[1] 開始變弱，到 calm[0] 完全消失，再往窗邊的水道與沙灘只有平靜的水面 */
const SURF = { period: 6.4, span: 7.5, near: .21, far: .27, calm: [-18, -21.5] };

export function createSeasideScene({ low = false } = {}) {
  const group = new THREE.Group(), R = seeded(31), perches = [], WY = -1.0, EYE = v3(0, 1.62, 0);
  const add = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; group.add(o); return o; };

  /* ---------- 灘地高低：剖面＋起伏＋一條潮溝 ---------- */
  const PROF = [[-1, .5], [-3.4, .42], [-4.5, .33], [-5.7, .215], [-7.6, .095], [-9.2, -.04], [-10.6, -.15], [-12.6, -.15], [-14.2, .05], [-16.8, .06], [-18.6, -.12], [-23, -.4], [-60, -1.2], [-400, -2]];
  const prof = z => { for (let i = 1; i < PROF.length; i++) if (z >= PROF[i][0]) return lerp(PROF[i][1], PROF[i - 1][1], smooth(PROF[i][0], PROF[i - 1][0], z)); return -2; };
  // 往外海延伸的沙洲：[中線折點, 寬, 露出水面的高度]
  const BARS = [[[[13, -13.5], [7.5, -17.5], [1, -21], [-8, -24.5], [-20, -28], [-40, -31]], 1.7, .17], [[[-24, -17], [-13, -20.5], [-6, -30], [4, -35], [18, -38.5], [44, -41]], 2.1, .19], [[[34, -25], [20, -28], [11, -31.5], [6, -41], [-6, -48], [-30, -53]], 2.6, .22]];
  const spit = (x, z) => { let h = -9; for (const [P, w, top] of BARS) { let d = 1e9, e = 0; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], ux = bx - ax, uz = bz - az, k = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))), q = Math.hypot(x - ax - ux * k, z - az - uz * k); if (q < d) { d = q; e = (i - 1 + k) / (P.length - 1); } } const W = w * (.75 + .4 * Math.sin(e * 9 + w * 5)) * Math.min(1, .35 + Math.min(e, 1 - e) * 5); h = Math.max(h, top - .62 * (d / W) ** 2); } return h; };
  const heightAt = (x, z) => { const w = z + Math.sin(x * .33 + 1) * .75 + Math.sin(x * .11) * 1.1, gut = Math.exp(-(((x - 1.6 + Math.sin(z * .55) * 1.1) / .5) ** 2)) * smooth(-5.8, -7.2, z) * .13, pond = .34 * Math.exp(-(((x + 2.6) / 3.1) ** 2) - ((z + 11.7) / 1.5) ** 2) + .3 * Math.exp(-(((x - 6.5) / 3) ** 2) - ((z + 11.4) / 1.4) ** 2); const shore = Math.max(z < -13 ? lerp(prof(w), Math.min(prof(w), -.2), smooth(1.6, 0, Math.abs(x - .6) - 3.4)) : prof(w), z < -11 ? Math.min(spit(x, z), .22) : -9); return WY + shore + (z < -4.8 ? .034 * bump(x * .75, z * .95) * smooth(-4.8, -6, z) : 0) + .008 * bump(x * 3.1, z * 3.7) - gut - pond; };
  const gravelK = (x, z) => smooth(-6.9, -5.7, z + .5 * bump(x * .7, z)) * smooth(-.6, .9, x + .5 * bump(z, x)) * smooth(-3.6, -4.2, z);
  const rel = (x, z) => heightAt(x, z) - WY;

  /* ---------- 地面貼圖：濕沙泥（沙紋、蟹洞、水光）與貝殼礫石 ---------- */
  const sandT = canvasTex(1024, 1024, x => { x.fillStyle = '#a08f76'; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 90; i++) { const y = i * 11.4; x.lineWidth = 2 + R() * 3; for (const [o, c] of [[0, 'rgba(68,56,42,.18)'], [4, 'rgba(226,212,186,.17)']]) { x.strokeStyle = c; x.beginPath(); for (let k = 0; k <= 1024; k += 32) x.lineTo(k, y + o + Math.sin(k / 1024 * 6.283 * 3 + i * .8) * 6 + Math.sin(k / 1024 * 6.283 * 7 + i * 2.1) * 3); x.stroke(); } } for (let i = 0; i < 22000; i++) { x.fillStyle = `rgba(${R() < .5 ? '60,48,36' : '236,224,200'},${.05 + R() * .16})`; x.fillRect(R() * 1024, R() * 1024, 1 + R() * 2, 1 + R() * 2); } for (let i = 0; i < 46; i++) { const X = R() * 1000, Y = R() * 1000; for (let k = 0; k < 16; k++) { x.fillStyle = 'rgba(96,82,64,.55)'; x.beginPath(); x.arc(X + (R() - .5) * 26, Y + (R() - .5) * 26, 1.5 + R() * 1.6, 0, 7); x.fill(); } x.fillStyle = 'rgba(30,24,18,.85)'; x.beginPath(); x.ellipse(X, Y, 3.4, 2.7, 0, 0, 7); x.fill(); } }, true);
  const gravelT = canvasTex(512, 512, x => { x.fillStyle = '#6f675a'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { const r = 3 + Math.pow(R(), 3) * 18, X = R() * 512, Y = R() * 512, t = 92 + R() * 110, w = R() * 20, an = R() * 3, f = .6 + R() * .35; for (const [dx, dy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) { if (X + dx < -30 || X + dx > 542 || Y + dy < -30 || Y + dy > 542) continue; x.fillStyle = 'rgba(28,24,20,.45)'; x.beginPath(); x.ellipse(X + dx + 1.5, Y + dy + 2, r, r * f, an, 0, 7); x.fill(); x.fillStyle = `rgb(${t + w},${t + w * .4},${t - w * .7})`; x.beginPath(); x.ellipse(X + dx, Y + dy, r, r * f, an, 0, 7); x.fill(); } } }, true);
  group.add(terrain({ height: heightAt, texA: sandT, texB: gravelT, low, uvA: .3, uvB: .5, rough: .95, shine: .34, far: 70, look: (x, z, y) => { const h = y - WY, dry = smooth(.05, .2, h), n = .94 + .1 * bump(x * .5, z * .4), g = smooth(.26, .4, h), wet = lerp(.56, 1, dry); const c = [lerp(.98, .96, g) * n * wet, lerp(.95, .93, g) * n * wet, lerp(.9, .78, g) * n * lerp(.56, 1, dry) + (g > .1 ? .16 * g : 0)]; return { b: gravelK(x, z), c }; } }));

  /** 與著色器相同的浪形，讓浮在水上的鳥跟著起伏、站著的鳥知道浪來了 */
  const openAt = (x, z) => smooth(SURF.calm[0], SURF.calm[1], z + Math.sin(x * .3) * .5);
  const swellAt = (x, z) => { const open = openAt(x, z); if (!open) return 0; const f = wind.value / SURF.period - (z + Math.sin(x * .19 + 1.3) * 1.1 + Math.sin(x * .47 + z * .1) * .45) / SURF.span, a = f - Math.floor(f), i = Math.floor(f + .5) % 97; return open * lerp(SURF.near, SURF.far, smooth(-15, -20, z)) * (.86 + .2 * Math.sin(i * 2.4) + .12 * Math.sin(x * .45 + i * 1.7)) * ((a < .5 ? Math.exp(-a * a * lerp(42, 15, smooth(-10.6, -8.2, z))) : Math.exp(-(1 - a) * (1 - a) * 150)) - .22); };

  /* ---------- 水：外海、沙洲間的水道與潮池共用；浪由外海往岸邊推，越淺越透明 ---------- */
  const wu = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, bed: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, foamC: { value: new THREE.Color() }, sunD: { value: v3(0, 1, 0) }, t: wind };
  const SWELL = `
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y); }
        // 浪的相位（整數處為浪峰）、這一波的大小、所在處的浪高
        float phase(vec2 p){ return t/${SURF.period.toFixed(2)}-(p.y+sin(p.x*.19+1.3)*1.1+sin(p.x*.47+p.y*.1)*.45)/${SURF.span.toFixed(2)}; }
        float setK(vec2 p,float f){ float i=mod(floor(f+.5),97.); return .86+.2*sin(i*2.4)+.12*sin(p.x*.45+i*1.7); }
        // 1＝外海有浪，0＝沙洲內側的平靜水域
        float openK(vec2 p){ return 1.-smoothstep(${SURF.calm[1].toFixed(1)},${SURF.calm[0].toFixed(1)},p.y+sin(p.x*.3)*.5); }
        float ampl(vec2 p){ return openK(p)*mix(${SURF.near.toFixed(3)},${SURF.far.toFixed(3)},smoothstep(-15.,-20.,p.y))*mix(1.,.5,smoothstep(-34.,-70.,p.y)); }
        float swell(vec2 p){ float f=phase(p),a=fract(f); float s=smoothstep(-10.6,-8.2,p.y),c=a<.5?exp(-a*a*mix(42.,15.,s)):exp(-(1.-a)*(1.-a)*150.); return ampl(p)*setK(p,f)*(c-.22); }`;
  { const nx = low ? 120 : 190, nz = low ? 190 : 300, p = [], d = [], ix = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const b = j / nz, z = -5 - 19 * b - 170 * b ** 4, u = i / nx * 2 - 1, x = u * (14 - z * 1.25); p.push(x, WY, z); d.push(-rel(x, z)); if (i && j) { const a = j * (nx + 1) + i; ix.push(a - nx - 2, a - nx - 1, a - 1, a - 1, a - nx - 1, a); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('dep', new THREE.Float32BufferAttribute(d, 1)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ uniforms: wu, transparent: true, fog: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
      vertexShader: `attribute float dep; varying vec3 w; varying float dp,vFogDepth; uniform float t; ${SWELL}
        void main(){ dp=dep; vec3 q=position; q.y+=max(swell(q.xz),-dep+.007); vec4 p=modelMatrix*vec4(q,1.); w=p.xyz; vec4 mv=viewMatrix*p; vFogDepth=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 w; varying float dp,vFogDepth; uniform vec3 zen,hor,bed,sunC,sunD,foamC,fogColor; uniform float t,fogNear,fogFar; ${SWELL}
        float H(vec2 p){ return n(p*vec2(1.1,2.2)+vec2(t*.35,t*.3))*.5+n(p*vec2(2.7,5.2)+vec2(-t*.5,t*.45))*.32+n(p*vec2(6.5,12.)+vec2(t*.6,t*.9))*.18; }
        void main(){ vec2 p=w.xz; float A=ampl(p),op=openK(p),sw=swell(p),d=dp+sw,top=dp+A*.86; if(top<0.) discard;
          float far=smoothstep(14.,70.,vFogDepth),amp=mix(.016,.075,smoothstep(.1,.5,dp))*(1.-far*.6),e=.06,a=H(p),dx=(H(p+vec2(e,0.))-a)/e,dy=(H(p+vec2(0.,e))-a)/e;
          float sx=(swell(p+vec2(.12,0.))-sw)/.12,sy=(swell(p+vec2(0.,.12))-sw)/.12;
          vec3 N=normalize(vec3(-dx*amp-sx*1.3,1.,-dy*amp-sy*1.3)),v=normalize(w-cameraPosition),r=reflect(v,N); r.y=abs(r.y); float F=.04+.96*pow(1.-max(dot(-v,N),0.),4.);
          vec3 sky=mix(hor,zen,pow(clamp(r.y*1.7,0.,1.),.62)); float dep=smoothstep(.0,.55,d); vec3 body=mix(bed*1.3,bed*vec3(.42,.86,.98),dep);
          float f=phase(p),age=fract(f),k=setK(p,f),cr=op*(age<.5?exp(-age*age*90.):exp(-(1.-age)*(1.-age)*420.));
          body+=bed*vec3(.3,.75,.7)*cr*smoothstep(.05,.3,d)*(1.-far); // 浪峰透光
          vec3 c=mix(body,sky,clamp(F*1.1+.1,0.,1.)); vec3 s2=normalize(vec3(sunD.x*1.1,max(sunD.y*.55,.12),-1.)); float gl=max(dot(r,s2),0.); c+=sunC*(pow(gl,220.)*3.+pow(gl,26.)*.16);
          // 碎浪：水深不夠時浪峰翻白，後面拖一片越來越稀的泡沫
          float brk=op*(1.-smoothstep(A*2.2,A*4.6+.001,dp))*smoothstep(-.02,.03,d),g1=n(p*vec2(2.2,3.4)+vec2(t*.1,-t*.5)),g2=n(p*vec2(6.,9.)+vec2(-t*.15,-t*.3)),g3=n(p*vec2(15.,20.)-t*.2),lace=smoothstep(.34,.62,g1*.42+g2*.34+g3*.24-age*.24);
          float line=smoothstep(.22,.55,cr*(.7+.5*g2)*smoothstep(.4,.62,k)),trail=exp(-age*2.6)*lace*smoothstep(1.,.93,age)*.95,cap=smoothstep(.8,1.05,cr*(.55+.7*g1))*smoothstep(.95,1.1,k)*(1.-brk)*.7*(1.-far);
          // 水邊：往上沖的泡沫線，退下後慢慢破掉
          float nearK=smoothstep(-10.4,-8.6,p.y),edge=(1.-smoothstep(.006,.03+.03*g2,d))*smoothstep(.16,.42,g2*.5+g3*.5)*mix(1.,exp(-max(0.,age-.3)*4.),nearK),swash=(1.-smoothstep(.03,.17,d))*lace*.95*exp(-age*1.5);
          float wh=clamp(max(max(line*brk,trail*brk),max(cap,max(edge*.85,swash)*op)),0.,1.); c=mix(c,foamC*(.86+.2*g3),wh);
          float al=max(mix(.3,.94,smoothstep(0.,.35,d)),wh); al=mix(al,1.,F*.7)*smoothstep(0.,.012,d);
          float film=(1.-smoothstep(0.,.012,d))*smoothstep(0.,.03,top)*mix(.62,.2,age)*op; c=mix(c,mix(bed*.7,sky,clamp(F*1.4+.08,0.,.8)),film*(1.-wh)); al=max(al,film); // 退潮瞬間的濕痕
          c=mix(c,fogColor,smoothstep(fogNear,fogFar,vFogDepth)*.85); if(al<.01) discard; gl_FragColor=vec4(c,al);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }); const o = new THREE.Mesh(g, m); o.renderOrder = 1; group.add(o); }

  /* ---------- 堤石、礫石、貝殼 ---------- */
  const kit = stones(low, { moss: .18, wetY: WY, color: '#8f8a80' }), list = [], blocks = [];
  const stone = (x, z, s, h, kind) => { const y = heightAt(x, z) - .03; list.push([x, y, z, R() * 6.28, s, h, s * (.75 + R() * .4), .75 + R() * .35]); if (s > .16) blocks.push([v3(x, y + h * .4, z), s * .95]); if (kind) perches.push({ pos: v3(x, y + h * .84, z), dir: null, kind, group: 'r' + perches.length, r: .01 }); };
  for (const q of [[3.5, -5.0, .42, .4, 'rock'], [4.3, -5.6, .5, .46, 'rock'], [2.5, -4.7, .3, .3, 'rock'], [5.4, -6.4, .46, .42, 'rock'], [-3.9, -6.2, .36, .32, 'rock'], [-4.7, -5.4, .5, .46, 'rock'], [3.1, -8.3, .26, .22, 'rock'], [-.6, -9.8, .24, .26, 'rock']]) stone(...q);
  for (let i = 0; i < (low ? 60 : 120); i++) { const x = .4 + R() * 7, z = -4.3 - R() * 2.6; if (gravelK(x, z) < .4) continue; const s = .05 + Math.pow(R(), 3) * .14; stone(x, z, s, s * .7); }
  scatterStones(group, kit, list);
  { const N = low ? 260 : 620, S = instanced(kit.kinds[1].clone(), new THREE.MeshStandardMaterial({ roughness: .6 }), N); for (let i = 0; i < N; i++) { const z = -4.4 - R() * 6, x = (R() * 2 - 1) * (2 - z * .7); if (rel(x, z) < .01) continue; const s = .008 + Math.pow(R(), 3) * .028, l = .6 + R() * .4; S.put(x, heightAt(x, z) + s * .3, z, R() * 6, s, s * .5, s * .8, R() < .5 ? [l, l * .95, l * .86] : [l * .5, l * .46, l * .4]); } S.receiveShadow = true; group.add(S); }

  /* ---------- 漂流木：擱在沙灘與沙洲上，也是海鳥的停棲點 ---------- */
  const wood = new Wood(), log = (pts, r0, r1, at, group = 'drift' + pts[0][0]) => { const c = wood.tube(pts.map(([x, z, h]) => v3(x, heightAt(x, z) + h, z)), r0, r1, 16, 10); for (const k of at) { const q = c.getPointAt(k); perches.push({ pos: q.clone().add(v3(0, r0 + (r1 - r0) * Math.pow(k, .85) - .008, 0)), dir: c.getTangentAt(k), kind: 'post', group, r: .06 }); } for (const k of [.2, .5, .8]) { const q = c.getPointAt(k); blocks.push([q, r0 * 1.5, r0 * 2]); } return c; };
  { const c = log([[-2.0, -5.75, .08], [-1.0, -6.05, .12], [.1, -6.35, .06]], .1, .045, [.12, .5, .8]); wood.tube([c.getPointAt(.3), c.getPointAt(.3).add(v3(.1, .26, -.06)), c.getPointAt(.3).add(v3(.26, .4, -.1))], .03, .01, 5, 6); }
  { const c = log([[4.4, -9.0, .1], [5.3, -9.3, .16], [6.4, -9.2, .5]], .13, .05, [.15, .45, .7]); for (const [k, x, y, z] of [[.75, .2, .3, -.2], [.9, .35, .22, .15], [.55, -.1, .34, -.15]]) { const q = c.getPointAt(k); wood.tube([q, q.clone().add(v3(x * .5, y * .7, z * .5)), q.clone().add(v3(x, y, z))], .035, .01, 6, 6); } }
  log([[-7.4, -15.0, .08], [-6.2, -15.4, .1], [-5.2, -15.3, .05]], .09, .04, [.2, .5, .8]);
  add(wood.build(), barkMat(R, '#8a8074'));

  /* ---------- 潮線：海草、碎木與貝殼堆成的細線；沙丘上匍匐的馬鞍藤 ---------- */
  { const N = low ? 260 : 620, wk = instanced(new THREE.PlaneGeometry(.12, .012).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), N); for (let i = 0; i < N; i++) { const x = -6.5 + R() * 11, z = -6.55 + Math.sin(x * .9) * .22 + Math.sin(x * 2.3) * .08 + (R() + R() - 1) * .2, l = .5 + R() * .5, s = .5 + R() * 1.2; if (gravelK(x, z) > .5) continue; wk.put(x, heightAt(x, z) + .006 + R() * .008, z, R() * 6.28, s, 1, 1 + R(), R() < .3 ? [.42 * l, .36 * l, .22 * l] : [.2 * l, .19 * l, .1 * l]); } wk.receiveShadow = true; group.add(wk); }
  { const lt = canvasTex(128, 128, x => { x.fillStyle = '#5f8f45'; x.beginPath(); x.moveTo(64, 122); x.bezierCurveTo(8, 118, 0, 40, 30, 10); x.quadraticCurveTo(52, 2, 64, 26); x.quadraticCurveTo(76, 2, 98, 10); x.bezierCurveTo(128, 40, 120, 118, 64, 122); x.fill(); x.strokeStyle = 'rgba(215,235,170,.75)'; x.lineWidth = 3; x.beginPath(); x.moveTo(64, 122); x.lineTo(64, 28); x.stroke(); }), ft = canvasTex(64, 64, x => { const l = x.createRadialGradient(32, 32, 2, 32, 32, 31); l.addColorStop(0, '#7c2f7e'); l.addColorStop(.35, '#c06ac0'); l.addColorStop(1, '#dfa3dc'); x.fillStyle = l; x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832, r = 28 + 3 * Math.cos(a * 5); x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.fill(); });
    const pg = new THREE.PlaneGeometry(.1, .1); pg.rotateX(-1.15); const mk = map => new THREE.MeshLambertMaterial({ map, alphaTest: .5, side: THREE.DoubleSide }), N = low ? 240 : 520, L = instanced(pg, mk(lt), N), B = instanced(pg, mk(ft), 40), run = new Wood(); let q = 0;
    for (const [cx, cz, dir] of [[-2.7, -4.2, .9], [-2.5, -4.25, 2.0], [-2.6, -4.3, .3], [1.5, -4.1, 1.1], [1.6, -4.2, 2.3], [1.4, -4.2, .4], [-.6, -4.0, 1.9]]) { let x = cx, z = cz, a = dir; const pts = []; for (let i = 0; i < 7; i++) { pts.push(v3(x, heightAt(x, z) + .012, z)); a += (R() - .5) * .7; x += Math.cos(a) * .24; z -= Math.abs(Math.sin(a)) * .2 - .03; } const c = run.tube(pts, .007, .004, 24, 5); for (let i = 0; i < N / 7 && L.count < N; i++) { const P = c.getPointAt(R()), X = P.x + (R() - .5) * .42, Z = P.z + (R() - .5) * .36, s = .6 + R() * .6, l = .75 + R() * .35; L.put(X, heightAt(X, Z) + .035 + R() * .04, Z, (R() - .5) * 2.4, s, s, s, [l, l, l * .9]); } for (let i = 0; i < 4; i++) { const P = c.getPointAt(R()); B.put(P.x, P.y + .09, P.z, (R() - .5) * 1.4, .85, .85, .85); q++; } } L.castShadow = L.receiveShadow = true; group.add(L, B); add(run.build(), new THREE.MeshLambertMaterial({ color: 0x7a5a3a })); }

  /* ---------- 草澤：堤岸長草與水邊鹽草 ---------- */
  { const m = bladeMat(.3), kinds = [clump(R, 44, .62, .34, '#5c6a34', '#c0b070', 4, .008), clump(R, 30, .42, .26, '#6a7440', '#b8a968', 0, .007)], I = kinds.map(k => { const i = instanced(k, m, 260); i.castShadow = true; i.receiveShadow = true; group.add(i); return i; });
    const put = (x, z, s) => I[R() < .55 ? 0 : 1].put(x, heightAt(x, z) - .03, z, R() * 6.28, s, s * (.8 + R() * .5), s, [.9 + R() * .2, .9 + R() * .15, .9]);
    for (const [cx, cz, n, r] of [[-3.5, -4.6, 14, .8], [-5.2, -6.8, 14, .9], [5.9, -5.2, 12, .8], [7.2, -7.6, 12, 1], [-6.8, -9.2, 12, 1], [-6.2, -16.2, 10, .8], [6.8, -15.4, 14, 1.2], [-7.5, -15.2, 14, 1.4], [2.4, -3.9, 5, .5]]) { for (let i = 0; i < n; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * r; put(cx + Math.cos(a) * q * 1.4, cz + Math.sin(a) * q * .7, .7 + R() * .6); } blocks.push([v3(cx, WY + .35, cz), r * .8, r * .95]); }
    for (let i = 0; i < (low ? 50 : 100); i++) { const z = -2.2 - R() * 1.7, x = (R() * 2 - 1) * 5; if (Math.abs(x + .1) < 1.9 && R() < .8) continue; put(x, z, .5 + R() * .4); } }

  const white = new THREE.Color(0xffffff);
  for (let i = 0; i < 5; i++) perches.push({ pos: v3(-.6 + i * .32, WIN.bottom, -.17), dir: v3(1, 0, 0), kind: 'sill', group: 'sill', r: 0 });

  /* ---------- 給鳥的取點 ---------- */
  const fits = { gravel: (x, z, y) => gravelK(x, z) > .5 && y > WY + .01, sand: (x, z, y) => y > WY + .1 && z < -4.7 && z > -9.5 && gravelK(x, z) < .5, mud: (x, z, y) => y > WY - .012 && z < -6 && z > -17, shallow: (x, z, y) => y < WY - .03 && y > WY - .19 };
  const G = grounds({ eye: EYE, blocks, fits, height: heightAt, home: v3(0, heightAt(0, -7), -7), near: -4.3, depth: 10, spread: [1.0, .5] });
  const deep = (x, z) => rel(x, z) < -.2 && G.free(x, z) && Math.abs(x) < 1.4 - z * .52;
  const point = from => { for (let i = 0; i < 90; i++) { let x, z; if (from) { const a = Math.random() * 6.283, r = .5 + Math.random() * 2; x = from.x + Math.cos(a) * r; z = from.z + Math.sin(a) * r; } else { const s = Math.random() < .75; x = (s ? -2.6 : 6) + (Math.random() - .5) * 5; z = -11.6 + (Math.random() - .5) * 2.4; } if (deep(x, z)) return v3(x, WY, z); } return from ? from.clone() : v3(-2.6, WY, -11.7); };
  return { id: 'seaside', group, perches, ...G, heightAt: (x, z) => heightAt(x, z) + .008, G: WY, cover: [], landKinds: ['gravel', 'sand', 'mud', 'shallow'], land: .3, wetFeet: true, water: { y: WY, point, wave: swellAt, gate: () => point() }, fishAt: () => point(),
    /** 海鷗與魚鷹盤旋的中心 */ sky: v3(0, 3.4, -13),
    update(T, time) { wind.value = time; wu.zen.value.copy(T.zen); wu.hor.value.copy(T.hor); wu.bed.value.copy(T.sky).multiply(new THREE.Color(0x6a6450)).multiplyScalar(.5 * T.hemi); wu.sunC.value.copy(T.sunCol).multiplyScalar(T.sunI * .4); wu.sunD.value.copy(T.sun); wu.foamC.value.copy(T.hor).lerp(white, .85).multiplyScalar(.6 + .3 * Math.min(1.6, T.hemi) * (1 - T.stars * .55)); } };
}
