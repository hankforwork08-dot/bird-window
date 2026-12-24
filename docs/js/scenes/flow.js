/** 流動的溪水：波紋、天空與林影反射、淺處透見河床、石邊白沫、急流碎浪。溪流與淺山溪流共用 */
import * as THREE from 'three';
import { wind } from './flora.js';
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

/** course 水流中心線、halfW(k) 半寬、y 水面、foam [[x,z,r]…] 會激起白沫的石頭、rough 0–1 額外的湍急程度、speed 流速 */
export function createFlow({ course, halfW, y, foam = [], edge = .25, rough = 0, speed = 1, tree = 0x3a5228, bed = 0x565a3c }) {
  const kT = new THREE.Color(tree), kB = new THREE.Color(bed), wu = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, tree: { value: new THREE.Color() }, bed: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunD: { value: v3(0, 1, 0) }, t: wind, ro: { value: rough }, sp: { value: speed }, rk: { value: Array.from({ length: 24 }, (_, i) => new THREE.Vector3(...(foam[i] || [99, 99, 0]))) } };
  const p = [], a = [], ix = [], M = 300, L = 12, len = course.getLength(); for (let i = 0; i <= M; i++) { const k = i / M, c = course.getPointAt(k), t = course.getTangentAt(k), w = halfW(k) + edge; for (let j = 0; j <= L; j++) { const v = j / L * 2 - 1; p.push(c.x - t.z * w * v, y, c.z + t.x * w * v); a.push(k * len, v * w, 1 - Math.abs(v)); if (i && j) { const q = i * (L + 1) + j; ix.push(q - L - 2, q - L - 1, q - 1, q - 1, q - L - 1, q); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('fl', new THREE.Float32BufferAttribute(a, 3)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ uniforms: wu, transparent: true, fog: true, side: THREE.DoubleSide, depthWrite: false,
      vertexShader: `attribute vec3 fl; varying vec3 w,f; varying float vFogDepth; void main(){ f=fl; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; vec4 mv=viewMatrix*p; vFogDepth=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 w,f; uniform vec3 zen,hor,tree,bed,sunC,sunD,rk[24]; uniform float t,ro,sp; uniform vec3 fogColor; uniform float fogNear,fogFar; varying float vFogDepth;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y); }
        float H(vec2 p){ return n(p*vec2(1.1,2.6)-vec2(-t*.75,0.))*.55+n(p*vec2(2.6,5.4)-vec2(-t*1.15,t*.12))*.3+n(p*vec2(6.,10.)-vec2(-t*1.7,0.))*.15; }
        void main(){
          vec2 p=vec2(f.x-t*(sp-1.),f.y); float e=.05,a=H(p),dx=(H(p+vec2(e,0.))-a)/e,dy=(H(p+vec2(0.,e))-a)/e;
          float rif=max(smoothstep(.35,.85,n(vec2(p.x*.32+3.,p.y*.25))),ro*smoothstep(.2,.6,n(vec2(p.x*.5+1.,p.y*.4))));           // 急流段
          vec3 N=normalize(vec3(-dx*(.025+.07*rif),1.,-dy*(.025+.07*rif)));
          vec3 v=normalize(w-cameraPosition),r=reflect(v,N); float F=.05+.95*pow(1.-max(dot(-v,N),0.),4.2);
          float ry=r.y+(a-.5)*.07; vec3 sky=mix(hor,zen,clamp(ry*1.7,0.,1.));
          float edge=.27+.1*n(vec2(r.x*7.+w.x*.22,2.)); vec3 refl=mix(tree*(.65+.5*n(vec2(w.x*1.4,ry*22.))),sky,smoothstep(edge-.07,edge+.07,ry));
          float depth=smoothstep(0.,.75,f.z*1.35); vec3 body=mix(bed*1.7,bed,depth);
          vec3 c=mix(body,refl,clamp(F*1.25+.1,0.,1.)); c+=sunC*pow(max(dot(r,sunD),0.),140.)*2.2;
          float fo=0.; for(int i=0;i<24;i++){ vec2 q=w.xz-rk[i].xy; float d=length(q)/max(rk[i].z,.01); fo=max(fo,(1.-smoothstep(1.,1.32,d))*(.45+.55*n(q*9.+vec2(-t*1.2,0.)))*step(.02,rk[i].z)); }
          float fn=n(p*vec2(7.,15.)+vec2(t*1.9,0.)); float white=smoothstep(.45,.85,fn*.75+fo*.55)*fo*(.75+.2*ro)+rif*smoothstep(.7-.16*ro,.92-.1*ro,fn*.6+a*.5)*(.38+.4*ro);
          vec3 lit=mix(hor,vec3(1.),.35); c=mix(c,lit*.92,white);
          float al=max(mix(.25,.8,depth),white); al=mix(al,1.,F*.7); al*=smoothstep(0.,.07,f.z);
          c=mix(c,fogColor,smoothstep(fogNear,fogFar,vFogDepth)); gl_FragColor=vec4(c,al);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` }); const o = new THREE.Mesh(g, m); o.renderOrder = 1; 
  return { mesh: o, update(T) { wu.zen.value.copy(T.zen); wu.hor.value.copy(T.hor); wu.tree.value.copy(T.sky).multiply(kT).multiplyScalar(.8 * T.hemi); wu.bed.value.copy(T.sky).multiply(kB).multiplyScalar(.62 * T.hemi); wu.sunC.value.copy(T.sunCol).multiplyScalar(T.sunI * .4); wu.sunD.value.copy(T.sun).setZ(-Math.abs(T.sun.z) - .5).normalize(); } };
}
