'use strict';

(globalThis.OTO ||= {}).trophy = k => {
  const { T, P, M, S, X, base, hood, roof, zf, zr, ax, ar, group, mix, sm, cl,
    raw, quad, tri, grid, tube, bend, rbox, cyl, ring, cabin, mirror, add } = k;
  const { abs, max, min, PI, sin, cos, sqrt, hypot } = Math;
  const seq = (n, f) => Array.from({ length: n+1 }, (_, i) => f(i/n, i));
  const bar = (a, b, r = 0.023, m = M.dark) => tube([a,b], r, m, 10);
  const rail = (pts, r, m = M.dark, turn = 0.09) => tube(bend(pts, turn), r, m, 12);
  const b = hood + 0.022, t = roof - 0.058, w = 0.75;
  const g0 = -0.537, g1 = 0.813, t0 = -0.405, t1 = 0.315;
  const ic = { z0: g0+0.026, z1: g1-0.026, zs: g0, fl: base+0.075,
    F: () => ic.fl, xw: () => w-0.022 };

  // Tekerin tam sıkışmadaki izdüşümü ve fiberglas omuzlar.
  const sill = base+0.062;
  const end = z => z > 0 ? zf : zr;
  const bump = z => (z > 0 ? P.f : P.r).bump/1000 + 0.05;
  const dist = z => abs(z) - ax;
  const arch = z => {
    const d = abs(dist(z)), r = z>0 ? ar-0.01 : ar-0.025;
    const h = bump(z) + sqrt(max(0, r*r - d*d));
    const lower = mix(sill, z > 0 ? 0.408 : 0.31, sm((dist(z)-0.3)/0.33));
    return mix(h, lower, sm((d-r)/0.084));
  };
  const swell = z => sm((abs(z)-0.49)/0.894);
  const fall = z => sm((dist(z)-0.02)/(abs(end(z))-ax-0.02));
  const shoulder = z => b - 0.006 + (z > 0 ? 0.273 : 0.336)*swell(z)
    - (z > 0 ? 0.276 : 0.228)*fall(z);
  const width = z => X - 0.122 + 0.15*swell(z) - 0.075*fall(z);
  const side = (z,y) => {
    const a = cl((shoulder(z)-y)/0.58,0,1);
    return width(z) - 0.055*a**3 - 0.017*sm((0.245-y)/0.09)
      + 0.013*sm((arch(z)+0.045-y)/0.045)*swell(z);
  };
  const front = z => cl((z-g1)/(zf-g1),0,1);
  const topY = (x,z) => b + 0.012 - 0.084*front(z)**1.65 + (0.098*sm((z-g1)/0.48)*(1-fall(z))-0.014)*(x/0.53)**2
    + 0.044*sm((z-g1)/0.34)*sm((zf-z)/0.31)*sm((0.406-abs(x))/0.126);
  const faceZ = (x,y) => zf - 0.05*(x/0.86)**2 - 0.162*(y-0.42);
  const pt = (x,y,z) => [x,y,z + (faceZ(x,y)-zf)*sm((z-zf+0.135)/0.135)];
  const section = (z,bed = z < rear) => {
    const e = arch(z), h = shoulder(z), a = width(z);
    const row = [0,0.017,0.05,0.13,0.28,0.48,0.7,0.88,1].map(u => {
      const y = mix(e,h-0.055,u);
      return pt(side(z,y),y,z);
    });
    for (const [dx,dy] of [[0.003,0.031],[0.012,0.014],[0.029,0.004],[0.051,0]])
      row.push(pt(a-dx,h-dy,z));
    if (bed) {
      row.push(pt(a-0.132,h-0.005,z),pt(a-0.152,h-0.017,z),pt(a-0.157,h-0.052,z));
    } else {
      const flat = 0.53, y = topY(flat,z);
      for (const q of [0.19,0.39,0.56,0.72,0.88,1]) {
        const x = mix(a-0.051,flat,q);
        row.push(pt(x,mix(h,y,sm(q**1.65)),z));
      }
      for (let i=1;i<=12;i++) {
        const x = flat*(1-i/12);
        row.push(pt(x,topY(x,z),z));
      }
    }
    return row;
  };

  const rear = g0-0.04;
  const Z = [...seq(68,u=>mix(zr,zf,u)),rear,ic.z0,ic.z1,g0,g1];
  for (const d of S) {
    Z.push(...seq(38,u=>d*ax+(d>0 ? ar-0.01 : ar-0.025)*cos(PI*u)));
    for (const e of S) for (const o of [0.008,0.022,0.044,0.064,0.081,0.092])
      Z.push(d*ax+e*((d>0 ? ar-0.01 : ar-0.025)+o));
  }
  const zs = Z.sort((a,c)=>a-c).filter((z,i)=>!i || z-Z[i-1]>0.0001);
  const skin = [], liner = [], trim = [], carpet = [];
  const both = (A,...q) => { quad(A,...q); quad(A,...q,true); };
  for (const s of S) {
    const at = ([x,y,z]) => [s*x,y,z];
    const rows = zs.map(z=>section(z).map(at));
    for (let j=1;j<zs.length;j++) {
      const z = zs[j-1], zz = zs[j], mid = (z+zz)/2;
      const p = rows[j-1], q = rows[j], open = mid>ic.z0 && mid<ic.z1;
      const n = mid<rear || open ? 12 : p.length-1;
      if (mid<rear) {
        const rim = l => section(l,true).map(at);
        const a = rim(z), c = rim(zz);
        for (let i=12;i<15;i++) quad(skin,a[i],a[i+1],c[i+1],c[i],s<0);
        both(liner,a[15],c[15],q[12],p[12]);
      }
      for (let i=0;i<n;i++) quad(skin,p[i],p[i+1],q[i+1],q[i],s<0);
      const inLip = ([x,y,l]) => [x-s*0.036,y+0.004,l];
      both(liner,p[0],q[0],inLip(q[0]),inLip(p[0]));
      if (mid < rear) {
        const under = r => [r[12][0],r[12][1]-0.023,r[12][2]];
        both(liner,inLip(p[0]),under(p),under(q),inLip(q[0]));

      } else if (open) {
        const inside = (l,y) => [s*ic.xw(),y,l];
        both(trim,p[12],q[12],inside(zz,b-0.012),inside(z,b-0.012));
        both(trim,inside(z,b-0.012),inside(zz,b-0.012),inside(zz,ic.fl),inside(z,ic.fl));
        both(carpet,inside(z,ic.fl),inside(zz,ic.fl),[0,ic.fl,zz],[0,ic.fl,z]);
      } else if (z>0) {
        const back = r => [s*0.49,min(r[0][1],0.566),min(r[0][2],zf-0.093)];
        const under = r => [s*0.751,min(r[0][1]+0.01,r[14][1]-0.026),min(r[0][2],zf-0.079)];
        both(liner,inLip(p[0]),inLip(q[0]),under(q),under(p));
        both(liner,under(p),under(q),back(q),back(p));
        both(liner,back(p),back(q),[s*0.49,0.616,min(zz,zf-0.093)],[s*0.49,0.616,min(z,zf-0.093)]);
      }
      if (mid>=rear && mid<ax-ar-0.092)
        both(liner,p[0],q[0],[0,sill,zz],[0,sill,z]);
    }
    // Uç kesitlerde kaput ve çamurluğu aynı düğümlerde kapat.
    const nose = rows.at(-1);
    const toe = ([x]) => [x,nose[0][1],faceZ(x,nose[0][1])];
    for (let j=0;j<8;j++) tri(skin,toe(nose[8]),nose[j],nose[j+1],s<0);
    for (let i=8;i<nose.length-1;i++) {
      quad(skin,toe(nose[i+1]),toe(nose[i]),nose[i],nose[i+1],s<0);
    }
    const tail = rows[0];
    for (let i=0;i<12;i++) {
      const inside = ([,y,z]) => [s*(width(z)-0.143),y,z];
      quad(skin,inside(tail[i]),tail[i],tail[i+1],inside(tail[i+1]),s>0);
    }
  }
  for (const z of [ic.z0,ic.z1,rear]) {
    const y = z===rear ? sill : ic.fl;
    both(z===rear ? liner : trim,[-w,y,z],[w,y,z],[w,b,z],[-w,b,z]);
  }
  raw(skin,M.body,0.76);
  raw(liner,M.inner);
  raw(trim,M.trim);
  raw(carpet,M.carpet);

  const C = cabin({ ic,b,t,g0,g1,t0,t1,w,rows:1,tum:0.15,bow:0.045,
    win:[[0.115,0.918,0.058]],roofM:M.two,crown:0.018,rearIn:0.102 });

  // cabin tüm camları tek ağda toplar. Yalnız ön ve arka camı tut.
  group.addEventListener('added', function openSides() {
    group.removeEventListener('added',openSides);
    const g = group.children.find(o=>o.material===M.glass).geometry;
    const {position,normal} = g.attributes;
    const p = [], n = [];
    for (let i=0;i<position.count;i+=3) if (abs(normal.getX(i))<0.8) {
      p.push(...position.array.subarray(i*3,i*3+9));
      n.push(...normal.array.subarray(i*3,i*3+9));
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  });
  for (const s of S) {
    const net = (u,v) => {
      const y = mix(b+0.028,t-0.048,v);
      return [s*(C.sx(y)-0.016),y,mix(C.zR(y),C.zF(y),mix(0.115,0.918,u))];
    };
    // Yassı pencere kayışları, iki yüzden görünür.
    for (const flip of [false,true]) {
      for (let i=1;i<11;i++) grid(1,6,(u,v)=>net((i+0.24*(u-0.5))/11,v),M.dark,flip);
      for (let j=1;j<6;j++) grid(1,1,(u,v)=>{
        const p = net(u,(j+0.21*(v-0.5))/6);
        p[0]+=s*0.002;
        return p;
      },M.dark,flip);
    }
    mirror(s,w,b+0.074,g1-0.115);
    rail([[s*0.64,sill,-0.887],[s*0.81,0.135,-0.787],[s*0.81,0.135,0.777],[s*0.64,sill,0.886]],0.029);
  }

  // Kasa açık, iki ana kiriş ve kabin arkasında üçgen kafes.
  const hoop = [0.605,1.235,-0.59], pivot = [0.76,0.965,-1.235];
  const tail = [0.674,0.402,zr+0.085];
  const cross = ([x,y,z],r) => bar([-x,y,z],[x,y,z],r);
  for (const s of S) {
    const at = ([x,y,z]) => [s*x,y,z];
    const foot = at([0.56,0.12,-0.61]);
    bar(foot,at(hoop),0.03);
    bar(at(hoop),at(pivot),0.03);
    bar(at(pivot),at([0.79,0.775,zr+0.06]),0.027);
    bar(foot,at(pivot));
    bar(foot,at([0.375,0.705,-1.53]),0.03);
    bar(at([0.375,0.705,-1.53]),at([0.375,0.402,zr+0.085]),0.03);
    bar(at([0.375,0.705,-1.53]),at(pivot),0.024);
    bar(at([0.79,0.775,zr+0.06]),at(tail),0.025);
    bar(at(hoop),at([-0.6,0.736,-0.61]),0.02);
  }
  cross(hoop,0.03);
  cross(pivot,0.028);
  cross(tail,0.028);
  cross([0.375,0.705,-1.53],0.029);

  // Ön şasi uçları ve kavisli koruma borusu.
  const fy = 0.345, fz = zf+0.042;
  k.kap('on', true);
  rail([[-0.77,0.407,zf-0.071],[-0.78,fy,fz-0.024],[-0.48,fy,fz],
    [0.48,fy,fz],[0.78,fy,fz-0.024],[0.77,0.407,zf-0.071]],0.036,M.metal,0.12);
  rail([[-0.421,fy,fz],[-0.342,0.636,zf+0.004],[0.342,0.636,zf+0.004],[0.421,fy,fz]],0.022,M.dark);
  k.kap();
  for (const s of S) {
    bar([s*0.56,base+0.012,zf-0.145],[s*0.415,fy,fz],0.032);
    bar([s*0.405,fy,fz],[s*0.37,0.57,zf-0.15],0.028);
    bar([s*0.56,base+0.012,zr+0.145],[s*0.674,0.402,zr+0.085],0.032);
    rail([[s*0.56,0.113,0.85],[s*0.45,0.565,1.128],[s*0.45,0.579,1.785],[s*0.4,fy,fz]],0.027);
  }
  k.kap('arka', true);
  rail([[-0.74,0.425,zr+0.075],[-0.73,0.358,zr-0.047],[0.73,0.358,zr-0.047],
    [0.74,0.425,zr+0.075]],0.036,M.dark);
  k.kap();
  // Kızağın yanları yukarı kıvrılır.
  const skid = [[0.506,0.1,zf-0.38],[0.561,0.095,zf-0.106],[0.524,0.116,zf-0.004],
    [0.477,0.31,fz+0.01],[0.482,fy,fz+0.002]];
  for (const flip of [true,false]) grid(16,4,(u,v)=>{
    const [a,y,z] = skid[Math.round(v*4)], q = 2*u-1;
    return [q*a,y+0.05*q**8,z-0.049*q**8];
  },M.metal,flip);


  // Burun içine oturan basık paneller. Uçlarda yukarı kırılan farlar.
  const face = (x,y,o) => [x,y,faceZ(x,y)+o];
  function panel(map,m,x,y,a,h,r,off,depth,flip=false) {
    const n = max(3,Math.ceil(a/0.055));
    const at = (u,v,o) => {
      const f = v<0.5 ? -1 : 1, q = PI/2*(v<0.5 ? 1-v*7/3 : (v*7-4)/3);
      return map(x+(2*u-1)*(a-r+r*cos(q)),y+f*(h-r+r*sin(q)),o);
    };
    grid(n,7,(u,v)=>at(u,v,off),m,flip);
    for (const e of [0,1]) {
      grid(n,1,(u,v)=>at(u,e,off-depth*v),m,flip === Boolean(e));
      grid(7,1,(u,v)=>at(e,u,off-depth*v),m,flip !== Boolean(e));
    }
  }
  const grille = (x,y,o) => face(x*(1+0.52*(y-0.49)),y,o);
  panel(grille,M.dark,0,0.491,0.455,0.127,0.046,0.013,0.052);
  panel(grille,M.metal,0,0.49,0.437,0.114,0.038,0.02,0.01);
  panel(grille,M.inner,0,0.49,0.424,0.104,0.034,0.022,0.004);
  for (let i=-3;i<=3;i++) {
    const y = 0.49+0.026*i;
    grid(14,3,(u,v)=>{
      const [dy,d] = [[-0.007,0.021],[-0.002,0.034],[0.003,0.034],[0.009,0.021]][Math.round(v*3)];
      return grille(0.416*(2*u-1),y+dy,d);
    },M.dark,false,0.91);
  }
  for (const s of S) {
    const light = (x,y,o) => face(x,y+0.148*(s*x-0.61),o);
    panel(light,M.inner,s*0.645,0.538,0.162,0.069,0.026,0.008,0.014);
    panel(light,M.metal,s*0.644,0.538,0.149,0.057,0.018,0.012,0.006);
    panel(light,M.dark,s*0.64,0.54,0.145,0.051,0.014,0.015,0.005);
    for (const a of [0.55,0.661]) {
      const [x,y,z] = light(s*a,0.547,0.023);
      cyl(M.chrome,0.036,0.016,x,y,z,'z',0.039,16);
      cyl(M.lamp,0.026,0.01,x,y,z+0.009,'z',0.022,16);
    }
    panel(light,M.amber,s*0.753,0.538,0.016,0.041,0.009,0.03,0.016);
    panel(light,M.lamp,s*0.615,0.502,0.103,0.005,0.004,0.027,0.012);
    panel(light,M.lens,s*0.64,0.54,0.145,0.051,0.014,0.042,0.026);
  }
  // İnce far rampası.
  const ly = C.roofY+0.054, lz = C.L1-0.092;
  rbox(M.dark,1.205,0.089,0.094,0,ly,lz,0.019);
  for (const s of S) {
    rbox(M.metal,0.038,0.069,0.082,s*0.55,ly-0.058,lz,0.006);
    cyl(M.rim,0.016,0.026,s*0.602,ly,lz,'x',0.016,12);
  }
  for (let j=0;j<18;j++) {
    const x = (j-8.5)*0.064;
    rbox(M.chrome,0.059,0.054,0.012,x,ly,lz+0.047,0.005);
    cyl(M.lamp,0.021,0.006,x,ly,lz+0.054,'z',0.014,8);
  }
  rbox(M.lens,1.162,0.066,0.014,0,ly,lz+0.056,0.004);


  // Şasiye eğik oturan ikiz stepneler. Yerel derinlik dışarıya doğru.
  for (const s of S) {
    const c = 0.73, h = sqrt(1-c*c);
    const at = (x,y,d) => [s*0.382-x,0.863+c*y+h*d,-1.81+h*y-c*d];
    function lathe(m,profile,n=32) {
      grid(n,profile.length-1,(u,v)=>{
        const [r,d] = profile[Math.round(v*(profile.length-1))];
        return at(r*cos(2*PI*u),r*sin(2*PI*u),d);
      },m,false,0.74);
    }
    lathe(M.tyre,[[0.168,-0.103],[0.235,-0.131],[0.303,-0.128],
      [0.342,-0.103],[0.353,-0.066],[0.353,0.066],[0.342,0.103],
      [0.303,0.128],[0.235,0.131],[0.176,0.109],[0.164,0.084]]);
    const blocks = [];
    for (let i=0;i<26;i++) for (const j of S) {
      const a = (i+j*0.135)*PI/13;
      const lug = (q,d,r) => {
        const angle = a+q*(r>0.36?0.061:0.076)+0.047*d;
        const R = r-0.014*max(0,d-0.6)/0.4;
        return at(R*cos(angle),R*sin(angle),j*(d*0.122-0.004));
      };
      const row = d => [lug(-1,d,0.34),lug(-1,d,0.369),lug(1,d,0.369),lug(1,d,0.34)];
      const a0 = row(0), a1 = row(0.67), a2 = row(1);
      for (const [l,r] of [[a0,a1],[a1,a2]]) for (let k=0;k<3;k++)
        quad(blocks,l[k],l[k+1],r[k+1],r[k],j<0);
      quad(blocks,...a0,j>0);
      quad(blocks,...a2,j<0);
    }
    raw(blocks,M.tyre,0.98);
    lathe(M.dark,[[0,-0.105],[0.17,-0.105],[0.17,0.06],[0,0.06]]);
    lathe(M.rim,[[0.17,0.05],[0.187,0.114],[0.182,0.124],[0.156,0.124],[0.151,0.116],[0.15,0.058]]);
    lathe(M.metal,[[0.062,0.057],[0.061,0.106],[0,0.106]],16);
    for (let i=0;i<6;i++) {
      const a = PI*i/3;
      grid(1,3,(u,v)=>{
        const [r,d] = [[0.045,0.104],[0.076,0.089],[0.145,0.083],[0.159,0.107]][v*3];
        const x = (u-0.5)*(0.048-0.02*v);
        return at(r*cos(a)-x*sin(a),r*sin(a)+x*cos(a),d);
      },M.metal,true);
    }
    // Y kayışları ve orta kilit
    for (const a of [PI/2,7*PI/6,11*PI/6]) {
      const strap = [[0.019,0.119],[0.159,0.133],[0.27,0.14],[0.342,0.126],
        [0.375,0.071],[0.375,-0.069],[0.343,-0.124],[0.18,-0.142],[0,-0.155]];
      for (const flip of [false,true]) grid(1,strap.length-1,(u,v)=>{
        const [r,d] = strap[Math.round(v*(strap.length-1))], x = 0.039*(u-0.5);
        return at(r*cos(a)-x*sin(a),r*sin(a)+x*cos(a),d);
      },M.trim,flip);
    }
    lathe(M.red,[[0.042,0.096],[0.043,0.129],[0.039,0.138],[0,0.138]],16);
    lathe(M.rim,[[0.019,0.133],[0.019,0.144],[0,0.144]],6);
    bar(at(0,0,-0.106),[s*0.375,0.705,-1.53],0.041);

    // Dikey stop yuvaları.
    const back = (x,y,d) => [x,y,zr-d];
    const x = s*0.804;
    panel(back,M.dark,x,0.596,0.059,0.152,0.023,0.014,0.027,true);
    for (const [m,y,r] of [[M.red,0.666,0.062],[M.amber,0.569,0.028],[M.red,0.499,0.034]])
      panel(back,m,x,y,0.046,r,0.012,0.023,0.012,true);
    for (const y of [0.645,0.685,0.498]) {
      bar([x-0.036,y,zr-0.024],[x+0.036,y,zr-0.024],0.0035,M.red);
    }
  }

};
