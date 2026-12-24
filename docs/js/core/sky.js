/** 天空：漸層、太陽光暈、流雲、遠山剪影、星星與月亮，一個著色器完成 */
import * as THREE from 'three';
export function createSky() {
  const u = { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, cloud: { value: new THREE.Color() }, hill: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, stars: { value: 0 }, t: { value: 0 }, land: { value: 1 } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: `
      varying vec3 d; uniform vec3 zen,hor,glow,cloud,hill,sun; uniform float stars,t,land;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+17.; a*=.5; } return s; }
      void main(){
        vec3 v=normalize(d); float y=v.y;
        vec3 c=mix(hor,zen,pow(clamp(y*1.7,0.,1.),.62));
        // 發光的太陽放在畫面前方的假方位，讓窗外看得到光暈
        vec3 sd=normalize(vec3(sun.x*1.1,max(sun.y*.55,.12),-1.)); float g=max(dot(v,sd),0.);
        c+=glow*(pow(g,6.)*.3+pow(g,90.)*.35)*(1.-stars*.8);
        if(y>.0){ vec2 p=v.xz/(y+.22)*1.35+vec2(t*.006,0.); float f=fbm(p); float k=smoothstep(.52,.86,f)*smoothstep(.02,.2,y);
          float lit=smoothstep(.0,.3,f-fbm(p+sd.xz*.12)+.12); c=mix(c,mix(cloud*.82,cloud*1.08,lit),k*.8); }
        // 星與月
        vec2 q=v.xy/max(-v.z,.2)*46.; vec2 id=floor(q); float r=h(id); float s=smoothstep(.12,.0,length(fract(q)-.5-(vec2(h(id+3.),h(id+7.))-.5)*.6));
        c+=stars*step(.93,r)*s*(.5+.5*sin(t*1.5+r*90.))*smoothstep(.08,.3,y);
        float md=dot(v,normalize(vec3(-.42,.36,-1.))); c+=stars*(vec3(1.,.95,.82)*smoothstep(.99955,.9997,md)*1.4+vec3(.5,.6,.85)*pow(max(md,0.),160.)*.35);
        // 遠山兩層
        float az=atan(v.x,-v.z); float r1=land*(.055+.075*fbm(vec2(az*3.2+4.,2.))); float r2=land*(.02+.065*fbm(vec2(az*5.4+9.,7.)));
        c=mix(c,mix(hill,hor,.5),smoothstep(.003,-.003,y-r1)); c=mix(c,mix(hill,hor,.18),smoothstep(.003,-.003,y-r2));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), m); mesh.frustumCulled = false; mesh.renderOrder = -1;
  return { mesh, update(T, time, land = 1) { u.land.value = land; u.zen.value.copy(T.zen); u.hor.value.copy(T.hor); u.glow.value.copy(T.glow); u.cloud.value.copy(T.cloud); u.hill.value.copy(T.hill); u.sun.value.copy(T.sun); u.stars.value = T.stars; u.t.value = time; } };
}
