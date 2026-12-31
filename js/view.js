// Görüntü: arazi ve engel ağları, araç modelleri, kamera, toz, kuvvet okları.
'use strict';
// B-spline yükseklik: world.js Terrain.height ile aynı formül
const GL_H = `
uniform highp sampler2D hTex; uniform sampler2D cTex, rTex; uniform vec3 uT; // uT: hücre sayısı, hücre boyu, yarı kenar
vec3 hAt(vec2 p){ vec2 u=clamp((p+uT.z)/uT.y,0.,uT.x), c=clamp(floor(u+.5),1.,uT.x-1.), s=u-c;
 vec3 a=vec3(.5*(.5-s.x)*(.5-s.x),.75-s.x*s.x,.5*(.5+s.x)*(.5+s.x)), b=vec3(.5*(.5-s.y)*(.5-s.y),.75-s.y*s.y,.5*(.5+s.y)*(.5+s.y)), da=vec3(s.x-.5,-2.*s.x,s.x+.5), db=vec3(s.y-.5,-2.*s.y,s.y+.5);
 vec3 o=vec3(0.); ivec2 k=ivec2(c); for(int j=0;j<3;j++){ vec3 h=vec3(texelFetch(hTex,k+ivec2(-1,j-1),0).r,texelFetch(hTex,k+ivec2(0,j-1),0).r,texelFetch(hTex,k+ivec2(1,j-1),0).r); float q=dot(a,h); o+=vec3(q*b[j],dot(da,h)*b[j],q*db[j]); } return vec3(o.x,o.yz/uT.y); }
vec2 rAt(vec2 p){ vec2 q=texture2D(rTex,(p+uT.z)/(2.*uT.z)).rg; return vec2(q.r*.6-.1,q.g); }
`;
// orta halkanın kenarı uzak arazinin iri üçgenlerine oturur; birleşimde aralık kalmaz (224: uzak arazinin bölme sayısı)
const KABA = 'float kaba(vec2 p){ float c=2.*uT.z/224.; vec2 g=(p+uT.z)/c, k=floor(g), f=g-k, o=k*c-uT.z; float b=hAt(o+vec2(0.,c)).x, d=hAt(o+vec2(c,0.)).x; if(f.x+f.y<1.){ float a=hAt(o).x; return a+(d-a)*f.x+(b-a)*f.y; } float e=hAt(o+c).x; return e+(b-e)*(1.-f.x)+(d-e)*(1.-f.y); }\n';
const ONE_N = 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'; // yaprağın iki yüzü aynı ışığı alsın
const GUN = { value: 1 }; // gün ışığı: 1 gündüz, 0'a yakın gece
const AMB = 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.26,.3,.34)*uGun;'; // gölgede gök ışığı
const QUAL = { oto: { n: 'Otomatik', pr: 1.5, sh: 2048, grass: 1 }, dusuk: { n: 'Hızlı', pr: 0.8, sh: 1024, grass: 0 }, orta: { n: 'Dengeli', pr: 1.1, sh: 2048, grass: 0.6 }, yuksek: { n: 'Güzel', pr: 2, sh: 2048, grass: 1 } };
// Lastik: her köşe, fiziğin o yönde ölçtüğü ezilme kadar içeri çekilir; yanak dışa bombelenir
const TYRE_GL = `uniform highp sampler2D dTex; uniform float uA; uniform vec3 uG; varying float vR; // uG: yarıçap, genişlik, jant yarıçapı
float dep(float a,float x){ float t=a*7.6394373, i=floor(t), f=t-i, y=clamp((x/uG.y+.5)*4.-.5,0.,3.), j=floor(y), g=y-j; ivec2 p=ivec2(int(mod(i,48.)),int(j)), q=ivec2(int(mod(i+1.,48.)),int(j)); int j1=min(3,int(j)+1); return mix(mix(texelFetch(dTex,p,0).r,texelFetch(dTex,q,0).r,f),mix(texelFetch(dTex,ivec2(p.x,j1),0).r,texelFetch(dTex,ivec2(q.x,j1),0).r,f),g); }
vec3 tyreP(vec3 v){ float c=cos(uA), s=sin(uA); vec2 q=vec2(v.y*c-v.z*s,v.y*s+v.z*c); float r=length(q), a=atan(q.x,q.y); if(a<0.) a+=6.2831853; float d=min(max(dep(a,v.x),0.),(uG.x-uG.z)*.94), k=clamp((r-uG.z)/(uG.x-uG.z),0.,1.);
 float b=0.; for(int i=-3;i<=3;i++) b+=max(dep(mod(a+float(i)*.13+6.2831853,6.2831853),sign(v.x)*uG.y*.4),0.); b/=7.; float nr=r-d*k; q*=nr/max(r,1e-4); float x=v.x+sign(v.x)*b*.62*sin(3.14159*min(k,.96))*smoothstep(.35,1.,abs(v.x)/(uG.y*.5)); return vec3(x,q); }
`;
// kir: alttan yukarı ve tekerlerin arkasına doğru artan, gürültüyle dağılan sıçrama. uK: renk + miktar, uKb: gövde yarı eni, ön, arka, bel yüksekliği
const KIR_GL = `uniform vec4 uK, uKb; varying vec3 vKp;
float kirM(){ if(uK.a<.01) return 0.; float n=nz3(vKp*5.)*.5+nz3(vKp*17.)*.3+nz3(vKp*48.)*.2, h=vKp.y/uKb.w, d=max(abs(vKp.x)/uKb.x,vKp.z>0.?vKp.z/uKb.y:vKp.z/uKb.z), o=smoothstep(.72,.93,d); return o*smoothstep(-.12,.3,uK.a*1.65-h*.85-.25+(n-.5)*(.9+.5*h))*.93; }
`;
const DMG_GL = `varying float vD; varying vec3 vP;
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float nz3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float crk(vec3 x){ vec3 i=floor(x),f=fract(x); float a=9.,b=9.; for(int k=-1;k<2;k++)for(int j=-1;j<2;j++)for(int m=-1;m<2;m++){ vec3 g=vec3(m,j,k),o=vec3(h3(i+g),h3(i+g+7.3),h3(i+g+3.1)),r=g+o-f; float d=dot(r,r); if(d<a){b=a;a=d;}else if(d<b)b=d; } return 1.-smoothstep(.02,.07,sqrt(b)-sqrt(a)); }
`;
const hook = (m, key, u, f) => { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, u); f(sh); if (sh.fragmentShader.includes('uGun')) { sh.uniforms.uGun = GUN; sh.fragmentShader = 'uniform float uGun;\n' + sh.fragmentShader; } }; m.customProgramCacheKey = () => key; return m; };
const rep = (sh, w, a, b) => { sh[w] = sh[w].replace(`#include <${a}>`, b); };

// Tıpatıp aynı köşeleri birleştirir: görüntü değişmez, köşe gölgelendirici üçte bir ila beşte bir kadar çalışır.
function birlestir(g) {
  if (g.index) return g; const ad = Object.keys(g.attributes), A = ad.map(k => g.attributes[k]), n = A[0].count, F = A.map(a => new Int32Array(a.array.buffer, a.array.byteOffset, a.array.length)), Z = A.map(a => a.itemSize), nA = A.length; if (A.some(a => !(a.array instanceof Float32Array))) return g;
  let cap = 1; while (cap < n * 2) cap <<= 1; const H = new Int32Array(cap).fill(-1), I = new Uint32Array(n), K = new Uint32Array(n); let m = 0;
  for (let i = 0; i < n; i++) {
    let h = 17; for (let a = 0; a < nA; a++) { const f = F[a], z = Z[a]; for (let k = i * z, e = k + z; k < e; k++) h = Math.imul(h ^ f[k], 0x9E3779B1) ^ (h >>> 15); } h = (h ^ (h >>> 13)) & (cap - 1);
    for (;;) { const j = H[h]; if (j < 0) { H[h] = m; K[m] = i; I[i] = m++; break; } const o = K[j]; let ay = true; for (let a = 0; a < nA && ay; a++) { const f = F[a], z = Z[a]; for (let k = 0; k < z; k++) if (f[o * z + k] !== f[i * z + k]) { ay = false; break; } } if (ay) { I[i] = j; break; } h = (h + 1) & (cap - 1); }
  }
  A.forEach((a, q) => { const z = Z[q], P = new Float32Array(m * z); for (let i = 0; i < m; i++) for (let k = 0; k < z; k++) P[i * z + k] = a.array[K[i] * z + k]; g.setAttribute(ad[q], new THREE.BufferAttribute(P, z, a.normalized)); });
  g.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(I) : I, 1)); return g;
}
// Telefonda araba için aynı köşeleri kullanan iki sade üçgen listesi ekler: gölge ve uzaktan bakış. Köşeler ortak olduğundan ezikler ikisine de işler.
function sadelestir(m) {
  const g = m.geometry; if (!g.index || g.index.count < 1500 || g.userData.tam) return; const I = g.index.array, p = g.attributes.position.array, q = g.attributes.normal.array, n = p.length / 3, T = I.length, all = [I];
  const liste = (h, yon) => { const H = new Map(), K = new Uint32Array(n), J = []; for (let i = 0; i < n; i++) { const a = i * 3, r = Math.round; let k = ((r(p[a] / h) + 512) * 1024 + r(p[a + 1] / h) + 512) * 1024 + r(p[a + 2] / h) + 512; if (yon) k = k * 125 + (r(q[a] * 2) + 2) * 25 + (r(q[a + 1] * 2) + 2) * 5 + r(q[a + 2] * 2) + 2; const o = H.get(k); if (o === undefined) { H.set(k, i); K[i] = i; } else K[i] = o; } for (let i = 0; i < T; i += 3) { const a = K[I[i]], b = K[I[i + 1]], c = K[I[i + 2]]; if (a !== b && b !== c && a !== c) J.push(a, b, c); } all.push(J); return J.length; };
  const G = liste(0.035, false), U = liste(0.05, true), A = new I.constructor(T + G + U); let o = 0; for (const x of all) { A.set(x, o); o += x.length; }
  g.setIndex(new THREE.BufferAttribute(A, 1)); const D = g.userData; D.tam = [0, T]; D.uzak = [T + G, U]; g.setDrawRange(0, T);
  m.onBeforeShadow = () => g.setDrawRange(T, G); m.onAfterShadow = () => g.setDrawRange(...(D.uz ? D.uzak : D.tam));
}
// Zemin ağını karolara ayırır; yalnız ekrana giren karolar çizilir. w: kenar, seg: bölme, k: bir sıradaki karo
function karoAg(w, seg, k) {
  const g = new THREE.PlaneGeometry(w, w, seg, seg).rotateX(-Math.PI / 2), I = g.index.array, J = new I.constructor(I.length), q = seg / k; let o = 0;
  for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) for (let y = b * q; y < (b + 1) * q; y++) { const s = (y * seg + a * q) * 6; J.set(I.subarray(s, s + q * 6), o); o += q * 6; }
  g.setIndex(new THREE.BufferAttribute(J, 1)); g.userData = { k, w, n: q * q * 6 }; return g;
}

