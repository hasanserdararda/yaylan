'use strict';

(globalThis.OTO ||= {}).klasik = k => {
  const { T, M, S, X, base, hood, roof, zf, zr, ax, ar, P, mix, cl, sm,
    raw, add, quad, tri, grid, tube, cyl, rbox, cabin } = k;
  const { abs, min, max, cos, sin, sqrt, PI } = Math;
  const seq = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i/n, i));
  const pick = (arr, u) => arr[Math.round(u * (arr.length-1))];
  const skin = (rows, m, flip = false, crease = 0.8) =>
    grid(rows.length-1, rows[0].length-1, (u,v) => pick(pick(rows,u),v), m, flip, crease);
  const b = hood + 0.038, t = roof - 0.096, w = X - 0.059;
  const g0 = zr + 0.026, g1 = 0.555, t0 = g0 + 0.008, t1 = g1 - 0.091;
  const post = -0.526, hinge = g1 - 0.055, bulk = g1 + 0.052;
  const grilleZ = zf - 0.155, sill = base + 0.018;
  const ic = { z0: g0 + 0.021, z1: g1 - 0.018, zs: -ax + ar + 0.047,
    fl: base + 0.065, fh: 0.692, F: z => z < ic.zs ? ic.fh : ic.fl, xw: () => w - 0.028 };

  // Açıklıklar, sabit aksın yukarı hareketini de kapsar.
  const foot = z => sill + 0.113*sm((abs(z)-ax-0.39)/0.21);
  const edge = z => {
    const q = abs(abs(z)-ax)/ar;
    return q >= 1 ? foot(z) : 0.21 + 0.47*(1-q**2.32)**(1/2.32);
  };
  const stations = [zr,g0,ic.z0,ic.zs,post,hinge,ic.z1,g1,bulk,grilleZ,zf];
  for (const d of S) {
    stations.push(...seq(34,u => d*ax + (ar-0.00001)*cos(PI*u)));
    for (const s of S) stations.push(d*ax+s*ar,d*ax+s*(ar+0.024));
    for (const r of [0.001,0.003,0.006,0.011,0.018,0.026,0.038,0.055,0.07])
      stations.push((d>0?zf:zr)-d*r);
  }
  const Z = stations.sort((a,b) => a-b).filter((z,i) => !i || z-stations[i-1]>1e-6);
  const arc = (r,d) => r - sqrt(max(0,r*r - max(0,r-d)**2));
  const width = z => X - arc(0.022,z-zr) - arc(0.035,zf-z);
  const wing = z => hood - 0.008 - arc(0.07,zf-z);
  const split = 0.378;

  // Omuz sacı ve iki bağımsız ön çamurluk.
  function section(s,z,front) {
    const a = width(z), h = front ? wing(z) : b, y = edge(z);
    const r = min(front ? 0.08 : 0.103, h-y-0.012);
    const out = [[a-0.004,y],[a+0.002,y+0.005],[a+0.002,y+0.012],[a,y+0.018]];
    out.push(...seq(7,u => [a-0.073*(1-cos(u*PI/2)),h-r*(1-sin(u*PI/2))]));
    out.push([front ? split : min(a-0.074,ic.xw()),h]);
    return out.map(([x,y]) => [s*x,y,z]);
  }
  const wall = (m,z,x,lo,hi,flip) => grid(1,1,(u,v) =>
    [(2*u-1)*x,mix(lo,hi,v),z],m,flip);
  for (const s of S) {
    const back = Z.filter(z => z<=bulk), front = Z.filter(z => z>=bulk);
    skin(back.map(z => section(s,z,false)),M.body,s>0,0.93);
    skin(front.map(z => section(s,z,true)),M.body,s>0,0.93);
    const end = (z,front,x0) => {
      const A = [], rim = section(s,z,front), center = [s*mix(x0,X,0.52),0.4,z];
      rim.push([s*x0,front?wing(z):b,z],[s*x0,foot(z),z]);
      rim.forEach((p,i) => tri(A,center,p,rim[(i+1)%rim.length],front !== (s>0)));
      raw(A,M.body);
    };
    end(zr,false,0);
    end(zf,true,split);
    const curb = section(s,bulk,false).slice(4,-1);
    const ledge = section(s,bulk,true).slice(4,-1);
    skin(curb.map((p,i) => [ledge[i],p]),M.body,s>0);
    skin(front.filter(z => z>=grilleZ).map(z =>
      [[s*split,foot(z),z],[s*split,wing(z),z]]),M.body,s<0);
    const inner = [], liner = [], bottom = [];
    for (let i=1; i<Z.length; i++) {
      const a=Z[i-1], c=Z[i], mid=(a+c)/2;
      const rim = z => [s*(width(z)-0.004),edge(z),z];
      const deep = z => [s*0.355,edge(z),z];
      quad(liner,rim(a),rim(c),deep(c),deep(a),s<0);
      quad(liner,deep(a),deep(c),[s*0.355,foot(c),c],[s*0.355,foot(a),a],s<0);
      if (mid<grilleZ) quad(bottom,[0,foot(a),a],[s*0.355,foot(a),a],
        [s*0.355,foot(c),c],[0,foot(c),c],s<0);
      const x = s*ic.xw();
      if (mid>ic.z0 && mid<ic.z1) {
        const f = ic.F(mid);
        quad(inner,[x,b,a],[x,b,c],[x,f,c],[x,f,a],s>0);
        quad(inner,[0,f,a],[0,f,c],[x,f,c],[x,f,a],s<0);
      } else if (mid<bulk) {
        const cap = z => [s*min(width(z)-0.074,ic.xw()),b,z];
        quad(bottom,[0,b,a],[0,b,c],cap(c),cap(a),s<0);
      }
    }
    raw(inner,M.trim);
    raw(liner,M.inner);
    raw(bottom,M.body);
  }
  wall(M.trim,ic.z0,ic.xw(),ic.fh,b,false);
  wall(M.carpet,ic.zs,ic.xw(),ic.fl,ic.fh,false);
  wall(M.trim,ic.z1,ic.xw(),ic.fl,b,true);
  wall(M.body,bulk,X-0.073,wing(bulk),b,false);
  wall(M.body,grilleZ,split,foot(grilleZ),wing(grilleZ),false);

  // Kaputun menteşeden buruna doğru daralan kıvrımı.
  const nose = grilleZ + 0.046;
  const bonnet = z => hood+0.056-0.012*(z-bulk)-arc(0.053,nose-z);
  const bonnetZ = [bulk,bulk+0.15,nose-0.053,...seq(8,u => nose-0.053+0.053*sin(PI*u/2)).slice(1)];
  const lid = z => {
    const a = mix(0.546,split+0.007,(z-bulk)/(nose-bulk)), h=bonnet(z);
    const row = seq(9,u => [u*(a-0.09),h+0.014*(1-u*u),z]);
    row.push(...seq(5,u => [a-0.09+0.09*sin(PI*u/2),mix(h,0.708,1-cos(PI*u/2)),z]).slice(1));
    return row;
  };
  for (const s of S) {
    const rows = bonnetZ.map(z => lid(z).map(([x,y,z]) => [s*x,y,z]));
    skin(rows,M.body,s<0);
    for (const row of [rows[0],rows.at(-1)])
      skin(row.map(p => [p,[p[0],0.702,p[2]]]),M.body,(row===rows[0])===(s<0));
    skin(rows.map(row => [row.at(-1),[s*split,0.701,row[0][2]]]),M.body,s<0);
  }

  // Pencere kalıpları ve kabin.
  function contour(points,r) {
    return points.flatMap((p,i) => {
      const towards = j => {
        const q = points[(i+j+points.length)%points.length];
        const u = r/Math.hypot(q[0]-p[0],q[1]-p[1]);
        return p.map((x,k) => mix(x,q[k],u));
      };
      const a = towards(-1), c = towards(1);
      return seq(5,u => p.map((x,k) => mix(mix(a[k],x,u),mix(x,c[k],u),u)));
    });
  }
  const windowShape = (a,c,e,lo,hi,r) => contour([[a,lo],[c,lo],[e,hi],[a,hi]],r);
  const cargo = windowShape(g0+0.19,post-0.122,post-0.122,b+0.09,t-0.074,0.087);
  const door = windowShape(post+0.048,hinge-0.044,t1-0.086,b+0.04,t-0.042,0.041);
  const C = cabin({ ic,b,t,g0,g1,t0,t1,w,rows:1,tum:0.048,roofM:M.two,
    win:{map:()=>[cargo,door]}, bow:0, crown:0.022, rearIn:0.07 });

  // Sert tavanın dış sacı, su oluğu ve yuvarlatılmış köşeleri.
  const boxEdge = (a,h,r) => contour([[-a,-h],[a,-h],[a,h],[-a,h]],r);
  const capZ = (t0+t1)/2, capL = (t1-t0)/2, capX = C.wt;
  const capRings = [[-0.022,-0.024], [0.018,-0.024], [0.021,-0.02],
    [0.021,-0.011],[0.019,-0.009],[0.008,-0.009],[0.006,0.02],
    [-0.002,0.046],[-0.02,0.063],[-0.049,0.075],[-0.104,0.082],
    [-0.21,0.091],[-0.34,0.095]].map(([d,y]) =>
    boxEdge(capX+d,capL+d+0.01,0.045+max(0,-d)*0.42).map(([x,z]) => [x,t+y,capZ+z]));
  function wrap(rings,m,flip=false) {
    const rows = rings[0].map((_,i) => rings.map(row => row[i]));
    skin([...rows,rows[0]],m,flip,0.86);
  }
  wrap(capRings,M.two,true);
  const crown = capRings.at(-1), top = [];
  crown.forEach((p,i) => tri(top,p,[0,roof,capZ],crown[(i+1)%crown.length]));
  raw(top,M.two);

  // Arka yan camın çevresi krem. Cam bölmeleri sacın yatıklığını izler.
  const side = (s,z,y,o=0) => [s*(C.sx(y)+o),y,z];
  const panel = windowShape(g0+0.023,post-0.012,post-0.012,b+0.004,t-0.018,0.004);
  for (const s of S) {
    const surround = seq(7,u => cargo.map(([z,y],i) =>
      side(s,mix(z,panel[i][0],u),mix(y,panel[i][1],u),0.0028)));
    wrap(surround,M.two,s<0);
    for (const [z,lo,hi] of [[-1.155,b+0.09,t-0.074],[-0.042,b+0.04,t-0.042]]) {
      tube(seq(5,u => side(s,z,mix(lo,hi,u),-0.009)),0.014,M.dark,8);
      tube(seq(5,u => side(s,z,mix(lo,hi,u),0.004)),0.005,M.metal,6);
    }
  }
  tube([C.fm(0,0.034,-0.01),C.fm(0,t-b-0.048,-0.01)],0.022,M.dark,8);
  tube([C.fm(0,0.03,0.008),C.fm(0,t-b-0.046,0.008)],0.012,M.rim,8);

  // Kaput üstü stepne. Karkas, çapraz sırt dişleri ve baskı pleyti.
  const sz = nose-0.492, sy = bonnet(sz)+0.095, sr = min(P.R*0.9,0.398);
  function revolve(profile,m) {
    add(new T.LatheGeometry(profile.map(([r,h]) => new T.Vector2(r*sr,h*0.86)),48)
      .translate(0,sy,sz),m,0.58);
  }
  revolve([[0.51,-0.083],[0.69,-0.103],[0.85,-0.101],[0.94,-0.082],
    [0.965,-0.057],[0.965,0.057],[0.94,0.082],[0.85,0.101],[0.69,0.103],
    [0.51,0.083],[0.51,-0.083]],M.tyre);
  for (let i=0; i<30; i++) for (const s of S) {
    const a = 2*PI*(i+0.21*s)/30;
    add(new T.BoxGeometry(0.049,0.076,0.022).rotateZ(s*0.38)
      .translate(0,0.037*s,sr-0.011).rotateY(a).translate(0,sy,sz),M.tyre,0.88);
  }
  revolve([[0,-0.079],[0.526,-0.079],[0.536,0.081],[0.551,0.091],
    [0.549,0.099],[0.516,0.099],[0.498,0.09],[0.474,0.023],[0.396,0.018],
    [0.3,0.053],[0.218,0.062],[0,0.062]],M.two);
  for (let i=0; i<8; i++) {
    const a=i*PI/4;
    cyl(M.dark,0.024,0.006,0.15*sin(a),sy+0.026,sz+0.15*cos(a),'y',0.024,12);
  }
  cyl(M.dark,0.077,0.028,0,sy+0.058,sz,'y');
  cyl(M.metal,0.055,0.01,0,sy+0.075,sz,'y');
  cyl(M.dark,0.022,0.026,0,sy+0.086,sz,'y',0.022,6);

  // Tek profil, uçlara doğru dönen preslenmiş tampon.
  function bumper(d,y,m) {
    const z = d>0 ? zf+0.113 : -zr+0.077, a = X+(d>0?0.044:0.014);
    const path = seq(8,u => {
      const q = PI*u/2;
      return [a-0.046+0.046*sin(q),z-0.046*(1-cos(q)),sin(q),cos(q)];
    });
    path.push([a,z-0.174,1,0]);
    const full = path.slice().reverse().map(([x,z,nx,nz]) => [-x,z,-nx,nz]).concat(path);
    const profile = [[-0.12,-0.062],[-0.011,-0.062],[-0.004,-0.06],[0,-0.054],
      [0,0.054],[-0.004,0.06],[-0.011,0.062],[-0.12,0.062],[-0.12,-0.062]];
    const rows = full.map(([x,z,nx,nz]) => profile.map(([r,h]) => {
      if (r < -0.04 && z > full[0][1]) {
        const f = d>0 ? zf+0.113 : -zr+0.077;
        return [Math.sign(x)*(a-0.046+0.012*abs(nx)),y+h,d*(f+r-0.012*(1-nz))];
      }
      return [x+nx*max(r,-0.034),y+h,d*(z+nz*r)];
    }));
    skin(rows,m,d<0,0.76);
    const ends = [];
    for (const i of [0,rows.length-1]) {
      const row = rows[i], mid = row[0].map((a,j) => mix(a,row[4][j],0.5));
      row.slice(1).forEach((p,j) => tri(ends,mid,row[j],p,(i>0)===(d>0)));
    }
    raw(ends,m);
    for (const s of S) {
      rbox(M.inner,0.104,0.108,0.26,s*0.323,y,d*(z-0.161),0.004);
      for (const x of [0.303,0.35,0.761])
        cyl(d>0?M.metal:M.rim,0.011,0.009,s*x,y,d*(z+0.003),'z',0.011,6);
    }
  }
  k.kap('on', true); bumper(1,0.137,M.rim); k.kap();
  k.kap('arka', true); bumper(-1,0.116,M.dark); k.kap();
  rbox(M.body,0.763,0.032,0.183,0,0.185,grilleZ+0.088,0.005);
  k.kap('on');
  rbox(M.dark,0.452,0.116,0.013,0,0.139,zf+0.118,0.004);
  rbox(M.white,0.436,0.1,0.006,0,0.139,zf+0.127,0.002);
  k.kap();

  // İçerideki radyatör, tel kafes ve daralan alüminyum çerçeve.
  const gy = 0.447, gz = grilleZ + 0.012;
  const frame = (r,o) => boxEdge(0.28+r,0.221+r,0.044+r).map(([x,y]) =>
    [x*(1+0.248*y),gy+y,gz+o]);
  const face = [];
  const rim = frame(0.001,0);
  rim.forEach((p,i) => tri(face,[0,gy,gz],p,rim[(i+1)%rim.length]));
  raw(face,M.inner);
  wrap([frame(0.012,-0.014),frame(0.012,0.008),frame(0.007,0.018),
    frame(-0.006,0.018),frame(-0.012,-0.004)],M.rim);
  for (let j=-12; j<=12; j++) {
    const x = j*0.0204;
    tube(S.map(s => [x*(1+0.052*s),gy+0.21*s,gz+0.004]),0.0021,M.metal,4);
  }
  for (let j=-10; j<=10; j++) {
    const y = gy+0.02*j, a = 0.27*(1+0.248*(y-gy));
    tube(S.map(s => [s*a,y,gz+0.006]),0.0016,M.metal,4);
  }
  for (let j=-2; j<=2; j++) {
    const y=gy+0.077*j;
    rbox(M.rim,0.556*(1+0.248*(y-gy)),0.015,0.02,0,y,gz+0.01,0.004);
  }

  // Farın çanağı, yivli camı ve bombeli küçük sinyaller.
  function disk(x,y,z,d,m,prof,n=24) {
    grid(n,prof.length-1,(u,v) => {
      const [r,o] = pick(prof,v);
      return [x+r*cos(2*PI*u),y+r*sin(2*PI*u),z+d*o];
    },m,d>0,0.78);
  }
  function signal(x,y,z,d,m) {
    disk(x,y,z,d,M.dark,[[0,0.008],[0.042,0.009],[0.045,0.005],[0.045,-0.004]]);
    disk(x,y,z,d,m,[[0,0.034],[0.025,0.032],[0.033,0.026],[0.036,0.017],[0.036,0.008]]);
    disk(x,y,z,d,M.rim,[[0.036,0.012],[0.04,0.012],[0.04,0.008]]);
  }
  for (const s of S) {
    const x = s*0.564, y = 0.461;
    const optic = (m,prof) => disk(x,y,zf,1,m,prof,40);
    optic(M.dark,[[0.09,0.016],[0.113,0.015],[0.118,0.008],[0.118,-0.003]]);
    optic(M.chrome,[[0.018,0.006],[0.056,0.008],[0.084,0.02],
      [0.092,0.026],[0.096,0.032],[0.105,0.031],[0.111,0.023],[0.113,0.01]]);
    optic(M.lamp,[[0,0.023],[0.016,0.02],[0.028,0.005]]);
    optic(M.lens,[[0,0.046],[0.038,0.043],[0.072,0.034],[0.094,0.026]]);
    for (let i=-6; i<=6; i++) {
      const a=i*0.013, h=sqrt(0.087**2-a*a);
      grid(1,6,(u,v) => {
        const q=h*(2*v-1);
        return [x+a+0.0016*u,y+q,zf+0.04-2.1*(a*a+q*q)];
      },M.white);
    }
    signal(s*0.738,0.52,zf,1,M.white);
    signal(s*0.738,0.402,zf,1,M.amber);
    signal(s*0.734,0.561,zr,-1,M.amber);
    signal(s*0.734,0.442,zr,-1,M.red);
  }

  // Arka kapı. İki ince köşe camının arasında menteşeli orta çerçeve.
  const back = (x,y,o=0) => [x,y,zr-o];
  const doorW = 0.464, rearTop = t-0.027;
  const rear = (x,y,o=0) => [x,y,C.zR(y)-o];
  function band(map,x0,x1,y0,y1,a,c,m,flip) {
    const edge = [[x0,a],[x0,c],[x1,c],[x1,a],[x0,a]];
    const rows = [y0,y1].map(y => edge.map(([x,d]) => map(x,y,d)));
    skin(rows,m,flip);
    const A = [];
    rows.forEach(([p,q,r,h],i) => quad(A,p,q,r,h,flip===(i===1)));
    raw(A,m);
  }
  for (const s of S) {
    const flank = (x,y,d) => rear(s*x,y,d);
    band(flank,doorW+0.001,doorW+0.056,b-0.006,rearTop,-0.032,0.003,M.two,s<0);
    band(flank,doorW-0.054,doorW,b-0.006,rearTop,-0.033,0.014,M.body,s<0);
    for (const x of [doorW-0.055,doorW+0.057])
      tube([flank(x,b+0.05,-0.008),flank(x,t-0.06,-0.008)],0.013,M.dark,8);
    tube([flank(doorW+0.003,b,0.01),flank(doorW+0.003,rearTop,0.01)],0.004,M.dark,6);
    // Köşe plakaları ve belde galvaniz kuşak.
    rbox(M.rim,0.038,0.559,0.013,...back(s*0.797,0.464,0.003),0.002);
    rbox(M.rim,0.335,0.033,0.014,...back(s*0.64,b-0.022,0.004),0.002);
    for (const y of [0.219,0.377,0.533,0.692])
      cyl(M.metal,0.006,0.009,...back(s*0.798,y,0.011),'z',0.006,8);
    disk(s*0.728,0.275,zr,-1,M.rim,[[0,0.01],[0.049,0.011],[0.049,0]]);
    disk(s*0.728,0.275,zr,-1,M.red,[[0,0.017],[0.042,0.016],[0.043,0.01]]);
  }
  rbox(M.dark,0.944,0.579,0.014,...back(0,0.478,0.004),0.004);
  rbox(M.body,0.924,0.567,0.027,...back(0,0.48,0.009),0.009);
  rbox(M.body,0.925,0.046,0.056,...back(0,b+0.012,-0.005),0.01);
  rbox(M.metal,0.919,0.023,0.015,...back(0,b-0.027,0.024),0.004);
  for (const y of [0.285,0.628,1.129]) {
    const z = y>b?C.zR(y)-0.022:zr-0.038;
    rbox(M.metal,0.176,0.045,0.018,-doorW+0.021,y,z+0.009,0.004);
    cyl(M.rim,0.016,0.067,-doorW,y,z-0.003,'y',0.016,12);
    for (const x of [-0.046,0.045,0.089])
      cyl(M.rim,0.007,0.008,x-doorW,y,z-0.002,'z',0.007,6);
  }
  rbox(M.inner,0.122,0.064,0.014,...back(0.36,0.628,0.029),0.004);
  rbox(M.rim,0.092,0.018,0.022,...back(0.363,0.637,0.042),0.003);
  rbox(M.dark,0.288,0.163,0.019,...back(0.247,0.364,0.03),0.006);
  rbox(M.white,0.269,0.144,0.006,...back(0.247,0.364,0.042),0.002);
  rbox(M.dark,0.124,0.029,0.051,...back(0.247,0.464,0.044),0.008);
  rbox(M.metal,0.114,0.111,0.025,...back(0,0.117,0.08),0.003);
  tube([[0,0.104,zr-0.085],[0,0.104,zr-0.157],[0,0.157,zr-0.16]],0.018,M.dark);
  cyl(M.rim,0.027,0.034,...back(0,0.159,0.16),'y',0.023,16);
  for (const s of S) {
    const z = -ax-ar-0.042;
    rbox(M.dark,0.282,0.265,0.014,s*(X-0.103),0.015,z,0.003);
    rbox(M.metal,0.264,0.024,0.016,s*(X-0.103),0.082,z-0.006,0.003);
  }
  k.exhaust(-0.476,zr+0.035);

  // Kapı dikişi, bel dönüşü ve galvaniz arka kuşak.
  for (const s of S) {
    const at = (z,y,o=0) => [s*(X+o),y,z];
    const fold = (z,o) => section(s,z,false).slice(4,-1).map(([x,y]) => [x+s*o,y,z]);
    const bottom = sill+0.091;
    tube([at(post,b-0.103),at(post,bottom+0.028),at(post+0.006,bottom+0.006),
      at(post+0.029,bottom),at(hinge-0.024,bottom),at(hinge-0.004,bottom+0.006),
      at(hinge,bottom+0.021),at(hinge,b-0.103)],0.0039,M.dark,6);
    for (const z of [post,hinge]) {
      tube(fold(z,0.001),0.0035,M.inner,5);
      tube(seq(7,u => side(s,z===post?z:z+u*(t1-g1),mix(b,t-0.025,u),0.002)),
        0.003,M.dark,5);
    }
    tube([at(bulk,sill+0.006),at(bulk,b-0.105)],0.0025,M.dark,6);
    tube([at(-ax+ar+0.004,bottom),at(ax-ar-0.004,bottom)],0.0024,M.inner,5);
    rbox(M.body,0.018,0.066,2*(ax-ar)-0.016,s*(X-0.003),sill+0.045,0,0.005);
    tube([at(post,b-0.018,-0.032),at(hinge,b-0.018,-0.032)],0.003,M.dark,5);
    const rail = [[0.025,-0.04],[0.028,-0.032],[0.04,-0.015],[0.053,-0.006],
      [0.058,0.003],[0.07,0.004]];
    skin([zr+0.021,post-0.004].map(z => rail.map(([x,y]) => at(z,b+y,-x))),M.rim,s>0);
    rbox(M.rim,0.012,0.538,0.04,s*(X+0.002),0.418,zr+0.045,0.003);
    for (const y of [0.214,0.367,0.521,0.674])
      cyl(M.metal,0.006,0.01,...at(zr+0.047,y,0.009),'x',0.006,8);

    // Menteşe kanatları, pim ve gömme kol.
    for (const y of [0.237,0.599]) {
      for (const e of S) {
        const z = hinge+e*0.039;
        rbox(M.metal,0.014,0.052,0.069,...at(z,y,0.006),0.003);
        rbox(M.rim,0.012,0.021,0.052,...at(z-e*0.011,y,0.014),0.004);
        for (const q of S)
          cyl(M.rim,0.006,0.008,...at(z+e*0.016,y+q*0.015,0.014),'x',0.006,6);
      }
      cyl(M.rim,0.015,0.072,...at(hinge,y,0.016),'y',0.015,12);
    }
    const handle = post+0.101;
    rbox(M.dark,0.012,0.072,0.136,...at(handle,0.572,0.005),0.004);
    rbox(M.rim,0.025,0.02,0.113,...at(handle,0.582,0.016),0.005);
    cyl(M.chrome,0.011,0.011,...at(handle-0.049,0.552,0.011),'x',0.011,12);
    // Çamurluk üstünde uzun kollu ayna.
    const mz = bulk+0.144, mx = X+0.115, my = b+0.159;
    cyl(M.dark,0.032,0.021,s*0.728,wing(mz)+0.006,mz,'y',0.021,12);
    tube([[s*0.728,wing(mz),mz],[s*0.743,0.764,mz],
      [s*0.901,0.849,mz-0.045],[s*mx,my,mz-0.058]],0.011,M.metal,8);
    cyl(M.dark,0.079,0.034,s*mx,my,mz-0.062,'z',0.067,28);
    cyl(M.chrome,0.071,0.004,s*mx,my,mz-0.08,'z',0.071,28);
  }

  // Depo ağzı.
  const cap = (m,r,o,h) => cyl(m,r,h,-X-o,0.517,post-0.112,'x',r,24);
  cap(M.dark,0.081,0.001,0.009);
  cap(M.metal,0.063,0.007,0.009);
  cap(M.inner,0.054,0.015,0.012);
  rbox(M.rim,0.016,0.011,0.071,-X-0.024,0.517,post-0.112,0.004);
};
