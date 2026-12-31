'use strict';

(globalThis.OTO ||= {}).crawler = k => {
  const { T, P, M, S, X, base, hood, roof, zf, zr, ax, c0, c1, group, mix, sm,
    raw, add, tri, quad, grid, tube, bend, rbox, cyl, ring, cabin } = k;
  const { abs, sin, cos, PI, max, min } = Math;
  const seq = (n, f) => Array.from({ length: n+1 }, (_, i) => f(i/n, i));
  // Düz kolda iki kesit yeter. Dirsekte kesit düzlemini teğetle birlikte döndür.
  function bar(path,r=0.026,m=M.two,radius=0.09) {
    if (path.length===2) return tube(path,r,m,12);
    const p = bend(path,radius).map(q => new T.Vector3(...q));
    const A = [], sides = r<0.019 ? 8 : 12;
    let last, up = new T.Vector3(0,1,0);
    const rows = p.map((v,i) => {
      const tangent = p[min(i+1,p.length-1)].clone().sub(p[max(0,i-1)]).normalize();
      if (last) up.applyQuaternion(new T.Quaternion().setFromUnitVectors(last,tangent));
      else if (abs(tangent.y)>0.95) up.set(1,0,0);
      const across = tangent.clone().cross(up).normalize();
      up = across.clone().cross(tangent);
      last = tangent;
      return seq(sides,u => v.clone().addScaledVector(up,r*cos(u*2*PI))
        .addScaledVector(across,r*sin(u*2*PI)).toArray());
    });
    for (let j=0;j<sides;j++) {
      for (let i=1;i<rows.length;i++) {
        const a = rows[i-1], b = rows[i];
        quad(A,a[j],a[j+1],b[j+1],b[j]);
      }
      for (const i of [0,p.length-1]) tri(A,p[i].toArray(),rows[i][j],rows[i][j+1],!i);
    }
    raw(A,m,0.32);
  }
  const cross = (x,y,z,r,m) => bar(S.map(s => [s*x,y,z]),r,m);
  const w = X-0.073, fl = base+0.087, b = hood-0.065, t = roof-0.052;
  const g0 = c0+0.095, g1 = c1+0.025, t0 = -0.664, t1 = 0.222;
  const ic = { fl, zs:g0, z1:g1, xw:() => w-0.012 };
  // cabin bütün camları aynı ağda verir. Yalnız ön siperliği tut.
  function openSides({child}) {
    if (child.material !== M.glass) return;
    group.removeEventListener('childadded',openSides);
    const g = child.geometry, n = g.attributes.normal, p = g.attributes.position;
    let j = 0;
    for (let i=0;i<p.count;i++) if (n.getZ(i)>0.6) {
      p.copyAt(j,p,i);
      n.copyAt(j,n,i);
      j++;
    }
    for (const a of [p,n]) {
      a.array = a.array.slice(0,j*3);
      a.count = j;
    }
  }
  group.addEventListener('childadded',openSides);
  // Cam çerçevesini ve tavanı kafesin içinden koyu renkte göster.
  const paint = M.body;
  let C;
  try {
    M.body = M.two;
    C = cabin({ ic, w, b, t, g0, g1, t0, t1, tum:0.134, rows:1,
      win:[[0.041,0.959,0.056]], bow:0.012, crown:0.012, roofM:M.two });
  } finally {
    M.body = paint;
  }
  group.userData.eye[2] = g1-0.884;
  // Cam dibindeki katlama, kaputun gerisini örter.
  rbox(M.dash,1.057,0.067,0.097,0,b+0.029,g1-0.008,0.017);
  // Fitilin kabine bakan dudağı.
  const y0 = b+0.035, y1 = t-0.055;
  for (const s of S) {
    const edge = (y,q) => [s*(C.sx(y)-0.023),y,mix(C.zR(y),C.zF(y),q)];
    const p = [edge(y0,0.041),edge(y0,0.959),edge(y1,0.959),edge(y1,0.041)];
    tube(bend([p[3],...p,p[0]],0.056).slice(1,-1),0.0165,M.dark,8,true);
    bar([[s*0.478,b+0.017,g1-0.024],[s*0.413,t-0.05,t1+0.004]],0.014,M.dark);
    // Omuz destekleri ve dört noktalı emniyet kemeri
    const sx = s*w*0.47, hip = fl+0.2, sz = g1-1;
    for (const e of S) {
      rbox(M.seat,0.068,0.484,0.139,sx+e*0.166,hip+0.246,sz+0.028,0.033,
        (x,y,z)=>[x-e*y*0.034,y,z-y*0.196]);
      const belt = [[sz+0.05,hip-0.02],[sz+0.105,hip+0.034],[sz+0.044,hip+0.29],
        [sz+0.001,hip+0.514],[sz-0.055,hip+0.553],[sz-0.152,hip+0.524],[g0,0.841]];
      const point = (u,v) => {
        const [z,y] = belt[Math.round(6*v)];
        return [sx+e*(0.043+0.047*sm(v*2))+0.045*(u-0.5),y,z];
      };
      for (const flip of [true,false]) grid(1,6,point,M.red,flip);
      rbox(M.metal,0.056,0.05,0.015,sx+e*0.09,hip+0.397,sz+0.026,0.004);
      rbox(M.dark,0.04,0.02,0.018,sx+e*0.09,hip+0.397,sz+0.026,0.004);
    }
  }
  tube(seq(14,u=>C.fm((u-0.5)*0.864,t-b-0.059,-0.024)),0.015,M.dark,8);
  cross(0.521,0.841,g0+0.018,0.022);
  // Yolcu tutamağı ve sigortalı anahtarlar
  bar([[-0.437,0.593,g1-0.34],[-0.421,0.593,g1-0.413],
    [-0.195,0.593,g1-0.413],[-0.179,0.593,g1-0.341]],0.014,M.two,0.043);
  bar([[-0.381,0.593,g1-0.413],[-0.235,0.593,g1-0.413]],0.018,M.dark);
  rbox(M.two,0.189,0.084,0.059,0.002,0.619,g1-0.387,0.009);
  for (let j=-2;j<=2;j++) {
    const x = 0.002+j*0.033;
    cyl(M.metal,0.011,0.01,x,0.608,g1-0.417,'z',0.011,6);
    tube([[x,0.608,g1-0.42],[x,0.621,g1-0.439]],0.0045,j===-2?M.red:M.dark);
    cyl(j===-2 ? M.red : j===1 ? M.amber : M.inner,0.005,0.006,x,0.641,g1-0.417,'z',0.005,10);
  }

  // Taban ve iki bölme. Orta tünel için tabanı katla.
  const floor = [[-w,fl],[-0.14,fl],[-0.094,fl+0.06],[0.094,fl+0.06],[0.14,fl],[w,fl]];
  for (const d of S) grid(5,1,(u,v) => {
    const [x,y] = floor[Math.round(u*5)];
    return [x,y+(!v && abs(x)<0.1 ? 0.055 : 0),mix(g0,g1,v)];
  },d>0 ? M.carpet : M.inner,d>0);
  for (const z of [g0,g1]) rbox(M.dark,2*w,b-fl+0.036,0.034,0,(b+fl)/2-0.006,z,0.012);

  const sheet = (points,x,depth,m) => {
    const shape = new T.Shape(points.map(p => new T.Vector2(...p)));
    const geo = new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
    add(geo.rotateY(-PI/2).translate(x+depth/2,0,0),m,0.92);
  };
  const high = t+0.001, tw = C.wt+0.012;
  for (const s of S) {
    sheet([[g0,fl-0.026],[g1,fl-0.026],[g1,b],[g0,b]],s*w,0.022,M.two);
    const bottom = [s*w,fl-0.018,g0], foot = [s*w,fl-0.018,g1];
    const back = [s*tw,high,t0], front = [s*tw,high,t1];
    const shoulder = [s*(w+0.019),b,g0], dash = [s*(w+0.019),b,g1];
    bar([bottom,shoulder,back,front,dash,foot],0.031,M.body,0.084);
    bar([bottom,foot],0.032);
    bar([shoulder,dash],0.028);
    bar([shoulder,[s*(w+0.025),fl+0.048,-0.234],[s*(w+0.025),fl+0.048,0.032],dash],0.025,M.body);
    // Sökülebilir yarış panosu. İki yanda rakamlar düz okunur.
    const tag = (path,off,m) => sheet(path.map(([x,y])=>[-0.1-s*(x+0.17*y),0.489+y]),s*(w+off),0.003,m);
    tag([[-0.161,-0.109],[0.135,-0.109],[0.157,-0.086],[0.157,0.114],[-0.143,0.114],[-0.161,0.096]],0.0125,M.white);
    tag([[-0.111,0.057],[-0.086,0.085],[0.01,0.085],[0.01,0.05],[-0.063,0.05],[-0.073,0.04],
      [-0.073,0.016],[-0.008,0.016],[0.014,-0.005],[0.014,-0.064],[-0.008,-0.086],
      [-0.089,-0.086],[-0.111,-0.064]],0.0155,M.dark);
    tag([[-0.073,-0.014],[-0.023,-0.014],[-0.023,-0.054],[-0.073,-0.054]],0.0185,M.white);
    tag([[0.03,0.057],[0.072,0.085],[0.102,0.085],[0.102,-0.086],[0.06,-0.086],
      [0.06,0.038],[0.03,0.021]],0.0155,M.dark);
    for (const z of [g0+0.065,g1-0.065]) {
      for (const y of [0.294,0.476]) cyl(M.metal,0.009,0.008,s*(w+0.013),y,z,'x',0.009,6);
    }
    for (const d of S) {
      const z = d>0 ? g1-0.04 : g0+0.04;
      const strip = (h,mat) => sheet([[z,h],[z-d*0.201,h+0.001],[z-d*0.24,h+0.033],[z,h+0.033]],
        s*(w+0.012),0.003,mat);
      strip(0.328,M.body);
      strip(0.378,M.metal);
    }
    bar([bottom,[s*(X-0.032),base+0.037,g0+0.14],[s*(X-0.032),base+0.037,g1-0.14],foot],0.029,M.two);
    // Arka üçgen
    const end = [s*0.409,0.61,zr+0.047];
    bar([[s*tw,high-0.026,t0+0.016],end,[s*0.292,0.376,zr+0.016]],0.029,M.body);
    bar([bottom,[s*0.26,0.391,-1.083],[s*0.264,0.496,-1.25],[s*0.283,0.376,zr+0.016]],0.025);
    bar([bottom,end],0.024);
    bar([shoulder,end],0.024);
    bar([[s*tw,high-0.02,t0-0.018],[-s*w,b,g0-0.022]],0.02);
  }
  for (const z of [t0,t1]) cross(tw-0.002,high-0.007,z+(z<0?0.026:-0.026),0.028,M.body);
  cross(0.41,0.61,zr+0.047);
  cross(w,b,g0-0.022);

  // Köşe levhaları ve eşik tutamakları.
  for (const s of S) {
    const x = s*(w+0.014);
    for (const d of S) {
      const z = d>0 ? g1 : g0;
      sheet([[z-d*0.024,b-0.017],[z-d*0.198,b-0.021],[z-d*0.055,b-0.117],[z-d*0.024,b-0.142]],x,0.008,M.two);
      for (let j=0;j<3;j++) {
        const r = 0.018-j*0.003;
        cyl(M.inner,r,0.009,x,b-0.056,z-d*(0.057+j*0.04),'x',r,12);
      }
    }
    bar([[s*0.593,0.196,-0.061],[s*0.61,0.269,-0.042],[s*0.61,0.269,0.042],
      [s*0.593,0.196,0.061]],0.012,M.red,0.038);
  }
  // Tavanın ön kenarına iki ayaktan bağlı ince LED bar.
  const lightZ = t1+0.065, lightH = t-0.012;
  rbox(M.two,0.833,0.086,0.084,0,lightH,lightZ,0.014);
  rbox(M.inner,0.796,0.06,0.014,0,lightH,lightZ+0.041,0.005);
  for (const s of S) {
    bar([[s*0.465,t-0.044,t1+0.028],[s*0.395,lightH,lightZ]],0.016);
    cyl(M.metal,0.012,0.014,s*0.415,lightH,lightZ,'x',0.012,6);
    for (let j=0;j<9;j++) {
      const x = s*(0.023+j*0.043);
      cyl(M.metal,0.018,0.01,x,lightH,lightZ+0.05,'z',0.019,10);
      cyl(j>=7?M.amber:M.lamp,0.012,0.004,x,lightH,lightZ+0.056,'z',0.012,10);
    }
  }
  // Gövdeye bağlı aynalar
  for (const s of S) {
    const x = s*0.655;
    bar([[s*0.565,0.709,g1-0.026],[x,0.755,g1-0.036]],0.012);
    rbox(M.dark,0.123,0.104,0.054,x,0.78,g1-0.04,0.021);
    rbox(M.chrome,0.102,0.08,0.008,x,0.78,g1-0.067,0.003);
  }
  // Daralan burun. Omuz ve orta kabartma aynı sacın kıvrımları.
  const tip = zf-0.119;
  const width = z => w-0.253*sm((z-g1)/0.665);
  const top = z => hood-0.029-0.089*((z-g1)/(tip-g1))**1.55;
  const low = z => fl-0.014+0.205*sm((z-g1)/0.67);
  const skin = [], cap = [];
  for (const s of S) {
    const section = z => {
      const x = width(z), y = top(z), l = low(z);
      return [[0,l],[0.78*x,l],[x,l+0.048],[x,y-0.044],[x-0.038,y-0.01],
        [x*0.65,y],[x*0.54,y+0.022],[0,y+0.028]].map(([a,h]) => [s*a,h,z]);
    };
    const rows = seq(32,u => section(mix(g1,tip,u)));
    for (let j=0;j<7;j++) {
      for (let i=0;i<32;i++)
        quad(skin,rows[i][j],rows[i][j+1],rows[i+1][j+1],rows[i+1][j],s<0);
      tri(cap,[0,top(tip)-0.046,tip],rows[32][j],rows[32][j+1],s<0);
    }
    bar([[s*w,b,g1],[s*0.415,0.601,ax-0.19],[s*0.411,0.6,ax+0.098],[s*0.32,0.37,zf-0.01]],0.025,M.body);
    bar([[s*w,fl-0.018,g1],[s*0.294,0.45,ax-0.29],[s*0.411,0.601,ax-0.16]],0.025);
  }
  raw(skin,M.body,0.92);
  raw(cap,M.two);
  // Kaputun boyuna katı, orta ısı çıkışı ve mandallar.
  const hoodY = (x,z) => top(z)+0.028-0.006*abs(x)/(width(z)*0.54);
  for (const s of S) {
    tube(seq(18,u => {
      const z = mix(g1+0.058,tip-0.016,u);
      return [s*0.65*width(z),top(z)+0.001,z];
    }),0.0032,M.dark,6);
    for (const z of [g1+0.138,tip-0.15]) {
      const x = s*width(z)*0.445, y = hoodY(x,z);
      cyl(M.two,0.027,0.01,x,y+0.002,z,'y');
      cyl(M.metal,0.013,0.011,x,y+0.008,z,'y',0.013,6);
      bar([[x,y+0.013,z],[x+s*0.014,y+0.005,z+0.048]],0.003,M.chrome);
    }
    for (let j=0;j<5;j++) {
      const a = g1+0.073+j*0.053;
      grid(4,4,(u,v)=>{
        const z = a+0.029*u+0.043*v, y = top(z)-0.147-(0.116-0.011*j)*v;
        return [s*(width(z)+0.0025+0.009*sin(PI*u)),y,z];
      },M.inner,s<0);
    }
  }
  const scoop = (u,v,h) => {
    const z = g1+0.124+v*0.363, x = (u-0.5)*(0.326-0.121*v);
    return [x,hoodY(x,z)+h,z];
  };
  grid(8,16,(u,v)=>scoop(u,v,0.0016),M.two,true);
  for (let j=0;j<7;j++) grid(8,3,(u,v)=>scoop(0.055+0.89*u,
    0.052+0.13*j+v*0.108,[0.003,0.015,0.012,0.003][Math.round(v*3)]),M.dark,true,0.88);
  // Yay üst bağlantıları
  for (const [a,d] of [[P.f,1],[P.r,-1]]) {
    const x = P.track*0.368*(a.type ? a.inset : 0.66);
    for (const s of S) {
      bar([[s*x,0.549,d*ax],[s*x,0.58,d*ax],[s*x,0.58,d*(ax-0.16)]],0.024,M.two);
    }
    if (d<0) cross(x,0.58,d*(ax-0.16),0.024);
  }
  // Kutu profili köşeden dolaştır, kollara doğru incelt.
  function bumper(d,y) {
    const z = d>0 ? zf : zr, a = d>0 ? 0.304 : 0.254;
    const path = [[0,0,0,1],[0.111,0,0,1],[a-0.058,0,0,1],...seq(9,u=>{
      const q = u*PI/2;
      return [a+0.082*sin(q),0.082*(cos(q)-1),sin(q),cos(q)];
    }),[a+0.082,-0.111,1,0]];
    const profile = [[-0.064,-0.037],[-0.047,-0.06],[-0.023,-0.06],[-0.003,-0.037],
      [0,0.032],[-0.012,0.052],[-0.057,0.052],[-0.064,0.045]];
    const A = [];
    for (const s of S) {
      const rows = path.map(([x,q,nx,nz]) => profile.map(([off,h]) =>
        [s*(x+nx*off),y+h*(1-nx*0.31)+0.016*nx,z+d*((q+off)*(d>0?1:0.62)+0.017) - (d<0 ? 0.034*(1-sm((x-0.111)/0.14)) : 0)]));
      const end = rows.at(-1);
      for (let i=0;i<profile.length;i++) {
        const j = (i+1)%profile.length;
        for (let l=1;l<rows.length;l++) {
          const p = rows[l-1], q = rows[l];
          quad(A,p[i],q[i],q[j],p[j],s!==d);
        }
        tri(A,[s*(a+0.05),y+0.014,z-d*(d>0?0.094:0.052)],end[i],end[j],s===d);
      }
    }
    raw(A,M.two,0.86);
  }
  k.kap('on', true); bumper(1,0.36); k.kap();
  k.kap('arka', true); bumper(-1,0.367); k.kap();
  // Alın koruması, dört optikli LED'ler ve petekli hava girişi.
  const lightY = 0.552, face = tip+0.012;
  const guard = s => [[s*0.347,0.38,zf-0.019],[s*0.301,0.626,zf-0.057]];
  bar([...guard(-1),...guard(1).reverse()],0.024,M.body,0.066);
  rbox(M.inner,0.561,0.117,0.034,0,lightY,tip+0.002,0.022);
  for (let i=-4;i<=4;i++) {
    const x = i*0.034;
    for (let j=0;j<3;j++) {
      const y = 0.515+j*0.03+abs(i%2)*0.015;
      const point = n => [x+0.019*cos(PI*n/3),y+0.016*sin(PI*n/3),face+0.009];
      for (let n=0;n<3;n++) tube([point(n),point(n+1)],0.002,M.two,5);
    }
  }
  for (const s of S) {
    const x = s*0.221;
    bar([[s*0.235,0.568,tip-0.073],[s*0.284,0.615,zf-0.058]],0.018);
    cyl(M.dark,0.063,0.06,x,lightY,face+0.016,'z',0.06,32);
    ring(M.metal,0.051,0.004,x,lightY,face+0.046,28);
    for (const a of S) for (const h of S) {
      const q = x+a*0.018, y = lightY+h*0.018;
      cyl(M.chrome,0.016,0.005,q,y,face+0.048,'z',0.017,12);
      cyl(M.lamp,0.011,0.006,q,y,face+0.051,'z',0.012,10);
    }
    cyl(M.lens,0.046,0.01,x,lightY,face+0.051,'z',0.045,24);
  }

  // Tambur, sarılı çelik tel, redüktör ve öndeki kılavuz.
  const wz = zf-0.047;
  cyl(M.dark,0.041,0.203,0,0.457,wz,'x');
  for (let j=-9;j<=9;j++)
    add(new T.TorusGeometry(0.042,0.0048,6,18).rotateY(PI/2).translate(j*0.01,0.457,wz),M.metal,0.4);
  for (const s of S) {
    cyl(M.dark,0.054,0.115,s*0.153,0.457,wz,'x');
    cyl(M.two,0.061,0.017,s*0.102,0.457,wz,'x');
    cyl(M.metal,0.046,0.014,s*0.211,0.457,wz,'x');
    rbox(M.dark,0.05,0.06,0.076,s*0.154,0.421,wz,0.004);
  }
  rbox(M.metal,0.28,0.074,0.036,0,0.36,zf+0.026,0.017);
  rbox(M.inner,0.194,0.034,0.015,0,0.36,zf+0.041,0.007);
  for (const s of S) {
    cyl(M.dark,0.01,0.01,s*0.115,0.36,zf+0.045,'z',0.01,6);
    const x = s*0.234;
    rbox(M.metal,0.036,0.072,0.073,x,0.35,zf+0.033,0.009);
    cyl(M.dark,0.014,0.094,x,0.35,zf+0.054,'x',0.014,10);
    bar([[x-0.03,0.35,zf+0.054],[x-0.037,0.278,zf+0.079],
      [x+0.037,0.278,zf+0.079],[x+0.03,0.35,zf+0.054]],0.011,M.red,0.036);
  }
  // Yakıt hücresi, iki çelik kuşak ve doldurma ağzı.
  rbox(M.metal,0.54,0.228,0.349,0,0.514,-1.017,0.024);
  cross(0.322,0.392,-1.03,0.023);
  for (const s of S) {
    const x = s*0.167;
    rbox(M.dark,0.042,0.236,0.36,x,0.514,-1.017,0.005);
    for (const h of [0.437,0.588]) cyl(M.chrome,0.008,0.006,x,h,-1.198,'z',0.008,6);
  }
  cyl(M.two,0.072,0.019,0,0.632,-0.967,'y');
  cyl(M.red,0.046,0.025,0,0.648,-0.967,'y',0.046,12);
  // Eğik radyatörde fan, muhafaza ve petek aynı düzlemi izler.
  const angle = 0.78;
  function radiator(geo,m) {
    add(geo.rotateX(angle).translate(0,0.818,-1.231),m,0.65);
  }
  const rail = (x,y,z,a,h,d,m) => radiator(new T.BoxGeometry(a,h,d).translate(x,y,z),m);
  rail(0,0,0,0.728,0.447,0.074,M.inner);
  for (let i=-11;i<=11;i++) rail(0,0.016*i,-0.038,0.68,0.004,0.004,M.metal);
  for (const s of S) {
    rail(0,0.203*s,-0.004,0.738,0.035,0.096,M.metal);
    rail(s*0.356,0,-0.005,0.033,0.394,0.098,M.two);
    const x = s*0.168;
    for (const [R,r,z,m] of [[0.148,0.015,-0.052,M.two],[0.147,0.005,-0.068,M.metal],
      [0.099,0.004,-0.081,M.two]]) {
      radiator(new T.TorusGeometry(R,r,7,32).translate(x,0,z),m);
    }
    for (let i=0;i<9;i++) {
      const blade = [];
      const at = (u,v) => {
        const a = i*PI*2/9+0.47*u*u+(0.55-0.26*u)*v, r = 0.029+u*0.105;
        return [x+r*cos(a),r*sin(a),-0.047-0.018*v];
      };
      for (let j=0;j<5;j++) quad(blade,at(j/5,0),at((j+1)/5,0),at((j+1)/5,1),at(j/5,1),true);
      const g = new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(blade,3));
      radiator(g,M.two);
    }
    for (let i=0;i<5;i++)
      radiator(new T.BoxGeometry(0.014,0.145,0.014).translate(0,0.077,-0.077)
        .rotateZ(i*PI*2/5).translate(x,0,0),M.dark);
    for (const [r,l,z,m] of [[0.043,0.058,-0.062,M.dark],[0.027,0.01,-0.092,M.metal]])
      radiator(new T.CylinderGeometry(r,r,l,18).rotateX(PI/2).translate(x,0,z),m);
    bar([[s*0.363,0.928,-1.115],[s*0.438,0.928,-1.115]],0.021);
    bar([[s*0.347,0.94,-1.063],[s*0.38,0.883,-0.963],[s*0.36,0.46,-0.971],
      [s*0.277,0.324,g0]],0.024,M.dark);
    bar([[s*0.411,0.576,-ax],[s*0.409,0.61,zr+0.047]],0.024);
    bar([[s*0.411,0.58,0.16-ax],[s*0.46,0.626,-1.215]],0.021);

    // Korumalı stoplar
    const lx = s*0.248;
    rbox(M.dark,0.168,0.083,0.061,lx,0.594,zr+0.027,0.018);
    rbox(M.red,0.127,0.049,0.023,lx,0.595,zr-0.006,0.01);
    for (const a of S) rbox(M.red,0.085,0.01,0.006,lx,0.595+0.012*a,zr-0.019,0.002);
  }
  rbox(M.dark,0.124,0.087,0.028,0,0.363,zr-0.052,0.008);
  ring(M.red,0.032,0.01,0,0.359,zr-0.068,20);
};