// Gölge: önce beş nokta okunur, hepsi aynıysa iş biter. Yalnız kenarda 16 noktalı yumuşak geçiş hesaplanır; alanın sınırında gölge kesilmez, solar.
const GOLGE = `vec2 gu=shadowCoord.xy*shadowMapSize/shadowRadius, gt=shadowRadius/shadowMapSize; float gz=shadowCoord.z;
  float g5=texture2DCompare(shadowMap,shadowCoord.xy,gz)+texture2DCompare(shadowMap,shadowCoord.xy+gt*vec2(-1.3,-1.3),gz)+texture2DCompare(shadowMap,shadowCoord.xy+gt*vec2(1.3,-1.3),gz)+texture2DCompare(shadowMap,shadowCoord.xy+gt*vec2(-1.3,1.3),gz)+texture2DCompare(shadowMap,shadowCoord.xy+gt*vec2(1.3,1.3),gz);
  if(g5<.5) shadow=0.; else if(g5<4.5){ vec2 gb=floor(gu-.5), gf=fract(gu-.5); shadow=0.; for(int j=0;j<4;j++){ float wy=j==0?1.-gf.y:j==3?gf.y:1.; for(int i=0;i<4;i++) shadow+=(i==0?1.-gf.x:i==3?gf.x:1.)*wy*texture2DCompare(shadowMap,(gb+vec2(float(i),float(j))-.5)*gt,gz); } shadow/=9.; }
  vec2 gk=abs(shadowCoord.xy-.5); shadow=mix(shadow,1.,smoothstep(.42,.495,max(gk.x,gk.y)));
`;
// aracın altındaki temas gölgesi: gök ışığı kasanın altına az girer
const TEMAS = `uniform vec4 uAr, uAb; float temas(vec2 p){ vec2 d=p-uAr.xy; d=vec2(d.x*uAr.w-d.y*uAr.z,d.x*uAr.z+d.y*uAr.w); vec2 q=max(abs(d)-uAb.xy,0.); return 1.-uAb.z*(1.-smoothstep(0.,.75,length(q))); }
`;
class View {
  constructor(canvas, world) {
    this.world = world; this.cv = canvas; const T = THREE;
    { const C = T.ShaderChunk, k = 'shadowmap_pars_fragment', a = C[k].indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = C[k].indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', a); if (a > 0 && b > a) C[k] = C[k].slice(0, a) + '#if defined( SHADOWMAP_TYPE_PCF )\n' + GOLGE + C[k].slice(b); }
    this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap; this.r.toneMapping = T.ACESFilmicToneMapping; this.r.toneMappingExposure = 0.92;
    this.scale = 1; this.q = 'oto'; this.sc = new T.Scene(); this.sc.fog = new T.Fog(0xb9cfd6, 75, 260);
    this.cam = new T.PerspectiveCamera(55, 1, 0.08, 700);
    const s = this.sun = new T.DirectionalLight(0xffecc8, 3.3); s.castShadow = true; Object.assign(s.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 14, far: 120 }); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.035; s.shadow.radius = 1.5; this.sc.add(s, s.target);
    this.noise(); this.zeminDoku(); this.sky();
    // engeller: üç yönden doku + ince kabartma
    this.mat = hook(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0 }), 'obj', { nTex: { value: this.nTex }, zTex: { value: this.zTex } }, sh => {
      Object.assign(sh.uniforms, this.U); sh.vertexShader = GL_H + 'varying vec3 vW; varying vec3 vWN; varying float vDip;\n' + sh.vertexShader; rep(sh, 'vertexShader', 'begin_vertex', '#include <begin_vertex>\n vW=(modelMatrix*vec4(position,1.)).xyz; vDip=vW.y-hAt(vW.xz).x; vWN=mat3(modelMatrix)*normal;');
      sh.fragmentShader = 'varying vec3 vW; varying vec3 vWN; varying float vDip; uniform sampler2D nTex; uniform highp sampler2DArray zTex;\n' + sh.fragmentShader; rep(sh, 'fragmentShader', 'color_fragment', '#include <color_fragment>\n vec3 bw=pow(abs(normalize(vWN)),vec3(4.)); bw/=bw.x+bw.y+bw.z; float mx=max(vColor.r,max(vColor.g,vColor.b)), kt=mx-min(vColor.r,min(vColor.g,vColor.b))<.3*mx?3.:1.; vec4 nz=texture(zTex,vec3(vW.zy*.42,kt))*bw.x+texture(zTex,vec3(vW.xz*.42,kt))*bw.y+texture(zTex,vec3(vW.xy*.42,kt))*bw.z; float iri=texture2D(nTex,vW.xz*.05+vW.y*.07).b; float duz=smoothstep(.7,.76,min(vColor.r,min(vColor.g,vColor.b))); diffuseColor.rgb*=mix((.38+1.24*nz.b)*(.8+.4*iri),.96+.08*nz.b,duz); diffuseColor.rgb*=mix(.58,1.,smoothstep(-.05,.45,vDip));');
      rep(sh, 'fragmentShader', 'normal_fragment_maps', '#include <normal_fragment_maps>\n { vec2 g=(nz.rg-.5)*1.5*(1.-.95*duz); normal=normalize(normal+mat3(viewMatrix)*(vec3(0.,g.y,g.x)*bw.x+vec3(g.x,0.,g.y)*bw.y+vec3(g.x,g.y,0.)*bw.z)); }');
    });
    this.terr = null; this.stat = null; this.dynM = []; this.gates = []; this.cars = []; this.arrows = []; this.showF = false; this.xray = false;
    for (let i = 0; i < 8; i++) { const a = new T.ArrowHelper(new T.Vector3(0, 1, 0), new T.Vector3(), 1, i % 2 ? 0xffe14a : 0xff4a3c, 0.16, 0.1); a.visible = false; a.line.material.depthTest = a.cone.material.depthTest = false; a.renderOrder = 9; this.sc.add(a); this.arrows.push(a); }
    const ND = this.nd = 260, dg = new T.BufferGeometry(); this.dA = { p: new Float32Array(ND * 3), c: new Float32Array(ND * 4), s: new Float32Array(ND) }; dg.setAttribute('position', new T.BufferAttribute(this.dA.p, 3)); dg.setAttribute('aC', new T.BufferAttribute(this.dA.c, 4)); dg.setAttribute('aS', new T.BufferAttribute(this.dA.s, 1));
    this.dust = new T.Points(dg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uH: { value: 800 }, uGun: GUN }, vertexShader: 'attribute vec4 aC; attribute float aS; uniform float uH; varying vec4 vC; void main(){ vC=aC; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(260.,aS*uH*projectionMatrix[1][1]*.5/-m.z); }', fragmentShader: 'varying vec4 vC; uniform float uGun; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=vC.a>1.?step(d,.8):vC.a*smoothstep(1.,.1,d); if(a<.01)discard; gl_FragColor=vec4(vC.rgb*uGun,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.dust.frustumCulled = false; this.dust.renderOrder = 5; this.dp = Array.from({ length: ND }, () => ({ l: 0, p: [0, 0, 0], v: [0, 0, 0] })); this.di = 0; this.sc.add(this.dust);
    this.sel = new T.Box3Helper(new T.Box3(), 0x1d5fd6); this.sel.visible = false; this.sc.add(this.sel);
    this.ring = new T.Mesh(new T.RingGeometry(0.94, 1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x1d5fd6, depthTest: false, transparent: true })); this.ring.visible = false; this.sc.add(this.ring);
    this.ghost = new T.Group(); this.sc.add(this.ghost); this.ray = new T.Raycaster();
    this.C = { mode: 'takip', yaw: 0, pitch: 0.28, dist: 7, lock: false, zlock: false, fov: 55, soft: 0.35, idle: 9, base: 0, focus: [0, 0, 0], wheel: 1, tilt: 0.5 };
    this.off = [0, 0]; this.setQ('oto'); addEventListener('resize', () => this.resize());
  }
  resize() { const w = innerWidth, h = innerHeight; const pr = Math.min(devicePixelRatio, QUAL[this.q].pr) * this.scale; this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.dust.material.uniforms.uH.value = h * pr; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }

  setQ(q) { this.q = QUAL[q] ? q : 'oto'; const Q = QUAL[this.q]; this.scale = 1; this.ceil = 1; this.ema = 0; this.slow = this.fast = this.onc = this.bos = 0; this.lim = 19.5; const m = this.sun.shadow; if (m.mapSize.x !== Q.sh) { m.mapSize.set(Q.sh, Q.sh); m.map?.dispose(); m.map = null; } if (this.tuft) { this.tuft.count = Math.round(9000 * Q.grass); this.peb.count = Math.round(1800 * Math.max(0.25, Q.grass)); BITKI.kalite(this, Q.grass); } this.resize(); }
  // Görünmeyeni çizme: zemin karoları ve ağaçlar kamera piramidine göre elenir. Yakındaki ağaç kalır, gölgesi ekrana düşebilir.
  ele(p) {
    const T = THREE, c = this.cam, F = this._F ||= new T.Frustum(), M = this._M ||= new T.Matrix4(), S = this._S ||= new T.Sphere(), t = this.world.terrain, U = this.U; if (!this.terr) return; c.updateMatrixWorld(); F.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); const L = F.planes;
    if (this.yA !== t.h || this.yN++ > 40) { let a = 1e9, b = -1e9; const h = t.h; for (let i = 0; i < h.length; i++) { const y = h[i]; if (y < a) a = y; if (y > b) b = y; } this.y0 = a - 1; this.y1 = b + 1; this.yA = h; this.yN = 0; }
    const y0 = this.y0, y1 = this.y1, kutu = (x0, x1, z0, z1) => { for (let i = 0; i < 6; i++) { const n = L[i].normal; if (n.x * (n.x > 0 ? x1 : x0) + n.y * (n.y > 0 ? y1 : y0) + n.z * (n.z > 0 ? z1 : z0) + L[i].constant < 0) return false; } return true; };
    const ag = (m, cx, cz, e, hx, hz, hr) => { if (!m.visible) return; const g = m.geometry, u = g.userData, w = u.w * e / u.k, x0 = cx - u.w * e / 2, z0 = cz - u.w * e / 2, G = g.groups; let j = 0, ac = null; for (let b = 0, i = 0; b < u.k; b++) for (let a = 0; a < u.k; a++, i++) { const x = x0 + a * w, z = z0 + b * w; if ((x > hx - hr && x + w < hx + hr && z > hz - hr && z + w < hz + hr) || !kutu(x, x + w, z, z + w)) { ac = null; continue; } if (ac) ac.count += u.n; else { ac = G[j] ||= { materialIndex: 0 }; ac.start = i * u.n; ac.count = u.n; j++; } } G.length = j; };
    const C = U.uC.value, D = U.uD.value; ag(this.patch, C.x, C.y, 1, 0, 0, 0); ag(this.mid, D.x, D.y, 1, C.x, C.y, 7.6); if (this.mid.visible) ag(this.terr, 0, 0, U.uT.value.z, D.x, D.y, D.z); else ag(this.terr, 0, 0, U.uT.value.z, C.x, C.y, 7.6);
    for (const m of this.trees || []) { const u = m.userData, H = u.hep, V = u.v ||= new Uint8Array(H.length); let fark = u.son === ''; for (let i = 0; i < H.length; i++) { const o = H[i], h = o.h * 1.15; S.center.set(o.x, o.y + h / 2, o.z); S.radius = h * 0.55 + o.w * 0.75; const g = +(Math.hypot(o.x - p[0], o.z - p[2]) < 32 || F.intersectsSphere(S)); if (V[i] !== g) { V[i] = g; fark = true; } } if (!fark) continue; u.son = 1; const B = m.instanceMatrix, A = B.array; let j = 0; u.obs = []; for (let i = 0; i < H.length; i++) if (V[i]) { for (let k = 0; k < 16; k++) A[j * 16 + k] = u.mat[i * 16 + k]; j++; u.obs.push(H[i]); } m.count = j; m.visible = j > 0; B.needsUpdate = true; }
  }
  // kare süresi uzarsa çözünürlüğü düşürür, rahatlarsa yavaşça geri açar
  adapt(ms) {
    if (this.q !== 'oto' || ms > 200) return; this.ema = this.ema ? this.ema * 0.95 + ms * 0.05 : ms; const s = ms / 1000; if (this.lim > 20 && this.ema < 19.5) this.lim = 19.5;
    if (this.ema > this.lim) {
      this.fast = 0; if ((this.slow += s) <= 0.8 || this.scale <= 0.5) return; this.slow = 0;
      // Üç kez küçültmek kareyi hızlandırmadıysa sorun çözünürlük değildir (pil tasarrufu ekranı 30 kareye sabitler): keskinliği geri ver.
      if (this.onc && this.ema > this.onc * 0.94) this.bos++; else { this.bos = 0; this.bas = this.scale; } this.onc = this.ema;
      if (this.bos > 2) { this.scale = this.bas; this.ceil = 1; this.lim = this.ema * 1.25; this.onc = this.bos = 0; } else { this.scale = Math.max(0.5, this.scale * 0.86); this.ceil = this.scale * 1.08; } this.ema = 0; this.resize();
    } else { this.slow = 0; if ((this.fast += s) > 8 && this.scale < 1) { this.scale = Math.min(1, Math.max(this.ceil, this.scale * 1.06)); this.fast = -20; this.onc = this.bos = 0; this.resize(); } }
  }
  noise() { // döşenebilir gürültü: RG kabartma eğimi, B ton
    const N = 256, H = new Float32Array(N * N), R = rng(5); const tot = 1, A = new Float32Array(H.length), B = new Float32Array(H.length);
    const norm = (v, out, amp, offset) => { let sum = 0, sq = 0; for (const x of v) { sum += x; sq += x * x; } const m = sum / v.length, k = amp / Math.sqrt(sq / v.length - m * m); for (let i = 0; i < v.length; i++) out[i] = (offset ?? out[i]) + (v[i] - m) * k; };
    // Sarmalı Gauss, her ölçekte bağımsız beyaz gürültü.
    for (const sigma of [12, 6, 3, 1.5, 0.8]) {
      for (let i = 0; i < A.length; i++) A[i] = R() - 0.5;
      const r = Math.ceil(3 * sigma), w = Float32Array.from({ length: r + 1 }, (_, i) => Math.exp(-0.5 * (i / sigma) ** 2));
      const blur = (src, dst) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let h = src[y * N + x]; for (let j = 1; j <= r; j++) h += w[j] * (src[y * N + ((x + j) & 255)] + src[y * N + ((x - j) & 255)]); dst[x * N + y] = h; } };
      blur(A, B); blur(B, A); norm(A, H, sigma ** 0.65);
    }
    norm(H, H, 0.11345, 0.5);
    const d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = x + y * N, a = H[(x + 1) % N + y * N] - H[(x + N - 1) % N + y * N], b = H[x + (y + 1) % N * N] - H[x + (y + N - 1) % N * N]; d[k * 4] = clamp(128 - a * 260, 0, 255); d[k * 4 + 1] = clamp(128 - b * 260, 0, 255); d[k * 4 + 2] = clamp((H[k] / tot - 0.5) * 420 + 128, 0, 255); d[k * 4 + 3] = R() * 256; }
    const t = this.nTex = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  }
  // zemin ayrıntısı: img/zemin.jpg (araclar/doku.js üretir) → 7 katmanlı doku. RG kabartma, B ton, A renk kayması. Yüklenene kadar düz.
  zeminDoku() {
    const T = THREE, N = 512, K = 7, d = new Uint8Array(N * N * K * 4).fill(128), t = this.zTex = new T.DataArrayTexture(d, N, N, K); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = window.MOB?.on ? 2 : 4; t.needsUpdate = true;
    const i = new Image(); i.onload = () => { try {
      const c = document.createElement('canvas'); c.width = N * 3; c.height = N; const x = c.getContext('2d', { willReadFrequently: true });
      for (let k = 0; k < K; k++) { x.drawImage(i, 0, k * N, N * 3, N, 0, 0, N * 3, N); const p = x.getImageData(0, 0, N * 3, N).data, W = N * 3, g = [260, 340, 300, 330, 300, 260, 260][k] / 255; for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const o = (k * N * N + b * N + a) * 4, h = (u, v) => p[((u & 511) + (v & 511) * W) * 4]; d[o] = clamp(128 - (h(a + 1, b) - h(a - 1, b)) * g, 0, 255); d[o + 1] = clamp(128 - (h(a, b + 1) - h(a, b - 1)) * g, 0, 255); d[o + 2] = p[(a + N + b * W) * 4]; d[o + 3] = p[(a + 2 * N + b * W) * 4]; } }
      t.needsUpdate = true; } catch { } }; i.src = 'img/zemin.jpg?v=43';
  }
  sky() {
    const T = THREE, m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: this.dU = { nTex: { value: this.nTex }, uB: { value: 0 }, uN: { value: 0 } }, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }', fragmentShader: `varying vec3 d; uniform sampler2D nTex; uniform float uB,uN; void main(){ vec3 n=normalize(d); float h=max(n.y,0.); vec3 c=mix(vec3(.50,.64,.69),vec3(.11,.27,.52),pow(h,.55)); float s=max(dot(n,normalize(vec3(34.,52.,-26.))),0.); c+=vec3(1.,.72,.4)*(pow(s,8.)*.16+pow(s,900.)*9.);
      if(n.y>.015){ vec2 p=n.xz/(n.y+.12); float k=texture2D(nTex,p*.055).b*.65+texture2D(nTex,p*.17+.3).b*.35; c=mix(c,vec3(1.,.97,.92)*.95,smoothstep(.55,.8,k)*smoothstep(.015,.2,n.y)*.8); } if(n.y<0.) c=mix(c,mix(vec3(.24,.2,.15),vec3(.50,.64,.69),uB),smoothstep(0.,.12,-n.y)); c*=mix(vec3(1.),vec3(.022,.034,.062),uN); if(uN>.5&&n.y>.02){ vec3 q=floor(n*240.); float r=fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453); c+=step(.9988,r)*(uN-.5)*(.3+fract(r*7919.))*smoothstep(.02,.25,n.y); } gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    const dome = this.dome = new T.Mesh(new T.SphereGeometry(400, 32, 20), m); dome.frustumCulled = false; dome.renderOrder = 4; /* gök en son: yalnız boş kalan pikseller boyanır */ const e = new T.Scene(), d2 = new T.Mesh(new T.SphereGeometry(50, 32, 20), m); e.add(d2); const pm = new T.PMREMGenerator(this.r); this.sc.environment = pm.fromScene(e, 0.03, 0.1, 100).texture; this.sc.environmentIntensity = 0.75; pm.dispose(); this.sc.add(dome);
  }
  // zemin: seyrek uzak ağ + aracın çevresinde 10 cm'lik sık ağ. Yükseklik, renk ve izler ekran kartında okunur
  buildTerrain() {
    const t = this.world.terrain, n = t.n, T = THREE, first = !this.U; for (const k of ['hT', 'cT', 'rT']) this[k]?.dispose();
    this.hT = new T.DataTexture(t.h, n + 1, n + 1, T.RedFormat, T.FloatType); this.hT.needsUpdate = true; const e = t.cell < 1 || t.cell > 1.5 || n > 500 ? 2 : 4; this.cD = new Uint8Array(n * n * e * e * 4); this.cT = new T.DataTexture(this.cD, n * e, n * e); this.cT.colorSpace = T.SRGBColorSpace; this.cT.magFilter = this.cT.minFilter = T.LinearFilter;
    this.rD = new Uint8Array(t.rn * t.rn * 2); for (let i = 0; i < this.rD.length; i += 2) this.rD[i] = 43; this.rT = new T.DataTexture(this.rD, t.rn, t.rn, T.RGFormat); this.rT.magFilter = this.rT.minFilter = T.LinearFilter; this.rT.unpackAlignment = 1; this.rT.needsUpdate = true; t.dirty = [];
    const U = this.U || (this.U = { hTex: {}, cTex: {}, rTex: {}, aTex: { value: null }, nTex: { value: this.nTex }, zTex: { value: this.zTex }, uKv: { value: 0 }, uAr: { value: new T.Vector4(1e6, 0, 0, 1) }, uAb: { value: new T.Vector4() }, uT: { value: new T.Vector3() }, uC: { value: new T.Vector2() }, uD: { value: new T.Vector3() }, edgeRough: {}, uDr: {}, uW: { value: this.wet || 0 } }); U.uDr.value = t.road ? 1 : 0; U.uKv.value = t.road || t.kenar ? 0.1 : Math.min(0.42, t.cell * 0.42); U.hTex.value = this.hT; U.cTex.value = this.cT; U.rTex.value = this.rT; U.uT.value.set(n, t.cell, t.half);
    if (first) {
      const mk = (near, apron = false, mid = false) => hook(new T.MeshStandardMaterial({ roughness: 1, metalness: 0 }), 'ter' + near + apron + mid, U, sh => {
        sh.vertexShader = GL_H + 'uniform vec2 uC; uniform vec3 uD; varying vec2 vP, vS;\n' + (mid ? KABA : '') + sh.vertexShader;
        rep(sh, 'vertexShader', 'beginnormal_vertex', apron ? 'vec2 wp=position.xz; float fadeEdge=smoothstep(0.,15.,max(abs(wp.x),abs(wp.y))-uT.z); vec3 hh=hAt(wp); vec3 objectNormal=normalize(mix(normalize(vec3(-hh.y,1.,-hh.z)),normal,fadeEdge)); vP=wp; vS=vec2(position.y,objectNormal.y); vEdge=vec4(edgeColor,fadeEdge);' : near || mid ? 'vec2 wp=position.xz+' + (mid ? 'uD.xy' : 'uC') + '; vec3 hh=hAt(wp); vec3 objectNormal=normalize(vec3(-hh.y,1.,-hh.z));' + (mid ? 'float qk=smoothstep(26.,29.5,max(abs(position.x),abs(position.z))); if(qk>0.) hh.x=mix(hh.x,kaba(wp),qk);' : '') + ' vP=wp; vS=vec2(hh.x,objectNormal.y);' : 'vec2 wp=position.xz*uT.z; vec3 hh=hAt(wp); vec3 objectNormal=normalize(vec3(-hh.y,1.,-hh.z)); vP=wp; vS=vec2(hh.x,objectNormal.y);');
        rep(sh, 'vertexShader', 'begin_vertex', apron ? 'vec3 transformed=position;' : near || mid ? 'vec3 transformed=vec3(wp.x,hh.x-' + (mid ? '' : 'rAt(wp).x-') + 'step(' + (mid ? '31.9' : '7.95') + ',max(abs(position.x),abs(position.z)))*' + '.12' + ',wp.y);' : 'vec3 transformed=vec3(wp.x,hh.x,wp.y);');
        sh.fragmentShader = 'uniform sampler2D cTex,rTex,nTex,aTex; uniform vec3 uT; uniform vec2 uC; uniform vec3 uD; uniform float uW,uDr,uKv; uniform highp sampler2DArray zTex; varying vec2 vP, vS; float gRo; ' + (near ? TEMAS : '') + 'vec2 rAt(vec2 p){ vec2 q=texture2D(rTex,(p+uT.z)/(2.*uT.z)).rg; return vec2(q.r*.6-.1,q.g); }\n' + sh.fragmentShader;
        rep(sh, 'fragmentShader', 'color_fragment', (near ? '' : 'vec2 ed=abs(vP-uC); if(max(ed.x,ed.y)<7.6) discard;\n' + (mid ? '' : 'ed=abs(vP-uD.xy); if(max(ed.x,ed.y)<uD.z) discard;\n')) + `vec4 nL=texture2D(nTex,mat2(.009,.005,-.006,.011)*vP);
          vec4 nA=texture2D(nTex,mat2(.032,-.019,.016,.027)*vP+.12*(nL.bb-.5)*vec2(1.,-.63)), nB=texture2D(nTex,mat2(.18,.23,-.27,.21)*vP+.11*nA.b);
          vec2 rr=rAt(vP), kv=(nB.rg-.5)*uKv*2.+(nA.rg-.5)*uKv*1.6+(texture2D(nTex,mat2(.93,-.41,.41,.93)*vP).rg-.5)*uKv*1.7; vec4 cc=texture2D(cTex,(vP+kv+uT.z)/(2.*uT.z));
          float distG=length(vViewPosition), fine=1.-smoothstep(14.,60.,distG), A=cc.a, gr=smoothstep(.945,.975,A), sand=smoothstep(.86,.87,A)*(1.-smoothstep(.9,.915,A))*smoothstep(.36,.46,cc.g), soil=smoothstep(.855,.87,A)*(1.-gr)*(1.-sand), tar=smoothstep(.808,.814,A)*(1.-smoothstep(.83,.838,A)), mud=1.-smoothstep(.1,.2,abs(A-.42)), snow=smoothstep(.62,.7,A)*(1.-smoothstep(.808,.814,A)), rock=smoothstep(.83,.838,A)*(1.-smoothstep(.86,.87,A)), ice=1.-smoothstep(.16,.26,A);
          float kt=A>.95?0.:A>.907||A>.865&&cc.g<.41?1.:A>.865?2.:A>.834?3.:A>.811?6.:A>.6?5.:A>.24?4.:5.;
          // aynı doku iki ayrı açı ve ölçekte: yakında ayrıntı, uzakta iri desen; tekrar göze batmaz
          vec4 z1=texture(zTex,vec3(mat2(.39,.13,-.13,.39)*vP,kt)), z2=texture(zTex,vec3(mat2(.071,-.112,.112,.071)*vP+.21*nA.rg,kt)); float ton=(z1.b-.5)*2.*fine+(z2.b-.5)*1.1, kay=mix(z1.a,z2.a,.35);
          float damp=smoothstep(.49,.7,nA.b+.35*(nL.b-.5));
          diffuseColor.rgb=cc.rgb*(1.+(.34-.16*tar)*(nL.b+nA.b-1.)+.12*(nB.b-.5));
          diffuseColor.rgb*=1.+ton*(gr*.85+soil*.62+sand*.5+rock*.75+mud*.6+snow*.2+tar*.55+ice*.12)-soil*.2*damp-mud*.2*damp;
          diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.83,.82,.80),vec3(1.13,.97,.84),kay),gr)*mix(vec3(1.),mix(vec3(.93,.96,1.),vec3(1.05,1.,.93),kay),soil+mud+sand)*mix(vec3(1.),vec3(.88,.92,.78),rock*kay*.7);
          diffuseColor.rgb*=mix(vec3(1.),vec3(1.14,1.03,.76),gr*smoothstep(.40,.64,nL.b*.6+nA.b*.4));
          float rings=abs(abs(length(vP+vec2(12.,36.))-8.3+.55*nA.b)-.73);
          diffuseColor.rgb*=1.-tar*uDr*.18*(1.-smoothstep(.06,.22,rings))*(1.-smoothstep(18.,52.,distG));
          diffuseColor.rgb*=1.-rr.y*.5; gRo=mix(A,A*.72,rr.y); gRo=mix(gRo,.36-.16*damp+.25*z1.b,mud);
          diffuseColor.rgb*=min(texture2D(aTex,(vP+uT.z)/(2.*uT.z)).r*1.109,1.07); ${near ? 'diffuseColor.rgb*=temas(vP);' : ''}
          vec3 rn=abs((vec4(vNormal,0.)*viewMatrix).xyz); float rw=smoothstep(.35,.65,rn.x/max(rn.x+rn.z,.001)); float st=(1.-smoothstep(.62,.8,vS.y))*(1.-sand); if(st>0.){ vec2 wA=vec2(vP.x,vS.x), wB=vec2(vP.y+31.,vS.x); vec4 r1=texture2D(nTex,mat2(.024,.013,-.013,.024)*vec2(vP.x+vP.y*.8,vS.x)), r2=mix(texture2D(nTex,mat2(.082,-.115,.115,.082)*wA+.18*r1.b),texture2D(nTex,mat2(.082,-.115,.115,.082)*wB+.18*r1.b),rw), r3=texture(zTex,vec3(mat2(.3,.09,-.09,.3)*mix(wA,wB,step(.5,rw)),3.)); vec3 rk=mix(vec3(.17,.145,.125),vec3(.42,.375,.32),clamp(r1.b*.75+r2.b*.4,0.,1.))*(.3+.5*r2.b+.95*r3.b); diffuseColor.rgb=mix(diffuseColor.rgb,rk,st*.9); gRo=mix(gRo,.9,st); } if(uW>0.){ float pd=smoothstep(.5,.62,nA.r+(nB.b-.5)*.25+rr.y*.12)*uW; diffuseColor.rgb*=1.-.38*uW-.2*pd; gRo=mix(gRo,.09,max(uW*.45,pd*.95)); }`);
        if (apron) {
          sh.vertexShader = 'attribute vec3 edgeColor; varying vec4 vEdge;\n' + sh.vertexShader;
          sh.fragmentShader = 'varying vec4 vEdge;\n' + sh.fragmentShader.replace('float distG=', 'cc=mix(cc,vec4(vEdge.rgb,edgeRough),vEdge.a); float distG=').replace('uniform float uW,uDr,uKv;', 'uniform float uW,uDr,uKv,edgeRough;');
        }
        rep(sh, 'fragmentShader', 'roughnessmap_fragment', 'float roughnessFactor=gRo;');
        // kuru zemin gökyüzünü yansıtmaz: yansıma dokusu yalnız ıslak ve parlak yerde okunur
        rep(sh, 'fragmentShader', 'lights_fragment_maps', '#if defined(USE_ENVMAP)&&defined(RE_IndirectDiffuse)\n iblIrradiance+=getIBLIrradiance(geometryNormal);\n#endif\n#if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)\n if(material.roughness<.7) radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness); else radiance+=iblIrradiance*.318;\n#endif');
        rep(sh, 'fragmentShader', 'normal_fragment_maps', `{ vec2 b=((z1.rg-.5)*fine+(z2.rg-.5)*.5)*(gr*.9+soil*1.1+sand*.9+rock*1.2+mud*1.+snow*.6+tar*.55+ice*.1)*(1.-rr.y*.4)+(nB.rg-.5)*.3*fine*(1.-tar); ${near ? 'float e=uT.z/1024.; b+=vec2(rAt(vP+vec2(e,0.)).x-rAt(vP-vec2(e,0.)).x,rAt(vP+vec2(0.,e)).x-rAt(vP-vec2(0.,e)).x)/(2.*e);' : ''} normal=normalize(normal+mat3(viewMatrix)*vec3(b.x,0.,b.y)); }`);
      });
      this.terr = new T.Mesh(karoAg(2, 224, 16), [mk(false)]); this.patch = new T.Mesh(karoAg(16, 160, 8), [mk(true)]); this.mid = new T.Mesh(karoAg(64, 128, 16), [mk(false, false, true)]); for (const [m, o] of [[this.patch, 1], [this.mid, 2], [this.terr, 3]]) { m.renderOrder = o; m.receiveShadow = true; m.frustumCulled = false; this.sc.add(m); }
      this.edgeMat = mk(false, true); BITKI.kur(this); this.plants();
    }
    const big = t.half > 100, seg = big ? Math.min(n, 400) : 224; this.mid.visible = big; U.uD.value.z = big ? 30 : 0; // ince arazide aracın çevresine yarım metrelik orta halka if (this.terr.geometry.parameters.widthSegments !== seg) { this.terr.geometry.dispose(); this.terr.geometry = new T.PlaneGeometry(2, 2, seg, seg).rotateX(-Math.PI / 2); }
    this.sc.fog.near = big ? 170 : 75; this.sc.fog.far = big ? 680 : 260; if (big && (this.vista?.half !== t.half || this.vista.uzak !== t.uzak)) { if (this.vista) { this.sc.remove(this.vista); this.vista.children[0].geometry.dispose(); this.vista.children[0].material.dispose(); } this.makeVista(t.half, t.uzak); } if (this.vista) this.vista.visible = big; this.dU.uB.value = 1;
    this.aoS = 0; this.updTerrain(); this.buildBant();
  }
  makeVista(half, uzak) { // büyük haritada dalgalı ova, orman lekeleri ve uzak sıradağlar
    const T = THREE, g = this.vista = Object.assign(new T.Group(), { half, uzak }), nz = noise2(12), ANA = new T.Color(uzak?.renk ?? 0x7f9a4e), DIS = Math.max(600, half * 1.42 + 420), P = [], C = [], I = [], m = 256, k = 26, a = new T.Color(0x7f9a4e), f = new T.Color(0x4d6638), b = new T.Color(0x7d7a74), w = new T.Color(0xe6ebee), c = new T.Color();
    for (let j = 0; j <= k; j++) for (let i = 0; i <= m; i++) { let ek = 0; const t = i / m * 2 * Math.PI, x = Math.sin(t), z = Math.cos(t), sq = (half - 1.5) / Math.max(Math.abs(x), Math.abs(z)), u = j / k, rr = sq + (DIS - sq) * u ** 1.25, X = x * rr, Z = z * rr, rd = 1 - Math.abs(nz(X / 135 + 9, Z / 135) - 0.5) * 2.6, q = nz(X / 26 + 30, Z / 26), far = smooth(half + 110, half + 300, rr) * smooth(DIS + 10, DIS - 80, rr), h = (uzak || ova)(X, Z) - (j ? 0.1 : 0.35) + (ek = far * (uzak ? uzak.ufuk ?? 0.16 : 1) * (8 + 150 * Math.max(0, rd) ** 1.7 * (0.35 + nz(X / 170, Z / 170)) + 13 * q)); P.push(X, h, Z); c.copy(ANA).lerp(f, uzak?.renk ? 0 : smooth(0.5, 0.62, nz(X / 38, Z / 38)) * smooth(0, 0.08, u) * 0.8).lerp(b, uzak ? smooth(20, 45, ek) * 0.8 : smooth(22, 60, h + q * 26)).lerp(w, uzak ? (uzak.kar ? smooth(48, 78, ek + q * 14) : 0) : smooth(82, 118, h + q * 34)); const s = 0.8 + 0.4 * nz(X / 11, Z / 11); C.push(c.r * s, c.g * s, c.b * s); if (i < m && j < k) { const s = j * (m + 1) + i; I.push(s, s + m + 1, s + 1, s + 1, s + m + 1, s + m + 2); } }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('color', new T.Float32BufferAttribute(C, 3)); G.setIndex(I); G.computeVertexNormals(); const M = new T.Mesh(G, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1 })); M.frustumCulled = false; g.add(M); this.sc.add(g);
  }
  plants() { // ot ve çakıl: konumlar aracın çevresinde döner durur, hepsi iki çizim
    const T = THREE, R = rng(77), mk = (geo, N, L, mask, col, key, size) => {
      const g = new T.InstancedBufferGeometry(); g.index = geo.index; g.attributes = { ...geo.attributes }; g.setAttribute('aI', new T.InstancedBufferAttribute(Float32Array.from({ length: N * 4 }, (_, i) => i % 4 < 2 ? R() * L : R()), 4)); g.instanceCount = N;
      const m = hook(new T.MeshLambertMaterial({ side: key === 'ot' ? T.DoubleSide : T.FrontSide }), key, this.U, sh => {
        sh.vertexShader = GL_H + 'uniform vec2 uC; uniform sampler2D nTex; attribute vec4 aI; varying vec3 vK;\n' + sh.vertexShader; rep(sh, 'vertexShader', 'beginnormal_vertex', `vec2 wp=mod(aI.xy-uC,${L}.)+uC-${L / 2}.; wp=mod(aI.xy-uC+${L / 2}.,${L}.)+uC-${L / 2}.; vec3 hh=hAt(wp); vec3 objectNormal=${key === 'ot' ? 'normalize(vec3(-hh.y,1.,-hh.z)+normal*.35)' : 'normal'};`);
        rep(sh, 'vertexShader', 'begin_vertex', `vec4 cc=texture2D(cTex,(wp+uT.z)/(2.*uT.z)); vec2 rr=rAt(wp); float a=aI.z*6.283, k=(${mask})*(.45+.75*aI.w)*(1.-smoothstep(${L * 0.36},${L * 0.49},distance(wp,uC)))*${size}; if(max(abs(wp.x),abs(wp.y))>uT.z)k=0.; vec3 q=position*k; q.y*=1.-rr.y*1.4*${key === 'ot' ? 1 : 0}.; q.y=max(q.y,-.02); vec3 transformed=vec3(wp.x+q.x*cos(a)+q.z*sin(a),hh.x-rr.x+q.y,wp.y-q.x*sin(a)+q.z*cos(a)); vK=cc.rgb*${col};`);
        sh.fragmentShader = 'varying vec3 vK;\n' + sh.fragmentShader; rep(sh, 'fragmentShader', 'emissivemap_fragment', AMB); if (key === 'ot') rep(sh, 'fragmentShader', 'normal_fragment_begin', ONE_N); rep(sh, 'fragmentShader', 'color_fragment', 'diffuseColor.rgb=vK;');
      });
      const q = new T.Mesh(g, m); q.frustumCulled = false; q.receiveShadow = true; this.sc.add(q); return Object.defineProperty(q, 'count', { set(v) { g.instanceCount = v; q.visible = v > 0; } });
    };
    const P = [], N = [], X = []; for (let b = 0; b < 7; b++) { const a = b * 2.4 + R() * 0.7, c = Math.cos(a), s = Math.sin(a), h = 0.08 + R() * 0.13, l = 0.02 + R() * 0.09, r = 0.012 + R() * 0.035, w = 0.0065 + R() * 0.003, o = P.length / 3; for (const [u, y, k] of [[0, 0, 1], [0.35, 0.62, 0.75], [1, 1, 0]]) for (const m of k ? [-1, 1] : [0]) { const q = r + l * u, e = w * k * m; P.push(c * q - s * e, h * y, s * q + c * e); N.push(c * 0.6, 0.5, s * 0.6); } X.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); } const g = new T.BufferGeometry(); g.setIndex(X); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    this.tuft = mk(g, 9000, 32, 'smoothstep(.96,.995,cc.a)*smoothstep(.34,.62,texture2D(nTex,wp*.021).b)*1.25', 'mix(vec3(.72,.74,.6),vec3(1.32,1.12,.78),aI.w)*(.5+position.y*3.6)', 'ot', '1.'); const st = new T.IcosahedronGeometry(0.026, 1); this.peb = mk(st, 1800, 30, '1.-smoothstep(.015,.03,abs(cc.a-.93))', '(.6+.6*aI.w)*vec3(.9,.95,1.05)', 'cakil', '(aI.w>.85?1.7:.7)');
    this.setQ(this.q);
  }
  updTerrain(x0 = 0, z0 = 0, x1 = Infinity, z1 = Infinity) {
    const t = this.world.terrain, n = t.n, d = this.cD, rough = [0.93, 1, 0.88, 0.42, 0.8, 0.12, 0.85, 0.82], nz = noise2(64);
    // Renk alanı hücreden sıktır. Her noktada çevredeki 3x3 hücre ikinci dereceden ağırlıkla toplanır; sınırlar kare değil kıvrımlı olur.
    const e = t.cell < 1 || t.cell > 1.5 || n > 500 ? 2 : 4, W = new Float32Array(8), one = this.one = this.one?.length === n * n ? this.one : new Uint8Array(n * n);
    for (let j = Math.max(1, z0 - 6); j < Math.min(n - 1, z1 + 7); j++) for (let i = Math.max(1, x0 - 6); i < Math.min(n - 1, x1 + 7); i++) { const k = i + j * n, q = t.s[k]; one[k] = +(t.s[k - 1] === q && t.s[k + 1] === q && t.s[k - n] === q && t.s[k + n] === q && t.s[k - n - 1] === q && t.s[k - n + 1] === q && t.s[k + n - 1] === q && t.s[k + n + 1] === q); }
    // çukur dipleri koyu, taş ve tümsek tepeleri açık: tekerin nereye basacağı uzaktan okunur
    const N = n + 1, hg = t.h, o = t.cell < 1 ? 2 : 1, cv = this.cv = this.cv?.length === N * N ? this.cv : new Float32Array(N * N); for (let j = Math.max(o, z0 - 3); j < Math.min(N - o, z1 + 4); j++) for (let i = Math.max(o, x0 - 3); i < Math.min(N - o, x1 + 4); i++) { const k = i + j * N; cv[k] = clamp(hg[k] - (hg[k - o] + hg[k + o] + hg[k - o * N] + hg[k + o * N]) / 4, -0.34, 0.16); }
    // Yumuşak zeminlerde sınır hücreyi izlemez: bakılan nokta gürültüyle kaydırılır, çevredeki 5x5 göz düzgün azalan ağırlıkla toplanır. Asfaltın kenarı yerinde kalır.
    const S5 = t.sf || t.s, m5 = t.sf ? 2 * n : n, e5 = t.sf ? 1 : e, c5 = t.sf ? t.cell / 2 : t.cell, kay = Math.min(0.75, 0.55 / c5), duz = Math.min(1.1, 0.75 / c5);
    const organik = (i, j) => {
      const x = (i + 0.5) / e5 - 0.5, z = (j + 0.5) / e5 - 0.5, X = x * c5, Z = z * c5, u = x + ((nz(X * .9 + 3, Z * .9) - .5) * 1.5 + (nz(X * 2.7, Z * 2.7 + 9) - .5) * .7) * kay, v = z + ((nz(X * .9 + 40, Z * .9 + 7) - .5) * 1.5 + (nz(X * 2.7 + 21, Z * 2.7) - .5) * .7) * kay, a = clamp(Math.round(u), 2, m5 - 3), b = clamp(Math.round(v), 2, m5 - 3), R2 = (1.35 + duz * .6) ** 2; W.fill(0);
      for (let q = -2; q < 3; q++) for (let p = -2; p < 3; p++) { const o = S5[a + p + (b + q) * m5]; if (o === 7) return -1; const g = 1 - ((a + p - u) ** 2 + (b + q - v) ** 2) / R2; if (g > 0) W[o] += g * g; }
      let s = 0; for (let h = 1; h < 8; h++) if (W[h] > W[s]) s = h; let q = s ? 0 : 1, T = 0; for (let h = 0; h < 8; h++) { T += W[h]; if (h !== s && W[h] > W[q]) q = h; } if (!W[q]) return [s, s, 0]; return [s, q, smooth(-.13, .13, (W[q] - W[s]) / T)];
    };
    const o9 = (a, b) => { if (a < 3 || b < 3 || a > n - 4 || b > n - 4) return false; const q = t.s[a + b * n]; for (let y = -2; y < 3; y += 2) for (let x = -2; x < 3; x += 2) { const k = a + x + (b + y) * n; if (!one[k] || t.s[k] !== q) return false; } return true; };
    for (let j = Math.max(0, (z0 - 3) * e); j < Math.min(n, z1 + 4) * e; j++) for (let i = Math.max(0, (x0 - 3) * e); i < Math.min(n, x1 + 4) * e; i++) {
      const ci = clamp(Math.floor(i / e), 1, n - 2), cj = clamp(Math.floor(j / e), 1, n - 2), l = (i + j * e * n) * 4; let s = t.s[ci + cj * n], q = s, f = 0, og = -1;
      if (!t.road && !t.kenar && (t.sf || !o9(ci, cj)) && (og = organik(i, j)) !== -1) [s, q, f] = og;
      else if (t.sf) { // sık boya: çevredeki 3x3 gözün ağırlığı, düzgün ince kenar
        const S = t.sf, m = 2 * n, a = clamp(i, 1, m - 2), b = clamp(j, 1, m - 2), k = a + b * m; s = q = S[k];
        if (S[k - 1] !== s || S[k + 1] !== s || S[k - m] !== s || S[k + m] !== s || S[k - m - 1] !== s || S[k - m + 1] !== s || S[k + m - 1] !== s || S[k + m + 1] !== s) { W.fill(0); for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) W[S[k + x + y * m]] += (x ? 1 : 2) * (y ? 1 : 2); s = 0; for (let h = 1; h < 8; h++) if (W[h] > W[s]) s = h; q = s ? 0 : 1; for (let h = 0; h < 8; h++) if (h !== s && W[h] > W[q]) q = h; f = W[q] / (W[s] + W[q]); }
      } else if (!one[ci + cj * n]) {
        const x = (i + 0.5) / e - 0.5, z = (j + 0.5) / e - 0.5, u = clamp(x - ci, -0.5, 0.5), v = clamp(z - cj, -0.5, 0.5); W.fill(0);
        for (let b = -1; b < 2; b++) { const wb = b ? 0.5 * (0.5 + b * v) ** 2 : 0.75 - v * v; for (let a = -1; a < 2; a++) W[t.s[ci + a + (cj + b) * n]] += wb * (a ? 0.5 * (0.5 + a * u) ** 2 : 0.75 - u * u); }
        s = 0; for (let h = 1; h < 8; h++) if (W[h] > W[s]) s = h; q = s ? 0 : 1; for (let h = 0; h < 8; h++) if (h !== s && W[h] > W[q]) q = h; if (!W[q]) q = s;
        const tar = q === 7 || s === 7, jitter = tar ? 0 : (nz((x * .71 + z * .37) * t.cell * 1.3, (z * .71 - x * .37) * t.cell * 1.3) - .5) * .5, r = t.road;
        f = q === s ? 0 : smooth(-.2, .2, W[q] - W[s] + (s < q ? jitter : -jitter));
        if (r) { const a = clamp(Math.floor(x), 0, n - 2), b = clamp(Math.floor(z), 0, n - 2), k = a + n * b, u = clamp(x - a, 0, 1), v = clamp(z - b, 0, 1); if ([k, k + 1, k + n, k + n + 1].every(h => t.s[h] === (r[h] < 6 ? 7 : r[h] < 7.6 ? 0 : 1))) { const m = (r[k] + (r[k + 1] - r[k]) * u) * (1 - v) + (r[k + n] + (r[k + n + 1] - r[k + n]) * u) * v; s = tar ? 7 : 0; q = tar ? 0 : 1; f = tar ? smooth(5.94, 6.06, m) : smooth(7.44, 7.76, m + jitter * .6); } }
      }
      if (t.kenar) { const a = clamp((i + 0.5) / e, 0, n - 0.001), b = clamp((j + 0.5) / e, 0, n - 0.001), N1 = n + 1, k = (a | 0) + (b | 0) * N1, u = a % 1, v = b % 1, K = t.kenar, D = (K[k] + (K[k + 1] - K[k]) * u) * (1 - v) + (K[k + N1] + (K[k + N1 + 1] - K[k + N1]) * u) * v, w = t.cell / e, ic = t.ic[k]; if (Math.abs(D) < 2 * t.cell && ic === 7) { const dis = q === 7 ? s : q, d2 = dis === 7 ? 1 : dis, y = smooth(-w, w, D); if (y < 0.5) { s = 7; q = d2; f = y; } else { s = d2; q = 7; f = 1 - y; } } }
      const h = SURF[s].col, g = SURF[q].col, px = (i + 0.5) / e, pz = (j + 0.5) / e, pi = Math.floor(px), pj = Math.floor(pz), pu = px - pi, pk = pi + pj * N, ca = (cv[pk] + (cv[pk + 1] - cv[pk]) * pu) * (1 - pz + pj) + (cv[pk + N] + (cv[pk + N + 1] - cv[pk + N]) * pu) * (pz - pj), sh = s === 7 ? 1 : 1 + ca * 1.25; for (let c = 0; c < 3; c++) { const shift = 16 - 8 * c; d[l + c] = Math.min(255, ((h >> shift & 255) * (1 - f) + (g >> shift & 255) * f) * sh + .5); } d[l + 3] = (rough[s] * (1 - f) + rough[q] * f) * 255;
    }
    this.hT.needsUpdate = this.cT.needsUpdate = true; if (this.aoS !== 0) this.aoS = 0.35; if (this.bant && x1 < Infinity) this.bantY();
    if (t.half <= 100 && (x0 <= 1 || z0 <= 1 || x1 >= n - 2 || z1 >= n - 2)) this.skirt(t, rough);
    if (this.apron) this.apron.visible = t.half <= 100;
  }
  // yarış pisti kaplaması: arazinin hemen üstünde, kenar çizgileri keskin asfalt şerit
  buildBant() {
    if (this.bant) { this.sc.remove(this.bant); for (const m of this.bant.children) m.geometry.dispose(); this.bant = null; } const B = this.world.bant; if (!B || !this.world.terrain.kenar && !B) return; const T = THREE, g = this.bant = new T.Group();
    if (!this.asf) { const c = document.createElement('canvas'), W = c.width = 512, H = c.height = 512, x = c.getContext('2d'), R = rng(5), D = x.createImageData(W, H); for (let i = 0; i < W * H; i++) { const u = i % W / W, r = Math.abs(u - 0.5), v = 88 + (R() - 0.5) * 26 - 9 * Math.exp(-(((r - 0.13) / 0.07) ** 2)); D.data.set([v, v * 1.015, v * 1.05, 255], i * 4); } x.putImageData(D, 0, 0); for (const [a, b] of [[0.026, 0.014], [0.96, 0.014]]) { x.fillStyle = '#e9ebec'; x.fillRect(a * W, 0, b * W, H); } const t = this.asf = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapT = T.RepeatWrapping; t.anisotropy = Math.min(8, this.r.capabilities.getMaxAnisotropy()); this.asfM = new T.MeshStandardMaterial({ map: t, roughness: 0.86, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); this.cizM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); }
    const ekle = (P, I, m, y, U, C) => { const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(new Float32Array(P.length), 3)); if (U) G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); if (C) G.setAttribute('color', new T.Float32BufferAttribute(C, 3)); G.setIndex(I); const M = new T.Mesh(G, m); M.userData.y = y; M.receiveShadow = true; g.add(M); };
    for (const b of B) if (b.kerb) { // kırmızı beyaz şerit: uçlarda incelir, renkler keskin değişir
      const n = b.P.length, P = [], C = [], I = [], Y = [], yan = i => { const a = b.P[Math.max(0, i - 1)], c = b.P[Math.min(n - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; }, nk = i => { const p = b.P[i], q = yan(i), k = Math.min(1, 0.12 + Math.min(i, n - 1 - i) / 7), w = b.w * k; return [-1, -0.6, 0.6, 1].map((u, j) => [p[0] + q[0] * w * u, p[1] + q[1] * w * u, j % 3 ? 0.03 * k : 0]); };
      for (let i = 0; i < n - 1; i++) { const A = nk(i), Z = nk(i + 1), c = (i >> 1) % 2 ? [0.8, 0.8, 0.78] : [0.52, 0.035, 0.03], o = P.length / 3; for (const R of [A, Z]) for (const [x, z, y] of R) { P.push(x, 0, z); C.push(...c); Y.push(y); } for (let a = 0; a < 3; a++) I.push(o + a, o + a + 4, o + a + 1, o + a + 1, o + a + 4, o + a + 5); }
      ekle(P, I, this.kerbM ||= new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), b.y, null, C); g.children[g.children.length - 1].userData.dy = Y;
    } else {
      const n = b.P.length, K = 100, at = i => b.P[b.kapali ? (i + n) % n : clamp(i, 0, n - 1)], yan = i => { const a = at(i - 1), c = at(i + 1), l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; }, son = b.kapali ? n : n - 1;
      for (let k = 0; k < son; k += K) { const P = [], U = [], I = [], m = Math.min(K, son - k); for (let i = 0; i <= m; i++) { const p = at(k + i), q = yan(k + i); for (let a = 0; a < 7; a++) { const u = a / 6; P.push(p[0] + q[0] * b.w * (1 - 2 * u), 0, p[1] + q[1] * b.w * (1 - 2 * u)); U.push(u, (k + i) / 3); if (i < m && a < 6) { const s = i * 7 + a; I.push(s, s + 1, s + 7, s + 1, s + 8, s + 7); } } } ekle(P, I, this.asfM, b.y, U); }
      if (b.finis != null) { // damalı çizgi ve başlangıç kutuları
        const P = [], C = [], I = [], p = at(b.finis), q = yan(b.finis), f = [-q[1], q[0]], dort = (a0, a1, s0, s1, v) => { const o = P.length / 3; for (const [a, s] of [[a0, s0], [a1, s0], [a1, s1], [a0, s1]]) { P.push(p[0] + q[0] * a + f[0] * s, 0, p[1] + q[1] * a + f[1] * s); C.push(v, v, v); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
        for (let i = 0; i < 26; i++) for (let j = 0; j < 2; j++) dort(-6.5 + i / 2, -6 + i / 2, j / 2, j / 2 + 0.5, (i + j) % 2 ? 0.82 : 0.02);
        for (let i = 0; i < 20; i++) { const s = -8 - i * 8, a = i % 2 ? -3 : 3; dort(a - 1.3, a + 1.3, s, s + 0.15, 0.8); dort(a - 1.3, a - 1.15, s - 0.8, s, 0.8); dort(a + 1.15, a + 1.3, s - 0.8, s, 0.8); } ekle(P, I, this.cizM, b.y + 0.012, null, C); }
    }
    this.sc.add(g); this.bantY();
  }
  bantY() { const t = this.world.terrain, o = [0, 0, 0]; for (const m of this.bant.children) { const p = m.geometry.attributes.position, q = m.geometry.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, t.height(x, z) + m.userData.y + (m.userData.dy ? m.userData.dy[i] : 0)); t.normal(x, z, o); q.setXYZ(i, ...o); } p.needsUpdate = q.needsUpdate = true; m.geometry.computeBoundingSphere(); } }
  skirt(t, rough) {
    const T = THREE, m = 224, P = [], C = [], I = [], nz = noise2(46), c = new T.Color(), count = new Uint32Array(8);
    for (const s of t.s) count[s]++;
    const id = count.indexOf(Math.max(...count)), base = new T.Color(SURF[id].col); this.U.edgeRough.value = rough[id];
    for (let side = 0; side < 4; side++) for (let i = 0; i <= m; i++) {
      const u = i * 2 / m - 1, x = [u, 1, -u, -1][side], z = [-1, u, 1, -u][side], h = t.height(x * t.half, z * t.half), a = clamp(Math.floor((1 + x) * t.n / 2), 0, t.n - 1), b = clamp(Math.floor((1 + z) * t.n / 2), 0, t.n - 1);
      for (let j = 0; j <= 10; j++) { const r = j * j * 3, X = x * (t.half + r), Z = z * (t.half + r), k = P.length / 3, f = smooth(0, 36, r);
        P.push(X, h * (1 - f) + f * (nz(X / 44, Z / 44) * 19 - 8), Z); c.setHex(SURF[t.s[a + b * t.n]].col).lerp(base, smooth(0, 15, r)).multiplyScalar(.86 + .26 * nz(X / 15, Z / 15)); C.push(c.r, c.g, c.b);
        if (i && j) I.push(k - 12, k, k - 11, k - 12, k - 1, k);
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('edgeColor', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    if (this.apron) { this.apron.geometry.dispose(); this.apron.geometry = g; } else this.sc.add(this.apron = new T.Mesh(g, this.edgeMat));
    this.apron.receiveShadow = true;
  }
  flushRuts(dt = 0) { // yalnızca değişen dikdörtgeni gönder
    const t = this.world.terrain; if (dt) { let v = 0; for (const c of this.cars) v = Math.max(v, Math.hypot(c.v.v[0], c.v.v[2])); for (const q of t.izYasla(v * dt)) this.izGonder([q]); } const D = t.dirty; t.dirty = []; if (D.length) this.izGonder(D);
  }
  izGonder(D) {
    const t = this.world.terrain; let [a, b, c, d] = [1e9, 1e9, 0, 0]; for (const q of D) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[2]); d = Math.max(d, q[3]); } const n = t.rn, w = c - a, h = d - b; if (w <= 0 || h <= 0) return;
    for (let j = b; j < d; j++) for (let i = a; i < c; i++) { const k = i + j * n; this.rD[k * 2] = clamp((t.rut[k] + 0.1) / 0.6 * 255 + 0.5, 0, 255); this.rD[k * 2 + 1] = t.trk[k]; }
    const gl = this.r.getContext(), tx = this.r.properties.get(this.rT).__webglTexture; if (!tx || w * h > 600000) { this.rT.needsUpdate = true; return; }
    this.r.state.activeTexture(gl.TEXTURE0); this.r.state.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, n); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, a); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, b); gl.texSubImage2D(gl.TEXTURE_2D, 0, a, b, w, h, gl.RG, gl.UNSIGNED_BYTE, this.rD); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); this.r.state.unbindTexture();
  }
  // yüzleri birleştirir; geniş açılı kenarlar yumuşak, keskin kenarlar sert gölgelenir
  partGeo(polys, col, O = { P: [], C: [], N: [] }, M = null, tag = null, ob = null, crease = 0.72) {
    const c = new THREE.Color(col), v = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), key = p => Math.round(p[0] * 500) + ',' + Math.round(p[1] * 500) + ',' + Math.round(p[2] * 500), map = new Map();
    for (const f of polys) { if (!f.n) { A.set(...f.v[1]).sub(v.set(...f.v[0])); B.set(...f.v[2]).sub(v); A.cross(B).normalize(); f.n = A.toArray(); } for (const p of f.v) { const k = key(p); map.has(k) ? map.get(k).push(f.n) : map.set(k, [f.n]); } }
    const R = M && new THREE.Matrix3().setFromMatrix4(M);
    for (const f of polys) { const nn = f.v.map(p => { let x = 0, y = 0, z = 0; for (const n of map.get(key(p))) if (n[0] * f.n[0] + n[1] * f.n[1] + n[2] * f.n[2] > crease) { x += n[0]; y += n[1]; z += n[2]; } return [x, y, z]; }); for (let i = 1; i < f.v.length - 1; i++) { for (const w of [0, i, i + 1]) { v.set(...f.v[w]); if (M) v.applyMatrix4(M); O.P.push(v.x, v.y, v.z); v.set(...nn[w]); if (R) v.applyMatrix3(R); v.normalize(); O.N.push(v.x, v.y, v.z); O.C.push(c.r, c.g, c.b); } tag && tag.push(ob); } }
    return O;
  }
  geo(O) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(O.P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(O.C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(O.N, 3)); return g; }
  addG(O, g, col, M) { // three geometrisini kendi normalleriyle ekle
    if (M) g.applyMatrix4(M); const q = g.index ? g.toNonIndexed() : g, c = new THREE.Color(col); for (const x of q.attributes.position.array) O.P.push(x); for (const x of q.attributes.normal.array) O.N.push(x); for (let i = 0; i < q.attributes.position.count; i++) O.C.push(c.r, c.g, c.b); return O;
  }
  treeGeo(kind) { // birim boyda ağaç: 0-1 çam, 2 yapraklı
    const T = THREE, O = { P: [], C: [], N: [] }, R = rng(kind * 9 + 4), tri = (a, b, c, n, col) => { O.P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { O.N.push(...n); O.C.push(col.r, col.g, col.b); } }; if (kind < 3) this.addG(O, new T.CylinderGeometry(0.012, 0.036, 0.96, 8).translate(0, 0.46, 0), 0x5a4030);
    if (kind === 3) { for (let i = 0; i < 420; i++) { const a = R() * 6.283, u = R(), q = Math.sqrt(1 - u * u), rr = 0.62 + R() * 0.32, n = [Math.cos(a) * q, u + 0.25, Math.sin(a) * q], p = [n[0] * 0.48 * rr, 0.1 + u * 0.74 * rr, n[2] * 0.48 * rr], col = new T.Color([0x55753a, 0x678542, 0x4b6a37][i % 3]).multiplyScalar(0.6 + u * 0.4 + R() * 0.2), d = () => [p[0] + (R() - 0.5) * 0.15, Math.max(0, p[1] + (R() - 0.5) * 0.17), p[2] + (R() - 0.5) * 0.15]; tri(d(), d(), d(), n, col); } return birlestir(this.geo(O)); }
   
    if (kind < 2) for (let k = 0; k < 13; k++) { const y = 0.17 + k * 0.063, r = 0.5 * Math.pow(1 - (y - 0.12) / 0.93, 0.8) * (0.86 + R() * 0.2), m = 9; for (let b = 0; b < m; b++) { const a = (b + R() * 0.7) / m * 6.283 + k, c = Math.cos(a), s = Math.sin(a), l = r * (0.8 + R() * 0.3), w = l * 0.32, dy = 0.07 + 0.05 * R(), col = new T.Color([0x2f5637, 0x3f6540][kind]).multiplyScalar(0.75 + R() * 0.6), mid = [c * l * 0.55, y - dy * 0.25, s * l * 0.55], tip = [c * l, y - dy, s * l], n = [c * 0.5, 0.8, s * 0.5]; tri([0, y + 0.035, 0], [mid[0] - s * w, mid[1] - 0.025, mid[2] + c * w], mid, n, col); tri([0, y + 0.035, 0], mid, [mid[0] + s * w, mid[1] - 0.025, mid[2] - c * w], n, col); tri(mid, [mid[0] - s * w, mid[1] - 0.025, mid[2] + c * w], tip, n, col); tri(mid, tip, [mid[0] + s * w, mid[1] - 0.025, mid[2] - c * w], n, col); } }
    else for (let i = 0; i < 230; i++) { const a = R() * 6.283, u = R() * 2 - 1, q = Math.sqrt(1 - u * u), rr = 0.75 + R() * 0.25, n = [Math.cos(a) * q, u, Math.sin(a) * q], p = [n[0] * 0.46 * rr, 0.66 + u * 0.3 * rr, n[2] * 0.46 * rr], col = new T.Color(0x5b7a35).multiplyScalar(0.65 + (u + 1) * 0.25 + R() * 0.25), d = () => [p[0] + (R() - 0.5) * 0.24, p[1] + (R() - 0.5) * 0.14, p[2] + (R() - 0.5) * 0.24]; tri(d(), d(), d(), n, col); tri(d(), d(), d(), n, col); }
    return birlestir(this.geo(O));
  }
  buildObjs() {
    const T = THREE, W = this.world; for (const m of [this.stat, ...this.dynM.map(d => d.m), ...this.gates.map(d => d.m)]) if (m) { this.sc.remove(m); m.geometry && m.geometry.dispose(); } for (const m of this.trees || []) { this.sc.remove(m); m.dispose(); }
    this.dynM = []; this.gates = []; this.trees = []; const O = { P: [], C: [], N: [] }, tag = [], TR = [[], [], [], []];
    for (const ob of W.objs) {
      const M = new T.Matrix4().makeRotationY(ob.yaw).setPosition(ob.x, ob.y, ob.z); if (ob.type === 'agac') { TR[ob.id % 3].push(ob); continue; } if (ob.type === 'cali') { TR[3].push(ob); continue; }
      for (const p of ob.parts) if (!p.dyn) this.partGeo(p.polys, p.color, O, M, tag, ob); else { const m = new T.Mesh(this.geo(this.partGeo(p.polys, p.color)), this.mat); m.castShadow = m.receiveShadow = true; m.userData.ob = ob; this.sc.add(m); this.dynM.push({ m, p }); }
      if (ob.type === 'kapi') { const m = new T.Mesh(this.coneGeo(ob), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: T.DoubleSide })); m.applyMatrix4(M); m.castShadow = true; m.userData.ob = ob; this.sc.add(m); this.gates.push({ m, ob }); }
    }
    this.tg ||= [0, 1, 2, 3].map(k => this.treeGeo(k)); this.tm ||= hook(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'yaprak', {}, sh => { rep(sh, 'fragmentShader', 'normal_fragment_begin', ONE_N); rep(sh, 'fragmentShader', 'emissivemap_fragment', AMB); });
    TR.forEach((L, k) => { if (!L.length) return; const m = new T.InstancedMesh(this.tg[k], this.tm, L.length), X = new T.Matrix4(); L.forEach((o, i) => m.setMatrixAt(i, X.makeRotationY(o.yaw).scale(new T.Vector3(o.w, o.h * 1.15, o.w)).setPosition(o.x, o.y - (k === 3 ? 0.03 : 0.1), o.z))); m.castShadow = true; m.computeBoundingSphere(); m.userData = { obs: L, hep: L, mat: m.instanceMatrix.array.slice(), son: '' }; m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.sc.add(m); this.trees.push(m); });
    if (this.aoS !== 0) this.aoS = 0.05; this.buildSu(); this.tag = tag; this.stat = new T.Mesh(birlestir(this.geo(O)), this.mat); this.stat.castShadow = this.stat.receiveShadow = true; this.sc.add(this.stat);
  }
  // göl yüzeyi: derinlik arazi dokusundan okunur, kıyıda saydamlaşır ve hafif köpürür
  buildSu() {
    const T = THREE, W = this.world; for (const m of this.sum || []) { this.sc.remove(m); m.geometry.dispose(); } this.sum = []; if (!W.sular.length) return; const U = this.U; U.uS ||= { value: 0 };
    this.suM ||= hook(new T.MeshStandardMaterial({ roughness: 0.07, metalness: 0, transparent: true, depthWrite: false }), 'su', U, sh => {
      sh.vertexShader = 'varying vec3 vSu;\n' + sh.vertexShader; rep(sh, 'vertexShader', 'begin_vertex', 'vec3 transformed=position; vSu=position;');
      sh.fragmentShader = GL_H + 'uniform sampler2D nTex; uniform float uS; varying vec3 vSu;\n' + sh.fragmentShader;
      rep(sh, 'fragmentShader', 'color_fragment', `float dp=vSu.y-hAt(vSu.xz).x; if(dp<0.) discard; vec4 n1=texture2D(nTex,vSu.xz*.13+uS*vec2(.018,.011)), n2=texture2D(nTex,vSu.zx*.31+uS*vec2(-.021,.016)); float f=smoothstep(0.,.95,dp);
        diffuseColor.rgb=mix(vec3(.2,.21,.15),vec3(.03,.075,.08),f)+.16*(1.-smoothstep(.015,.1,dp))*smoothstep(.5,.62,n1.b*.5+n2.b*.5); diffuseColor.a=smoothstep(0.,.05,dp)*mix(.5,.94,f);`);
      rep(sh, 'fragmentShader', 'normal_fragment_maps', '{ vec2 g=(n1.rg+n2.gr-1.)*.34; normal=normalize((viewMatrix*vec4(normalize(vec3(g.x,1.,g.y)),0.)).xyz); }');
    });
    for (const q of W.sular) { const P = [q.x, q.y, q.z], I = []; for (let i = 0; i < 64; i++) { const a = i / 32 * Math.PI, c = Math.cos(a), s = Math.sin(a), r = (c ** 4 + s ** 4) ** -0.25, u = c * r * q.a, v = s * r * q.b; P.push(q.x + u * q.c + v * q.s, q.y, q.z - u * q.s + v * q.c); I.push(0, 1 + i, 1 + (i + 1) % 64); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); const m = new T.Mesh(g, this.suM); m.receiveShadow = true; m.renderOrder = 2; m.userData.ob = q.ob; this.sc.add(m); this.sum.push(m); }
    this.suM.side = T.DoubleSide;
  }
  // kontrol noktası: yolun iki yanında karşılıklı birer küçük koni
  coneGeo(ob) {
    const T = THREE, g = { P: [], C: [], N: [] }, W = this.world, c = Math.cos(ob.yaw), n = Math.sin(ob.yaw), at = x => W.terrain.height(ob.x + c * x, ob.z - n * x) + ob.dy - ob.y, body = [];
    const lathe = (pr, col, x, y) => { const a = g.P.length / 3; this.addG(g, new T.LatheGeometry(pr.map(p => new T.Vector2(...p)), 28).translate(x, y, 0), col); if (col === 0xffffff) body.push(a, g.P.length / 3); };
    for (const s of [-1, 1]) {
      let x = s * ob.w / 2; while (Math.abs(x) > 1.35 && Math.abs(at(x)) > 0.45) x -= s * 0.1; // boşluğa denk gelen koni yolun kenarına çekilir
      const y = at(x) - 0.02, r = h => 0.145 - 0.215 * h;
      lathe([[0.235, 0], [0.235, 0.03], [0.222, 0.05], [0.16, 0.058]], 0x30363d, x, y); lathe([[0.165, 0.05], [r(0.09), 0.09], [r(0.25), 0.25]], 0xffffff, x, y); lathe([[r(0.25) + 0.002, 0.25], [r(0.38) + 0.002, 0.38]], 0xf3f5f7, x, y); lathe([[r(0.38), 0.38], [r(0.53), 0.53], [0.022, 0.55], [0, 0.555]], 0xffffff, x, y);
    }
    const G = this.geo(g); G.userData.body = body; return G;
  }
  gateColors(next) { this.gates.forEach((g, i) => { const c = new THREE.Color(i === next ? 0xff5a14 : i < next ? 0xc9ced4 : 0xb0745a), A = g.m.geometry.attributes.color, B = g.m.geometry.userData.body; for (let k = 0; k < B.length; k += 2) for (let v = B[k]; v < B[k + 1]; v++) A.setXYZ(v, c.r, c.g, c.b); A.needsUpdate = true; }); }
  pick(x, y) {
    this.ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), this.cam); const o = this.ray.ray.origin, d = this.ray.ray.direction, W = this.world.terrain, f = t => o.y + d.y * t - W.height(o.x + d.x * t, o.z + d.z * t); let a = 0, tt = null;
    for (let t = 0.3; t < 400; t += 0.3 + t * 0.012) { if (f(t) < 0) { let b = t; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; f(m) < 0 ? b = m : a = m; } tt = b; break; } a = t; }
    const L = [this.stat, ...this.trees, ...this.dynM.map(q => q.m), ...this.gates.map(q => q.m), ...(this.sum || [])].filter(m => m && (m.isInstancedMesh || m.geometry.attributes.position.count)), h = this.ray.intersectObjects(L, false)[0]; if (!h && tt === null) return null; const hit = h && (tt === null || h.distance < tt + 0.05), p = tt === null ? h.point : new THREE.Vector3(o.x + d.x * tt, o.y + d.y * tt, o.z + d.z * tt);
    return { ob: !hit ? null : h.object === this.stat ? this.tag[h.faceIndex] : h.object.isInstancedMesh ? h.object.userData.obs[h.instanceId] : h.object.userData.ob, p, hp: hit ? h.point : p };
  }
  setGhost(type, x, z, yaw, d) {
    if (this.gk !== type + JSON.stringify(d)) { this.gk = type + JSON.stringify(d); this.ghost.clear(); if (type) { const O = { P: [], C: [], N: [] }; for (const q of PIECES[type].build(d[0], d[1], d[2], 1)) { const M = q.dyn === 'seesaw' ? new THREE.Matrix4().makeTranslation(0, d[1], 0) : null; this.partGeo(convexPolys(q.p), q.c, O, M); } if (PIECES[type].deco) this.partGeo(convexPolys([[1, 0, 0, d[0] / 2], [-1, 0, 0, d[0] / 2], [0, 1, 0, d[1]], [0, -1, 0, 0], [0, 0, 1, d[2] / 2], [0, 0, -1, d[2] / 2]]), 0x7fae8a, O); this.ghost.add(new THREE.Mesh(this.geo(O), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.6 }))); } }
    this.ghost.visible = !!type; this.ghost.position.set(x, this.world.terrain.height(x, z), z); this.ghost.rotation.y = yaw;
  }
  select(ob) { this.sel.visible = !!ob; if (ob) { const s = Math.abs(Math.sin(ob.yaw)), c = Math.abs(Math.cos(ob.yaw)), w = (ob.w * c + ob.l * s) / 2 + 0.3, l = (ob.w * s + ob.l * c) / 2 + 0.3; this.sel.box.min.set(ob.x - w, ob.y, ob.z - l); this.sel.box.max.set(ob.x + w, ob.y + ob.h + 0.3, ob.z + l); } }

  /* ---------- araç modeli ---------- */
  buildCar(v) {
    const T = THREE; let c = this.cars.find(q => q.v === v); if (c) this.disposeCar(c); else this.cars.push(c = { v });
    const P = v.P, B = v.body, g = c.g = new T.Group(), L = (col, o = {}) => new T.MeshStandardMaterial({ color: col, roughness: 0.6, metalness: 0, ...o });
    const paint = col => new T.MeshPhysicalMaterial(B.kap === 'mat' ? { color: col, roughness: 0.78, metalness: 0.05 } : B.kap === 'metalik' ? { color: col, roughness: 0.3, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.05 } : { color: col, roughness: 0.42, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08 }), seeThru = (col, op, ro) => L(col, { transparent: true, opacity: op, roughness: ro, metalness: 0.1, depthWrite: false });
    // kabin renkleri: döşeme, gösterge tablosu, koltuk, halı, tavan
    const IC = B.cls ? [0x8d8672, 0x2f322f, 0x7a5a3c, 0x3a3630, 0xcdc7b6] : B.sed === 1 ? [0xa39782, 0x3a322b, 0x8a7458, 0x4a4036, 0xd8d2c2] : B.sed === 3 ? [0x9c8f7a, 0x2f2c29, 0x7d5f42, 0x45392e, 0xd9d3c4] : B.sed ? [0x8b8f96, 0x2b2e33, 0x5d6571, 0x3a3d42, 0xd3d5d6] : B.style === 'hatch' ? [0x85888b, 0x33373b, 0x6d747d, 0x3c4043, 0xd8d9d7] : B.style === 'jeep' ? [0xb3a68e, 0x4a4038, 0xb9a37f, 0x57493c, 0xe0d9c9] : [0x787b7e, 0x2a2d30, 0x4a4643, 0x343638, 0xc9cac8];
    const M = { body: paint(B.col), two: paint(B.c2 ?? 0xe9e4d6), chrome: L(0xd9dcdd, { roughness: 0.12, metalness: 1, side: T.DoubleSide }), white: L(0xe8e6df, { roughness: 0.4 }), amber: L(0xf08a1c, { emissive: 0x5a2c00, roughness: 0.2 }), seat: L(IC[2], { roughness: 0.85 }), wood: L(0x6a4428, { roughness: 0.42 }), rust: L(0x7a5a48, { roughness: 0.55, metalness: 0.6 }), lens: seeThru(0xf4fbff, 0.28, 0.04), dark: L(0x1b1d1f, { roughness: 0.62 }), inner: L(0x151718, { roughness: 0.85 }), glass: seeThru(0x2a3b3f, 0.3, 0.04), trim: L(IC[0], { roughness: 0.8 }), dash: L(IC[1], { roughness: 0.7 }), carpet: L(IC[3], { roughness: 0.97 }), roof: L(IC[4], { roughness: 0.9 }), metal: L(0x9aa3a6, { roughness: 0.38, metalness: 0.85 }), tyre: L(0x1d1e1f, { roughness: 0.95 }), rim: L(0xc9c6bd, { roughness: 0.35, metalness: 0.8 }), spring: L(0xff8a3c), shock: L(0xe9e6da, { roughness: 0.3 }), lamp: L(0xfff6dc, { emissive: 0xb5a16a, roughness: 0.15 }), red: L(0xb3231b, { emissive: 0x5a120c, roughness: 0.25 }) }; c.M = M; M.parca = L(0xffffff, { vertexColors: true, roughness: 0.55, metalness: 0.25 }); for (const k of ['trim', 'dash', 'seat', 'carpet', 'roof']) { M[k].emissive.copy(M[k].color); M[k].emissiveIntensity = 0.26; } // camdan içeri dolan ışık
    c.small = new Set([M.trim, M.dash, M.carpet, M.inner, M.seat, M.amber, M.red, M.white, M.lamp, M.lens, M.chrome]); // gölgesi seçilmeyen küçük ve iç parçalar
    const KU = c.KU = { uK: { value: new T.Vector4(...(v.kr || [0.2, 0.13, 0.08]), v.kir || 0) }, uKb: { value: new T.Vector4(B.w / 2, v.zf, v.zr, B.hood) } }, kirli = (sh, al = '') => { rep(sh, 'fragmentShader', 'roughnessmap_fragment', `float roughnessFactor=mix(${sh.pur || 'roughness'},.95,kM);`); rep(sh, 'fragmentShader', 'metalnessmap_fragment', 'float metalnessFactor=metalness*(1.-kM);'); rep(sh, 'fragmentShader', 'lights_physical_fragment', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n material.clearcoat*=1.-kM;\n#endif'); }, KC = 'float kM=kirM(); diffuseColor.rgb=mix(diffuseColor.rgb,uK.rgb*(.8+.4*nz3(vKp*31.)),kM);';
    const dmg = (m, key, col) => hook(m, key, KU, sh => { sh.vertexShader = 'attribute float aD; attribute vec3 aP; varying float vD; varying vec3 vP, vKp;\n' + sh.vertexShader; rep(sh, 'vertexShader', 'begin_vertex', 'vec3 transformed=position; vD=aD; vP=aP; vKp=position;'); sh.fragmentShader = DMG_GL + KIR_GL + sh.fragmentShader; rep(sh, 'fragmentShader', 'color_fragment', col + KC + (key === 'cam' ? 'diffuseColor.a=max(diffuseColor.a,kM*.9);' : '')); if (key === 'boya') sh.pur = 'mix(roughness,.75,dB)'; kirli(sh); });
    for (const m of [M.dark, M.chrome, M.metal, M.lens, M.parca]) hook(m, m === M.parca ? 'kirP' : 'kir', KU, sh => { sh.vertexShader = 'varying vec3 vKp;\n' + sh.vertexShader; rep(sh, 'vertexShader', 'begin_vertex', 'vec3 transformed=position; vKp=position;'); sh.fragmentShader = DMG_GL.replace('varying float vD; varying vec3 vP;', '') + KIR_GL + sh.fragmentShader; rep(sh, 'fragmentShader', 'color_fragment', (m === M.parca ? '#include <color_fragment>\n' : '') + KC + 'diffuseColor.a=max(diffuseColor.a,kM*.9);'); kirli(sh); });
    for (const m of [M.body, M.two, M.white]) dmg(m, 'boya' + (m === M.white ? '2' : ''), 'float dB=0.; if(vD>.02){ float n=nz3(vP*9.),s=nz3(vec3(vP.x*7.,vP.y*70.,vP.z*7.)); dB=smoothstep(.62,.8,vD*.62+n*.4); float q=smoothstep(.6,.72,s)*smoothstep(.04,.3,vD); diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.25*smoothstep(.1,.8,vD)),vec3(.36,.35,.34),q*.75); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.2,.19,.18),vec3(.3,.17,.1),smoothstep(.5,.8,nz3(vP*23.))),dB*.85); }');
    dmg(M.glass, 'cam', 'if(vD>.12){ float e=crk(vP*7.)*step(.12,vD),e2=crk(vP*19.+3.)*smoothstep(.35,.7,vD),k=max(e,e2*.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.92,.93),max(k,.25*smoothstep(.3,.9,vD))); diffuseColor.a=max(diffuseColor.a,max(k*.85,.5*smoothstep(.3,.9,vD))); }');
    const shell = c.shell = new T.Group(); g.add(shell); const tag = m => { m.castShadow = m.receiveShadow = true; return m; };
    const box = (w, h, l, x, y, z, m, tw = 1, tl = 1, sh = 0, par = shell) => { const G = new T.BoxGeometry(w, h, l), a = G.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) { a.setX(i, a.getX(i) * tw); a.setZ(i, a.getZ(i) * tl + sh); } const q = tag(new T.Mesh(G, m)); q.position.set(x, y, z); par.add(q); return q; };
    const tube = (a, b, r = 0.03, m = M.dark, par = shell) => { const A = new T.Vector3(...a), D = new T.Vector3(...b).sub(A), q = tag(new T.Mesh(new T.CylinderGeometry(r, r, D.length(), 6), m)); q.position.copy(A).addScaledVector(D, 0.5); q.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), D.normalize()); par.add(q); return q; };
    const zf = v.zf, zr = v.zr, len = zf - zr, mid = (zf + zr) / 2, inW = Math.max(0.5, Math.min(B.w, P.track - P.W - 0.2));
    for (const s of [-1, 1]) box(0.08, 0.07, len * 0.94, s * inW * 0.36, B.belly + 0.012, mid, M.dark, 1, 1, 0, g); // şasi
    shell.add(c.body = buildCarShell(v, M)); c.body.traverse(m => m.isMesh && birlestir(m.geometry));
    MODEL.kur(this, c, M);
    if (P.snork) { const x = B.w * 0.46, z = 0.78, m = M.dark; tube([x, B.hood - 0.12, z + 0.25], [x, B.hood + 0.06, z], 0.032, m); tube([x, B.hood + 0.05, z], [x * 0.88, B.roof + 0.02, z - 0.42], 0.032, m); box(0.085, 0.12, 0.1, x * 0.88, B.roof + 0.07, z - 0.42, m); }
    if (P.cargo > 0) { const k = Math.cbrt(P.cargo / 700); box(Math.min(B.w * 0.9, 0.9 * k + 0.2), 0.6 * k, 0.8 * k, 0, P.cargoY, P.cargoZ, L(0xb98c50)); }
    const cg = c.cg = new T.Mesh(new T.OctahedronGeometry(0.1), new T.MeshBasicMaterial({ color: 0xff3df0, depthTest: false })); cg.renderOrder = 10; g.add(cg);
    // tekerler
    const tg = this.tyreGeo(P), rg = [1, -1].map(s => this.rimGeo(P, B.rim || {}, s)); c.w = v.wh.map(w => {
      const o = new T.Group(), sp = new T.Group(), tx = new T.DataTexture(w.prev, NR, NS, T.RedFormat, T.FloatType); tx.needsUpdate = true; const u = { dTex: { value: tx }, uA: { value: 0 }, uG: { value: new T.Vector3(P.R, P.W, P.R * P.rim) }, uM: { value: new T.Vector4(0, 0, 0, 0) } };
      const ver = sh => { sh.vertexShader = TYRE_GL + sh.vertexShader; rep(sh, 'vertexShader', 'beginnormal_vertex', 'vec3 objectNormal=normal; { float c=cos(uA),s=sin(uA); objectNormal.yz=vec2(normal.y*c-normal.z*s,normal.y*s+normal.z*c); }'); rep(sh, 'vertexShader', 'begin_vertex', 'vec3 transformed=tyreP(position); vR=length(position.yz)/uG.x;'); };
      const m = new T.Mesh(tg, hook(new T.MeshStandardMaterial({ color: 0x1c1d1e, roughness: 0.94 }), 'tyre', u, sh => { ver(sh); sh.fragmentShader = 'varying float vR; uniform vec4 uM;\n' + sh.fragmentShader; rep(sh, 'fragmentShader', 'color_fragment', 'diffuseColor.rgb=mix(diffuseColor.rgb*(vR>.965?.85:1.25),uM.rgb*.8,uM.a*smoothstep(.72,.99,vR));'); }));
      m.customDepthMaterial = hook(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), 'tyreD', u, ver); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const rm = tag(new T.Mesh(rg[w.side > 0 ? 0 : 1], this.jantM(B.rim?.yz || 0))); rm.userData.jant = true; sp.add(rm); o.add(m, sp); g.add(o); return Object.assign(o, { sp, u, tx });
    });
    AKSAM.kur(this, c, M); if (window.MOB?.on) { c.lod = []; g.traverse(m => { if (m.isMesh && !(m.material.uniforms)) { sadelestir(m); const D = m.geometry.userData; if (!D.tam) return; if (m.material === this.rimM || m.userData.jant) D.uzak = D.tam; c.lod.push(m); } }); }
    this.golgeDolgu(c); this.sc.add(g); this.applyXray(c); this.dentCar(c); return c;
  }
  // v.dents listesini gövde ağına işler. Üst üste binen ezikler toplanmaz, ortalanır; böylece sac diken diken olmaz.
  dentCar(c) {
    const v = c.v, L = v.dents || [], S = Math, big = v.body.style === 'crawler' || v.body.style === 'buggy' ? 0.7 : 1; c.dv = v.dmgV || 0; if (!L.length && !c.hurt) { c.smoke = 0; return; } c.hurt = L.length > 0;
    for (const m of c.body.children) {
      const a = m.geometry.attributes, cam = m.material === c.M.glass, g = m.userData; if (!g.o) { g.o = { p: a.position.array.slice(), n: a.normal.array.slice() }; m.geometry.computeBoundingBox(); g.bb = m.geometry.boundingBox.clone(); m.geometry.setAttribute('aD', new THREE.Float32BufferAttribute(new Float32Array(a.position.count), 1)); m.geometry.setAttribute('aP', new THREE.BufferAttribute(g.o.p, 3)); }
      const at = m.geometry.attributes, p0 = g.o.p, n0 = g.o.n, P = at.position.array, N = at.normal.array, D = at.aD.array, ks = 1 / 0.3; P.set(p0); N.set(n0); D.fill(0);
      const E = L.filter(e => { const r = cam ? 0.9 : e.r * 1.1, b = g.bb; return e.p[0] > b.min.x - r && e.p[0] < b.max.x + r && e.p[1] > b.min.y - r && e.p[1] < b.max.y + r && e.p[2] > b.min.z - r && e.p[2] < b.max.z + r; }).map(e => [...e.p, ...e.n, e.r * e.r, e.d * big, cam ? 0.81 : e.r * e.r * 1.2]);
      if (E.length) for (let i = 0, k = 0; i < p0.length; i += 3, k++) {
        const X = p0[i], Y = p0[i + 1], Z = p0[i + 2]; let sw = 0, dx = 0, dy = 0, dz = 0, gx = 0, gy = 0, gz = 0, vd = 0;
        for (let t = 0; t < E.length; t++) { const e = E[t], x = X - e[0], y = Y - e[1], z = Z - e[2], q = x * x + y * y + z * z; if (q > e[8]) continue; const h = e[7] * ks * (1 - q / e[8]); if (h > vd) vd = h; if (q >= e[6]) continue; const u = 1 - q / e[6], w = u * u, A = e[7] * w, G = -4 * u / e[6] * e[7] * (e[3] * n0[i] + e[4] * n0[i + 1] + e[5] * n0[i + 2]); sw += w; dx += e[3] * A; dy += e[4] * A; dz += e[5] * A; gx += G * x; gy += G * y; gz += G * z; }
        D[k] = vd; if (!sw) continue; const s = 1 / S.max(1, sw), h1 = X * 15 + Y * 9 + 2 * S.sin(Z * 5.3 + Y * 3), h2 = Z * 11 - Y * 7 + 1 + 2.2 * S.sin(X * 6 + Z * 3.7 + Y * 6.1), s1 = S.sin(h1), s2 = S.sin(h2), f = s * (1 + 0.3 * s1 * s2), dn = (dx * n0[i] + dy * n0[i + 1] + dz * n0[i + 2]) * s * 0.3, c1 = S.cos(h1) * s2 * dn, c2 = S.cos(h2) * s1 * dn;
        P[i] = X + dx * f; P[i + 1] = Y + dy * f; P[i + 2] = Z + dz * f; N[i] -= gx * f + 15 * c1; N[i + 1] -= gy * f + 9 * c1 - 7 * c2; N[i + 2] -= gz * f + 11 * c2;
      }
      at.position.needsUpdate = at.normal.needsUpdate = at.aD.needsUpdate = true;
    }
    let q = 0; for (const e of L) if (e.p[2] > v.zf - 0.9) q += e.d; c.smoke = S.max(0, q - 0.45);
  }
  tyreGeo(P) { // karkas + diş blokları; ezilme gölgelendiricide
    const T = THREE, R = P.R, W = P.W, ri = R * P.rim, O = { P: [], C: [], N: [] }, h = Math.min(0.026, (R - ri) * 0.16) * (0.3 + P.tread * 1.17), rib = 1 + 0.45 * clamp((0.6 - P.tread) / 0.5, 0, 1), rc = R - h, hw = W / 2, pr = []; // kesit: [x, r]
    const side = [[0.8, ri], [0.9, ri + (rc - ri) * 0.12], [1, ri + (rc - ri) * 0.4], [1.01, ri + (rc - ri) * 0.62], [0.95, ri + (rc - ri) * 0.86], [0.84, rc]]; for (const [x, r] of side) pr.push(new T.Vector2(r, -x * hw)); for (const x of [-0.45, 0, 0.45]) pr.push(new T.Vector2(rc + 0.002, x * hw)); for (const [x, r] of side.slice().reverse()) pr.push(new T.Vector2(r, x * hw));
    this.addG(O, new T.LatheGeometry(pr, 96).rotateZ(-Math.PI / 2), 0xffffff); const n = Math.round(clamp(2 * Math.PI * R / 0.105, 18, 44)), M = new T.Matrix4(), Q = new T.Matrix4(), a = 2 * Math.PI / n, lz = R * a;
    const blk = (x, w, l, ang, sk, hh = h) => { const g = new T.BoxGeometry(w, hh + 0.006, l, 2, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.86); p.setZ(i, p.getZ(i) * 0.84); } p.setZ(i, p.getZ(i) + p.getX(i) * sk); } M.makeRotationX(ang).multiply(Q.makeTranslation(x, R - hh / 2 - 0.003, 0)); this.addG(O, g, 0xffffff, M); };
    for (let i = 0; i < n; i++) { const t = i * a; for (const s of [-1, 1]) { blk(s * hw * 0.74, hw * 0.42, lz * (i % 2 ? 0.62 : 0.52) * rib, t + (s > 0 ? 0 : a / 2), s * 0.12); blk(s * hw * 0.23, hw * 0.36, lz * 0.6 * rib, t + (s > 0 ? a * 0.45 : a * 0.05), -s * 0.45); const g = new T.BoxGeometry(0.018, (R - ri) * 0.2, lz * 0.4); M.makeRotationX(t + (s > 0 ? 0 : a / 2)).multiply(Q.makeTranslation(s * hw * 0.95, rc - (R - ri) * 0.1, 0)); this.addG(O, g, 0xffffff, M); } } return birlestir(this.geo(O));
  }
  // Kollu jant: her kol, göbekten dudağa giden pahlı bir şerit. bukum açıyla kıvırır, cukur göbeği içeri çeker, catal uçta ikiye ayırır.
  kollar(O, K, r, w, s) {
    const T = THREE, n = clamp(Math.round(K.n || 6), 3, 20), col = K.col ?? 0xb9b7ae, dud = clamp((K.dudak ?? 8) / 100, 0, 0.6), cuk = (K.cukur ?? 14) / 100, buk = (K.bukum || 0) * Math.PI / 180, r0 = r * 0.13, r1 = r * 0.945, xd = w * (0.47 - dud * 0.72), gb = r * 0.2 * (K.gobek ?? 100) / 100, W0 = r * (K.w || 0.26), e = Math.min(r * 0.075, w * 0.11), S = 7, xg = Math.max(Math.min(xd, e * 1.7 + 0.062 - w * 0.366), xd - cuk * w * 0.7), C = new T.Color(col), koyu = new T.Color(col).multiplyScalar(0.55);
    const yuz = t => xg + (xd - xg) * t ** 1.7, nok = (t, u, x, a) => { const q = r0 + (r1 - r0) * t, h = a + s * buk * t * t, y = Math.cos(h) * q - Math.sin(h) * u, z = Math.sin(h) * q + Math.cos(h) * u; return [s * x, y, z]; };
    const kol = (a0, w0, t0 = 0, sap = 0, bk = 1) => { const L = []; for (let i = 0; i <= S; i++) { const t = t0 + (1 - t0) * i / S, k = (t - t0) / (1 - t0), h = W0 * w0 * (K.sivri ? 1.25 - 0.85 * t : 0.72 + 0.4 * t) / 2, a = a0 + sap * k ** 0.8 + (bk < 0 ? -2 * s * buk * t * t : 0), x = yuz(t), p = Math.min(h * 0.45, e * 0.5); L.push([nok(t, -h, x - e * 1.7, a), nok(t, -h, x - p, a), nok(t, -h + p, x, a), nok(t, h - p, x, a), nok(t, h, x - p, a), nok(t, h, x - e * 1.7, a)]); }
      for (let i = 0; i < S; i++) for (let q = 0; q < 5; q++) { const A = L[i][q], B = L[i + 1][q], D = L[i + 1][q + 1], E = L[i][q + 1]; for (const F of s > 0 ? [[A, D, E], [A, B, D]] : [[A, E, D], [A, D, B]]) { const [X, Y, Z] = F, u = [Y[0] - X[0], Y[1] - X[1], Y[2] - X[2]], v = [Z[0] - X[0], Z[1] - X[1], Z[2] - X[2]], N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...N) || 1, c = q === 0 || q === 4 ? koyu : C; for (const P of F) { O.P.push(...P); O.N.push(N[0] / l, N[1] / l, N[2] / l); O.C.push(c.r, c.g, c.b); } } } };
    for (let i = 0; i < n; i++) { const a = i / n * 6.28318, b = K.pair ? (i >> 1) / Math.ceil(n / 2) * 6.28318 + (i % 2 ? K.pair : -K.pair) : a; if (K.catal) { const y = 6.28318 / n * 0.24; kol(a, 1.1, 0, 0); kol(a, 0.8, 0.42, y); kol(a, 0.8, 0.42, -y); } else { kol(b, 1); if (K.ag) kol(b, 1, 0, 0, -1); } }
    const halka = (pr, c, m = 44) => { const g = new T.LatheGeometry((s > 0 ? pr : pr.slice().reverse()).map(([q, x]) => new T.Vector2(q, s * x)), m).rotateZ(-Math.PI / 2); this.addG(O, g, c); };
    // kolların bağlandığı çember, dışa açılan dudak, göbek, bijonlar
    halka([[r1 + r * 0.01, w * 0.5], [r * 0.955, xd + 0.002], [r * 0.9, xd - e * 0.1], [r * 0.885, xd - e * 0.6], [r * 0.9, xd - e * 1.9]], K.dc ?? (K.tint ? col : 0xc4c7c8)); const gc = K.gc ?? (K.tint ? col : 0xa9a79e), bj = Math.min(gb * 0.72, r * 0.2);
    halka([[gb * 1.02, xg - e * 1.9], [gb, xg + e * 0.1], [gb * 0.9, xg + e * 0.45], [r * 0.1, xg + e * 0.5]], gc, 32); halka([[r * 0.1, xg + e * 0.3], [r * 0.095, xg + e * 1.1], [r * 0.07, xg + e * 1.4], [0.0001, xg + e * 1.45]], K.gc ?? 0x3a3c3e, 24);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28318 + 0.3; this.addG(O, new T.CylinderGeometry(r * 0.028, r * 0.032, e * 0.7, 6).rotateZ(Math.PI / 2).translate(s * (xg + e * 0.7), Math.cos(a) * bj, Math.sin(a) * bj), 0x54585a); }
  }
  // jant yüzeyi: saten, parlak, mat, krom. Bütün araçlar ortak kullanır
  jantM(y) { return y ? (this.rimF ||= {})[y] ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: [0.4, 0.14, 0.85, 0.05][y], metalness: [0.55, 0.6, 0.12, 1][y] }) : this.rimM ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.55 }); }
  rimGeo(P, K, yan) { const T = THREE, O = { P: [], C: [], N: [] }, r = P.R * P.rim, w = P.W * 0.82, cy = (a, b, l, x, col, n = 40) => this.addG(O, new T.CylinderGeometry(a, b, l, n).rotateZ(-Math.PI / 2).translate(x, 0, 0), col), M = new T.Matrix4(), lip = K.tint ? K.col : 0xb9b7ae, fx = K.deep ? 0.12 : 0.3; this.addG(O, new T.CylinderGeometry(r, r, w, 40, 1, true).rotateZ(Math.PI / 2), 0x5b5e60); const inn = new T.CylinderGeometry(r * 0.94, r * 0.94, w, 40, 1, true).rotateZ(Math.PI / 2); inn.index.array.reverse(); inn.attributes.normal.array.forEach((v, i, A) => A[i] = -v); this.addG(O, inn, 0x4a4d50);
    for (const s of [-1, 1]) { this.addG(O, new T.TorusGeometry(r * 0.97, r * 0.055, 8, 48).rotateY(Math.PI / 2).translate(s * w / 2, 0, 0), K.deep ? 0xd5d8d8 : lip); if (K.bead !== false) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; this.addG(O, new T.CylinderGeometry(r * 0.03, r * 0.03, 0.012, 6).rotateZ(Math.PI / 2).translate(s * (w / 2 + r * 0.05), Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97), 0x3a3c3e); } if (s !== yan) continue; if (K.kapak) { // plastik jant kapağı: hafif bombeli yüz, kenarda K.kapak adet yarık
        const x0 = s * w * 0.4, dm = r * 0.1, px = q => x0 + s * dm * (1 - (q / 0.93) ** 2), pr = [0, 0.2, 0.24, 0.5, 0.7, 0.86, 0.93].map(q => new T.Vector2(Math.max(1e-4, r * q), s * (px(q) - (q === 0 || q === 0.2 ? 0 : 0)))); pr.push(new T.Vector2(r * 0.93, s * x0 - w * 0.12)); const g = new T.LatheGeometry(s > 0 ? pr.slice().reverse() : pr.slice().reverse(), 48).rotateZ(-Math.PI / 2); if (s < 0) g.rotateY(Math.PI); this.addG(O, g, K.col);
        const e = K.ic ?? 0.62, d = K.dis ?? 0.86, m = (e + d) / 2; for (let i = 0; i < K.kapak; i++) { const an = i / K.kapak * 6.2832; this.addG(O, new T.BoxGeometry(r * 0.03, r * (d - e), r * (K.yar ?? 0.07)), 0x1b1d1f, M.makeRotationX(an).multiply(new T.Matrix4().makeTranslation(px(m) + s * r * 0.0, r * m, 0))); }
        cy(r * 0.17, r * 0.19, r * 0.05, px(0) , K.gobek ?? 0x8d9294, 24); continue; }
      if (K.disc) { cy(r * 0.93, r * 0.93, w * 0.05, s * w * 0.27, K.col); for (let i = 0; i < K.disc; i++) { const a = i / K.disc * 6.2832; this.addG(O, new T.CylinderGeometry(r * K.hole, r * K.hole, 0.006, 16).rotateZ(Math.PI / 2).translate(s * (w * 0.295 + 0.001), Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68), 0x17191a); } for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832; this.addG(O, new T.CylinderGeometry(r * 0.04, r * 0.04, w * 0.06, 6).rotateZ(Math.PI / 2).translate(s * w * 0.32, Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36), 0xb9b7ae); } }
      else { this.kollar(O, K, r, w, s); continue; } cy(r * (K.cap ? 0.42 : 0.3), r * 0.3, w * 0.14, s * w * (fx + 0.01), K.tint || K.cap ? K.col : 0xa9a79e); cy(r * 0.13, r * 0.16, w * 0.16, s * w * (fx + (K.cap ? 0.03 : 0.1)), K.gc ?? 0x3a3c3e, 16); }; return birlestir(this.geo(O)); }
  // güneş kamerası gölge haritasının tam piksel adımlarıyla ilerler, yoksa gölge kenarı her karede kıpırdar
  aimSun(p) {
    const l = Math.hypot(34, 52, 26), z = [34 / l, 52 / l, -26 / l], h = Math.hypot(z[0], z[2]), x = [z[2] / h, 0, -z[0] / h], y = [z[1] * x[2], z[2] * x[0] - z[0] * x[2], -z[1] * x[0]], S = this.sun.shadow, st = (S.camera.right - S.camera.left) / S.mapSize.x, q = [0, 0, 0];
    for (const [a, k] of [[x, st], [y, st], [z, 0.25]]) { const d = Math.round((a[0] * p[0] + a[1] * p[1] + a[2] * p[2]) / k) * k; for (let i = 0; i < 3; i++) q[i] += a[i] * d; }
    this.sun.target.position.set(...q); this.sun.position.set(q[0] + 34, q[1] + 52, q[2] - 26);
  }
  applyXray(c) { c.shell.traverse(o => { if (o.material) { const m = o.material, k = m.userData.op ??= m.opacity; m.transparent = this.xray || k < 1; m.opacity = this.xray ? 0.16 * k : k; m.depthWrite = !this.xray && k === 1; m.needsUpdate = true; o.castShadow = !this.xray && k === 1 && !c.small.has(m); } }); for (const m of [c.M.dark, c.M.metal, c.M.tyre]) { m.transparent = false; m.opacity = 1; m.depthWrite = true; } }
  setXray(x) { this.xray = x; this.cars.forEach(c => this.applyXray(c)); }
  link(m, a, b, w) { const T = THREE, A = this._a || (this._a = new T.Vector3()), D = this._d || (this._d = new T.Vector3()); A.set(...a); D.set(...b).sub(A); const l = D.length(); m.position.copy(A); m.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP, D.normalize()); m.scale.set(1, w || l, 1); }
  // yalnız kendi aracının altı: yerden yükseldikçe solar
  temas(v) { const U = this.U, B = v.body, d = v.dir([0, 0, 1]), l = Math.hypot(d[0], d[2]) || 1, p = v.pt([0, 0, (v.zf + v.zr) / 2]), y = v.pt([0, B.belly, 0])[1] - this.world.terrain.height(p[0], p[2]); U.uAr.value.set(p[0], p[2], d[0] / l, d[2] / l); U.uAb.value.set(Math.max(0.1, B.w / 2 - 0.35), Math.max(0.1, (v.zf - v.zr) / 2 - 0.4), 0.62 * clamp(1.25 - y * 0.9, 0, 1) * clamp(v.up()[1] * 2 - 0.6, 0, 1), 0); }
  // Güneşin davlumbaz ve kaporta aralarından sızmasını önleyen, yalnız gölge düşüren iç dolgu
  golgeDolgu(c) {
    const T = THREE, v = c.v, P = v.P, B = v.body; if (B.style === 'crawler' || B.style === 'buggy') return; const w = B.w / 2 - 0.05, ic = Math.max(0.2, Math.min(w, P.track / 2 - P.W / 2 - 0.05)), a = Math.min(v.arch || P.R + 0.08, B.hood - 0.1), y0 = B.belly + 0.04, y1 = B.hood - 0.07, zf = v.zf - 0.12, zr = v.zr + 0.12, q = P.wb / 2, r = a - 0.01, L = [];
    const kutu = (x, ya, yb, za, zb) => { if (zb - za > 0.02 && yb - ya > 0.015) L.push(new T.BoxGeometry(2 * x, yb - ya, zb - za).translate(0, (ya + yb) / 2, (za + zb) / 2)); };
    kutu(ic, y0, y1, zr, zf); kutu(w, y0, y1, -q + r, q - r); kutu(w, y0, y1, q + r, zf); kutu(w, y0, y1, zr, -q - r); for (const z of [q, -q]) kutu(w, a - 0.01, Math.max(a + 0.02, y1), z - r, z + r);
    const m = this.dolguM ||= new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }); const O = { P: [], C: [], N: [] }; for (const g of L) this.addG(O, g, 0); const k = new T.Mesh(this.geo(O), m); k.castShadow = true; c.g.add(k);
  }
  syncCar(c) {
    const v = c.v, P = v.P, o = v.pt([0, 0, 0]); c.g.position.set(...o); c.g.quaternion.set(...v.q); c.cg.position.set(...v.com); c.cg.visible = this.xray || this.showF; const E = this._e || (this._e = new THREE.Euler(0, 0, 0, 'YZX'));
    v.wh.forEach((w, i) => {
      const g = c.w[i], z = (w.front ? 1 : -1) * P.wb / 2, x = w.side * P.track / 2; g.position.set(x, w.s, z); E.set(0, w.st || 0, w.cam || 0, 'YZX'); g.quaternion.setFromEuler(E); g.sp.rotation.x = w.ang; g.u.uA.value = w.ang % 6.283185; g.tx.needsUpdate = true; const dm = g.u.uM.value; if (w.on && Math.abs(w.om) > 0.2) { const k = [0.35, 0.05, 0.4, 0.95, 0.6, 0, 0.05, 0][w.surf], q = new THREE.Color(SURF[w.surf].col), f = k ? 0.012 : 0.002; dm.x += (q.r - dm.x) * f; dm.y += (q.g - dm.y) * f; dm.z += (q.b - dm.z) * f; dm.w += (k - dm.w) * f; }
    });
    if (c.gun !== GUN.value) { c.gun = GUN.value; for (const k of ['trim', 'dash', 'seat', 'carpet', 'roof']) c.M[k].emissiveIntensity = 0.26 * c.gun; }
    if (v.kr) c.KU.uK.value.set(...v.kr, v.kir || 0); AKSAM.guncelle(this, c); if (c.lod) { const uz = this.cam.position.distanceTo(c.g.position) > 15; if (uz !== c.uz) { c.uz = uz; for (const m of c.lod) { const D = m.geometry.userData; D.uz = uz; m.geometry.setDrawRange(...(uz ? D.uzak : D.tam)); } } }
  }
  // karanlık: güneş ay ışığına döner, gök ve sis kararır
  setGece(g) {
    const e = 1 - g; GUN.value = 0.16 + 0.84 * e; this.dU.uN.value = g; this.sun.intensity = 3.3 * (0.1 + 0.9 * e * e); this.sun.color.set(0xffecc8).lerp(new THREE.Color(g < 0.6 ? 0xff9a5c : 0x8fb0e0), g < 0.6 ? g : 1); this.sc.environmentIntensity = 0.75 * (0.14 + 0.86 * e * e); this.sc.fog.color.set(0xb9cfd6).multiply(new THREE.Color(1, 1, 1).lerp(new THREE.Color(0.022, 0.034, 0.062), g));
  }
  setWet(w) { this.wet = w; if (this.U) this.U.uW.value = w; if (this.asfM) { this.asfM.roughness = 0.86 - 0.6 * w; this.asfM.color.setScalar(1 - 0.4 * w); } }
  disposeCar(c) { this.sc.remove(c.g); c.g.traverse(o => { o.geometry?.dispose(); o.customDepthMaterial?.dispose(); if (o.material && ![this.rimM, this.icM, this.ibM, ...Object.values(this.rimF || {})].includes(o.material)) o.material.dispose(); }); c.w.forEach(w => w.tx.dispose()); }
  removeCar(v) { const i = this.cars.findIndex(c => c.v === v); if (i >= 0) { this.disposeCar(this.cars[i]); this.cars.splice(i, 1); } }

  // tekerler ne fırlatırsa araba onunla kirlenir; su ve yağmur yıkar
  kirlen(v, dt) {
    const sp = Math.hypot(v.v[0], v.v[2]), W = this.wet || 0; let k = v.kir || 0, su = 0; v.kr ||= [0.2, 0.13, 0.08];
    for (const w of v.wh) { su = Math.max(su, w.su || 0); if (!w.on || w.su > 0.1) continue; const g = [0.0011 + 0.008 * W, 0.0003 + 0.003 * W, 0.0005, 0.009, 0, 0, 0.0002, 0][w.surf] * Math.min(3, w.sv * 0.35 + sp * 0.12); if (g <= 0) continue; k += g * dt * (1.05 - k); const q = new THREE.Color(SURF[w.surf].col).multiplyScalar(w.surf === 3 || W > 0.3 ? 0.62 : 0.85), f = Math.min(1, g * dt * 6); v.kr[0] += (q.r - v.kr[0]) * f; v.kr[1] += (q.g - v.kr[1]) * f; v.kr[2] += (q.b - v.kr[2]) * f; }
    k -= dt * (0.004 * W + (su > 0.45 ? 0.09 * su * Math.min(1, 0.3 + sp / 4) : 0)); v.kir = clamp(k, 0, 1);
  }
  puff(v, dt) {
    const sp = Math.hypot(v.v[0], v.v[2]); if (this.kirAc !== false) this.kirlen(v, dt);
    for (const w of v.wh) if (w.su > 0.02 && w.su < 1 && sp > 0.8 && Math.random() < dt * Math.min(45, sp * 9)) { const d = this.dp[this.di], y = this.world.su(w.hub[0], w.hub[2]); if (y === null) continue; d.clod = Math.random() < 0.6; d.l = d.m = d.clod ? 0.7 : 0.45; d.p = [w.hub[0] + (Math.random() - 0.5) * 0.4, y + 0.03, w.hub[2] + (Math.random() - 0.5) * 0.4]; const l = v.dir([w.side, 0, 0]), q = Math.min(3, sp * 0.4); d.v = [v.v[0] * 0.4 + l[0] * q * Math.random(), 0.6 + Math.random() * Math.min(3.2, sp * 0.55), v.v[2] * 0.4 + l[2] * q * Math.random()]; d.c = new THREE.Color(d.clod ? 0xc9d6d6 : 0xb4c1c0); this.di = (this.di + 1) % this.nd; }
    for (const w of v.wh) { if (!w.on || w.su > 0.05) continue; const T = this.world.terrain, onT = w.c[1] - T.height(w.c[0], w.c[2]) < 0.1, dusty = onT ? [1, 0.25, 1.1, 0.9, 1, 0.2, 0.4, w.sv > 2 ? 1.1 : 0.1][w.surf] : 0.25, rate = onT && w.surf === 7 ? Math.max(0, w.sv - 2.5) * 6 : dusty * (Math.max(0, w.sv - 0.8) * 5 + Math.max(0, sp - 5) * 1.1); if (Math.random() > rate * dt) continue;
      const d = this.dp[this.di], mud = onT && w.surf !== 7 && w.surf !== 5 && (w.surf === 3 || (Math.random() < 0.3 && w.sv > 2)), k = Math.min(7, w.sv) * 0.35 * Math.sign(-w.slip || 1); d.clod = mud; d.l = d.m = mud ? 0.9 : 0.8 + Math.random() * 0.9; const dum = w.surf === 7 && onT; d.a = dum ? clamp((w.sv - 2.5) / 9, 0.03, 0.2) : 0.34; d.g = dum ? 2.6 : 1.5; if (dum) d.l = d.m = 0.7 + Math.random() * 0.7; d.p = [w.c[0], w.c[1] + 0.05, w.c[2]]; d.v = [w.lon[0] * k + (Math.random() - 0.5), (mud ? 1.6 : 0.5) + Math.random() * (mud ? 2.2 : 0.8), w.lon[2] * k + (Math.random() - 0.5)]; if (dum) d.v = [v.v[0] * 0.25 + (Math.random() - 0.5) * 0.7, 0.25 + Math.random() * 0.4, v.v[2] * 0.25 + (Math.random() - 0.5) * 0.7]; const c = new THREE.Color(onT ? w.surf === 7 ? 0xa9adb0 : SURF[w.surf].col : 0xb9b4a8); if (mud) c.multiplyScalar(0.6); d.c = c; this.di = (this.di + 1) % this.nd; }
  }
  stepDust(dt) { const A = this.dA; let live = 0; this.dp.forEach((d, i) => { if (d.l <= 0) { A.s[i] = 0; A.p[i * 3 + 1] = -999; return; } live = 1; d.l -= dt; const f = 1 - d.l / d.m; if (d.clod) d.v[1] -= 9.8 * dt; else for (let k = 0; k < 3; k++) d.v[k] *= 1 - 1.6 * dt; for (let k = 0; k < 3; k++) A.p[i * 3 + k] = d.p[k] += d.v[k] * dt; A.s[i] = d.clod ? 0.045 : 0.35 + f * (d.g || 1.5); A.c.set([d.c.r, d.c.g, d.c.b, d.clod ? 2 : (d.a || 0.34) * (1 - f) * Math.min(1, f * 8)], i * 4); }); if (live || this.hadD) for (const a of Object.values(this.dust.geometry.attributes)) a.needsUpdate = true; this.hadD = live; }

  /* ---------- kamera ---------- */
  camera(v, dt) {
    const C = this.C, T = THREE, cam = this.cam, W = this.world.terrain, fw = v.dir([0, 0, 1]), head = Math.atan2(fw[0], fw[2]), car = v.pt([0, v.body.hood * 0.55, 0]); C.idle += dt; C.head = head;
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); if (!C.foc) C.foc = [...car]; const k = C.soft <= 0.01 ? 1 : 1 - Math.exp(-dt / (C.soft * 0.35)), ky = C.soft <= 0.01 ? 1 : 1 - Math.exp(-dt / (C.soft * 0.8));
    if (Math.hypot(car[0] - C.foc[0], car[2] - C.foc[2]) > 25) C.foc = [...car]; C.foc[0] += (car[0] - C.foc[0]) * Math.min(1, k * 2.5); C.foc[2] += (car[2] - C.foc[2]) * Math.min(1, k * 2.5); C.foc[1] += (car[1] - C.foc[1]) * ky;
    let fov = C.fov, pos, look, up = [0, 1, 0]; const orb = (yaw, p, d) => [Math.sin(yaw) * Math.cos(p) * d, Math.sin(p) * d, Math.cos(yaw) * Math.cos(p) * d];
    if (C.mode === 'takip') { // yaw: 0 = arkadan
      if (Math.abs(fw[1]) < 0.9) C.base = wrap(C.base + wrap(head - C.base) * (C.soft <= 0.01 ? 1 : 1 - Math.exp(-dt / (C.soft * 0.9))));
      if (!C.lock && C.idle > 2.5 && Math.abs(v.speed()) > 1) { C.yaw = wrap(C.yaw) * Math.exp(-dt * 1.6); C.pitch += (0.28 - C.pitch) * (1 - Math.exp(-dt * 1.2)); }
      const ek = C.ek || 0, o = orb(C.base + Math.PI + C.yaw, C.pitch + ek * 0.03, C.dist + ek); look = C.foc; pos = look.map((q, i) => q + o[i]);
    } else if (C.mode === 'dunya') { const o = orb(C.yaw, C.pitch, C.dist); look = C.foc; pos = look.map((q, i) => q + o[i]); }
    else if (C.mode === 'arac') { // yön ve konum araca bağlı; yatma, yunuslama ve zıplama kameraya geçmez
      const y = v.p[1] + v.body.hood * 0.55; let a = C.arm; if (!a || a.v !== v || Math.hypot(v.p[0] - a.x, v.p[2] - a.z) > 5) a = C.arm = { v, y, h: head, up: 0 };
      a.x = v.p[0]; a.z = v.p[2]; if (Math.abs(fw[1]) < 0.9) a.h = wrap(a.h + wrap(head - a.h) * (1 - Math.exp(-dt / 0.12)));
      a.y += (y - a.y) * (1 - Math.exp(-dt / 0.6)); a.y = clamp(a.y, y - 1.2, y + 1.2);
      const ek = C.ek || 0, o = orb(a.h + Math.PI + C.yaw, C.pitch + ek * 0.03, C.dist + ek); look = [a.x, a.y, a.z]; pos = look.map((q, i) => q + o[i]);
      const need = Math.max(0, W.height(pos[0], pos[2]) + 0.3 - pos[1]); a.up += (need - a.up) * (1 - Math.exp(-dt / (need > a.up ? 0.08 : 0.6))); pos[1] += a.up; }
    else if (C.mode === 'kokpit') { const B = v.body, S = this.cars.find(q => q.v === v)?.body.userData.eye, e = v.pt(S || [0.25, B.roof - 0.28, 0.05]), o = v.dir(orb(-C.yaw * 1, -C.pitch + 0.28, 1)); pos = e; look = e.map((q, i) => q + o[i]); up = v.up(); fov = Math.max(C.fov, 65); }
    else if (C.mode === 'teker') { const w = v.wh[C.wheel], a = [w.side * v.P.track / 2 * 0.7, 0.05, (w.front ? 1 : -1) * v.P.wb / 2], o = orb((w.side > 0 ? 1 : -1) * (w.front ? 1.05 : 2.1) + C.yaw, C.pitch - 0.1, Math.max(0.9, C.dist * 0.32)), p = v.pt(a), g = v.dir(o); look = p; pos = p.map((q, i) => q + g[i]); up = v.up(); }
    else if (C.mode === 'sabit') { if (!C.tri) C.tri = cam.position.toArray(); pos = C.tri; look = car; fov = clamp(C.fov * C.dist / 9, 6, 90); }
    else { const o = orb(C.yaw, C.pitch, C.dist); look = C.focus; look[1] = W.height(look[0], look[2]); pos = look.map((q, i) => q + o[i]); }
    if (C.mode !== 'sabit') C.tri = null; if (C.mode !== 'arac') C.arm = null;
    if (!['kokpit', 'teker'].includes(C.mode)) { const h = W.height(pos[0], pos[2]) + 0.25; if (pos[1] < h) pos = [pos[0], h, pos[2]]; }
    if (C.mode === 'takip' || C.mode === 'arac' || C.mode === 'dunya') { // araya yamaç girerse kamera öne gelir
      let f = 1; for (let i = 2; i <= 14; i++) { const t = i / 14, q = look.map((e, k) => e + (pos[k] - e) * t); if (q[1] < W.height(q[0], q[2]) + 0.12) { f = Math.max(0.22, (i - 1) / 14); break; } }
      C.occ ??= 1; C.occ += (f - C.occ) * (1 - Math.exp(-dt / (f < C.occ ? 0.07 : 0.5))); if (C.occ < 0.999) { pos = look.map((e, k) => e + (pos[k] - e) * C.occ); pos[1] = Math.max(pos[1], W.height(pos[0], pos[2]) + 0.25); }
    }
    cam.up.set(...up); cam.position.set(...pos); cam.lookAt(look[0], look[1], look[2]); if (cam.aspect < 1) fov = Math.min(95, 114.6 * Math.atan(Math.tan(fov / 114.6) / Math.max(0.6, cam.aspect))); /* dikey telefonda araç kenardan taşmasın */ if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    const c = this.cars.find(q => q.v === v); if (c) c.M.glass.opacity = this.xray ? 0.09 : C.mode === 'kokpit' ? 0.05 : 0.3;
  }
  render(v, dt) {
    for (const c of this.cars) { this.syncCar(c); if (c.v === v) this.temas(v); if (c.dv !== (c.v.dmgV || 0) && (c.dt = (c.dt || 0) - 1) < 0) { this.dentCar(c); c.dt = 4; } if (c.smoke > 0 && dt && Math.random() < dt * Math.min(9, 3 + c.smoke * 8)) { const v = c.v, d = this.dp[this.di], G = new THREE.Color(0x6b6b6b); d.clod = false; d.l = d.m = 1.6; d.p = v.pt([(Math.random() - 0.5) * 0.5, v.body.hood, v.zf - 0.5]); d.v = [v.v[0] * 0.5, 1.3, v.v[2] * 0.5]; d.c = G; this.di = (this.di + 1) % this.nd; } }
    for (const { m, p } of this.dynM) { const o = p.ob; if (p.dyn === 'roller') { const cy = p.cyl.cy, cz = p.cyl.cz, s = Math.sin(p.ang), c = Math.cos(p.ang); m.rotation.set(p.ang, o.yaw, 0, 'YXZ'); const dy = cy - (cy * c - cz * s), dz = cz - (cy * s + cz * c); m.position.set(o.x + dz * Math.sin(o.yaw), p.py + dy, o.z + dz * Math.cos(o.yaw)); } else { m.position.set(o.x, p.py, o.z); m.rotation.set(p.pitch, o.yaw, 0, 'YXZ'); } }
    v.wh.forEach((w, i) => { const a = this.arrows[i * 2], b = this.arrows[i * 2 + 1], on = this.showF && w.on; a.visible = b.visible = on; if (on) { const s = 2.2 / (v.M * 9.81), V = (q, A) => { const l = Math.hypot(...q); A.position.set(...w.c); A.setDirection(new THREE.Vector3(...q).normalize()); A.setLength(Math.max(0.05, l * s * 2), 0.14, 0.09); }; V(w.n.map(q => q * w.N), a); const f = [0, 1, 2].map(k => w.F[k] - w.n[k] * w.N); if (Math.hypot(...f) * s > 0.02) V(f, b); else b.visible = false; } });
    if (this.U.uS) this.U.uS.value += dt; this.stepDust(dt); this.camera(v, dt); const c = this.cam, w = innerWidth, h = innerHeight, ox = Math.round(this.off[0]), oy = Math.round(this.off[1]); if (!c.view || c.view.offsetX !== ox || c.view.offsetY !== oy || c.view.fullWidth !== w || c.view.fullHeight !== h) c.setViewOffset(w, h, ox, oy, w, h); const p = this.C.mode === 'serbest' ? this.C.focus : v.p; { const g = this.U.uC.value; g.set(Math.round(p[0] * 10) / 10, Math.round(p[2] * 10) / 10); this.U.uD.value.x = Math.round(p[0]); this.U.uD.value.y = Math.round(p[2]); } this.dome.position.copy(this.cam.position); this.flushRuts(dt); BITKI.kare(this, p, dt); this.aimSun(p); this.ele(p); this.r.render(this.sc, this.cam);
  }
}
