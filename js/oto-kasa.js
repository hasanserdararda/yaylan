'use strict';

(globalThis.OTO ||= {}).kasa = k => {
  const { M, S, X, base, hood, roof, zf, zr, ax, ar, c0, c1, mix, sm,
    raw, tri, quad, grid, tube, rbox, cyl, cabin, exhaust } = k;
  const { abs, max, min, sin, cos, sqrt, PI } = Math;
  const seq = (n, f) => Array.from({length: n+1}, (_, i) => f(i/n, i));
  const pick = (p, u) => p[Math.round(u*(p.length-1))];
  const b = hood + 0.012, t = roof - 0.06, w = X - 0.083;
  const g0 = c0 - 0.048, g1 = c1 + 0.266, t0 = g0 + 0.033, t1 = g1 - 0.295;
  const bow = 0.047, split = g0 - 0.077, sill = base + 0.009;
  const ic = { fl: base+0.064, z0: g0+0.024, z1: g1-0.015, xw: () => w-0.031 };
  ic.zs = ic.z0;
  const C = cabin({ ic, b, t, g0, g1, t0, t1, w, tum: 0.093, roofM: M.two,
    win: [[0.124,0.944,0.065]], rearIn: 0.137, crown: 0.02, bow });

  // Kesitler eşikten omuza, iki ayrı sac gövde.
  const low = 0.235, high = 0.563, fold = 0.596, rail = hood - 0.013;
  const wall = X-0.093, deck = 0.363, front = zf-0.048;
  const cabEnd = split+0.019, bedEnd = split-0.048, gate = zr+0.07;
  const cowl = g1+0.136;
  const dip = z => 0.044*sm((z-front+0.32)/0.32);
  const endRoll = (d, r) => r - sqrt(max(0,r*r - max(0,r-d)**2));
  const width = z => X - endRoll(z-zr,0.048) - endRoll(front-z,0.044)
    - endRoll(z>split ? z-cabEnd : split-z,0.025);
  const side = (z,y) => width(z) - 0.009 - 0.047*max(0,(0.34-y)/0.271)**2
    + 0.009*sm((y-0.5)/0.065) - 0.008*sm((y-0.575)/0.021);
  const levels = [sill,0.089,0.127,0.17,low,0.31,0.43,0.5,high,0.575,fold,
    0.637,0.663,0.682,0.701,0.716,0.724,rail];
  const shoulder = [0.008,0.013,0.017,0.021,0.028,0.04,0.055,0.073];
  const upper = (z,i) => width(z) - shoulder[i-10];
  const skinX = (z,y) => {
    if (y<=fold) return side(z,y);
    let i = 10;
    while (i<levels.length-2 && levels[i+1]<y) i++;
    return mix(upper(z,i),upper(z,i+1),(y-levels[i])/(levels[i+1]-levels[i]));
  };
  const at = (s,z,y,dx=0) => [s*(skinX(z,y)+dx),y-dip(z)*sm((y-fold)/0.125),z];
  const skins = [], cream = [], wells = [], inside = [], carpet = [];
  const twoSided = (A,...p) => { quad(A,...p); quad(A,...p,true); };
  const radius = ar-0.022;
  const arch = d => {
    const a = d*ax, h = d>0 ? 0.634 : 0.652;
    return [[a-radius,sill],...seq(36,u => [a-radius*cos(PI*u),0.152+(h-0.152)*sin(PI*u)]),[a+radius,sill]];
  };

  for (const d of S) {
    const cab = d>0, start = cab ? cabEnd : zr, end = cab ? front : split;
    const E = arch(d);
    const stops = [start,end,...seq(23,u => mix(start,end,u)),...(cab ? [ic.z0,ic.z1,cowl,front-0.056,front-0.12] : [gate,bedEnd])];
    for (const q of [0.001,0.005,0.012,0.02,0.027,0.036,0.045,0.049])
      stops.push(start+q,end-q);
    const stations = [...stops.filter(z => abs(z-d*ax)>radius).map(z => [z,sill]),...E]
      .sort((p,q)=>p[0]-q[0]);
    for (const s of S) {
      const rows = stations.map(([z,e]) => levels.map(h=>at(s,z,max(e,h))));
      const center = (p,x=0) => [s*x,p[1],p[2]];
      for (let j=1; j<rows.length; j++) {
        const p = rows[j-1], q = rows[j], z = p[0][2], z1 = q[0][2], mid = (z+z1)/2;
        for (let i=0; i<levels.length-1; i++) {
          const A = levels[i]>=low && levels[i]<high ? cream : skins;
          quad(A,p[i],p[i+1],q[i+1],q[i],s<0);
        }
        const a = p.at(-1), c = q.at(-1);
        const flat = (p,y,x) => [s*x,y,p[2]];
        const inner = cab ? 0.398 : 0.353;
        const back = v => center(v,inner);
        twoSided(wells,p[0],q[0],back(q[0]),back(p[0]));
        if (abs(mid-d*ax)<=radius+1e-6)
          twoSided(wells,back(p[0]),back(q[0]),flat(q[0],sill,inner),flat(p[0],sill,inner));
        if (mid>ic.z0 && mid<ic.z1) {
          const lining = v => flat(v,b-0.017,ic.xw());
          const foot = v => flat(v,ic.fl,ic.xw());
          quad(inside,a,c,lining(c),lining(a),s>0);
          quad(inside,lining(a),lining(c),foot(c),foot(a),s>0);
          quad(carpet,foot(a),foot(c),center(foot(c)),center(foot(a)),s>0);
        } else if (!cab && mid>gate && mid<bedEnd) {
          const lip = v => flat(v,rail-0.004,wall);
          quad(skins,a,lip(a),lip(c),c,s<0);
          quad(skins,lip(a),flat(a,deck-0.01,wall),flat(c,deck-0.01,wall),lip(c),s<0);
        } else if (mid>cowl) {
          const rim = p => [s*0.763,p[1]-0.006,p[2]];
          quad(skins,a,rim(a),rim(c),c,s<0);
          quad(skins,rim(a),flat(a,0.637,0.763),flat(c,0.637,0.763),rim(c),s<0);
        } else {
          quad(skins,a,center(a),center(c),c,s<0);
        }
      }
      for (const [row,dir] of [[rows[0],-1],[rows.at(-1),1]])
        for (let i=1;i<row.length;i++)
          quad(skins,center(row[i-1]),row[i-1],row[i],center(row[i]),s!==dir);
    }
  }
  for (const z of [ic.z0,ic.z1]) {
    const x = ic.xw();
    twoSided(inside,[-x,ic.fl,z],[x,ic.fl,z],[x,rail,z],[-x,rail,z]);
  }
  raw(skins,M.body,0.72);
  raw(cream,M.two);
  raw(wells,M.inner);
  raw(inside,M.trim);
  raw(carpet,M.carpet);
  rbox(M.inner,0.796,0.036,front-cabEnd-0.01,0,sill+0.022,(cabEnd+front)/2,0.003);
  rbox(M.inner,0.70,0.036,split-zr-0.01,0,sill+0.022,(split+zr)/2,0.003);

  // Kasa tabanı ve iç çamurluklar
  const plank = wall/7;
  for (let i=-7;i<7;i++) {
    const spans = abs(i+0.5)<3 ? [[gate,bedEnd]] : [[gate,-ax-0.475],[-ax+0.475,bedEnd]];
    for (const [a,l] of spans) {
      rbox(M.wood,plank-0.006,0.026,l-a,(i+0.5)*plank,deck-0.013,(a+l)/2,0.003);
      if (i<6) rbox(M.metal,0.012,0.012,l-a,(i+1)*plank,deck-0.004,(a+l)/2,0.003);
    }
  }
  for (const z of [gate,bedEnd]) rbox(M.body,wall*2,rail-deck+0.01,0.024,0,(rail+deck-0.01)/2,z,0.006);
  for (const s of S) {
    const tub = seq(28,u => [deck-0.012+0.332*sin(PI*u),-ax-0.505*cos(PI*u)]);
    const section = [[0.327,0.95],[0.334,0.976],[0.355,0.978],[0.38,0.994],[0.414,1],[wall,1]];
    const pt = ([y,z],[x,r]) => [s*x,deck-0.012+(y-deck+0.012)*r,-ax+(z+ax)*r];
    grid(28,5,(u,v)=>pt(pick(tub,u),pick(section,v)),M.body,s<0);
    grid(28,1,(u,v)=>pt(pick(tub,u),[0.327,0.95*v]),M.body,s<0);
  }

  // Kaputun üst kesiti ön kenarda kıvrılarak dudağın altına döner.
  const hoodRows = [[cowl,0.732],[cowl+0.21,0.742],[ax,0.745],[front-0.18,0.733],
    [front-0.056,0.724],[front+0.012,0.711],[front+0.042,0.698],
    [front+0.055,0.682],[front+0.054,0.651],[front+0.045,0.642],[front-0.006,0.641]];
  const hoodPoint = (u,v) => {
    const [z,y] = pick(hoodRows,v), q = abs(u);
    const x = u*0.785;
    return [x,y-0.016*q**14*sm((0.85-v)/0.26)+(0.021*(1-q*q)+0.018*sm((0.78-q)/0.13))*sm((0.93-v)/0.38),
      z-0.017*q*q*sm((z-cowl)/0.8)];
  };
  grid(40,hoodRows.length-1,(u,v)=>hoodPoint(2*u-1,v),M.body,true,0.55);
  for (const s of S) grid(1,hoodRows.length-1,(u,v)=>{
    const [x,y,z] = hoodPoint(s,v);
    return [x,mix(y,0.64,u),z];
  },M.body,s>0);
  grid(40,1,(u,v)=>{
    const [x,y,z] = hoodPoint(2*u-1,0);
    return [x,mix(rail,y,v),z];
  },M.body,true);
  for (const s of S) {
    const y0 = b+0.035, y1 = t-0.055;
    const vent = u => {
      const y = mix(y0,y1,u);
      return [s*(C.sx(y)-0.009),y,g1-0.347-0.018*u];
    };
    tube(seq(7,vent),0.016,M.dark,8);
    tube(seq(7,u=>{const [x,y,z]=vent(u);return [x+s*0.013,y,z];}),0.008,M.chrome,7);
  }
  // Fitilin iç dudağını camla aynı eğride tamamla.
  function gasket(pts,map,flip) {
    const path = [];
    pts.forEach((p,i)=>{
      const a = pts[(i+3)%4], b = pts[(i+1)%4], r = p[2];
      const toward = q => {
        const l = Math.hypot(q[0]-p[0],q[1]-p[1]);
        return [mix(p[0],q[0],r/l),mix(p[1],q[1],r/l)];
      };
      const c = toward(a), e = toward(b);
      path.push(...seq(6,u=>c.map((v,k)=>mix(mix(v,p[k],u),mix(p[k],e[k],u),u))));
    });
    const n = path.length, A = [];
    const edges = path.map(([x,y],i)=>{
      const p = path[(i+n-1)%n], q = path[(i+1)%n];
      const dx = q[0]-p[0], dy = q[1]-p[1], l = Math.hypot(dx,dy);
      return [-0.009,0.013].map(r=>[x-dy*r/l,y+dx*r/l]);
    });
    for (let i=0;i<n;i++) {
      const a = edges[i], b = edges[(i+1)%n];
      const len = Math.hypot(a[0][0]-b[0][0],a[0][1]-b[0][1]);
      const pt = (u,j) => map(mix(a[j][0],b[j][0],u),mix(a[j][1],b[j][1],u),-0.016);
      const steps = Math.ceil(len/0.08);
      for (let k=0;k<steps;k++)
        quad(A,pt(k/steps,0),pt((k+1)/steps,0),pt((k+1)/steps,1),pt(k/steps,1),flip);
    }
    raw(A,M.dark);
  }
  for (const [map,inset] of [[C.fm,0.055],[C.rm,0.137]]) {
    const x = w-0.024-inset, y = t-b-0.06;
    gasket([[-x,0.05,0.05],[x,0.05,0.05],[x,y,0.05],[-x,y,0.05]],map,map===C.fm);
  }
  grid(24,1,(u,v)=>{
    const [x,y,z] = C.rm((2*u-1)*(w-0.024),0.012,-0.029);
    return [x,mix(y,rail-0.008,v),mix(z,ic.z0+0.001,v)];
  },M.trim,true);

  const left = g0+0.093, right = g1-0.042;
  for (const s of S) {
    const glass = (z,y,o=0) => [s*(C.sx(y)+o),y,z];
    const corner = (u,y) => [mix(C.zR(y),C.zF(y),u),y,0.065];
    gasket([corner(0.124,b+0.035),corner(0.944,b+0.035),corner(0.944,t-0.055),
      corner(0.124,t-0.055)],glass,s<0);

    // Kıvrılmış kemer ağzı ve paslanmaz çerçeve.
    for (const d of S) {
      const points = arch(d);
      const lip = (profile,m) => grid(points.length-1,profile.length-1,(u,v)=>{
        const [z,y] = pick(points,u), [dr,dx] = pick(profile,v);
        const dz = (z-d*ax)/radius, dy = sqrt(max(0,1-dz*dz));
        return at(s,z+dr*dz,y+dr*dy,dx);
      },m,s>0,0.66);
      lip([[-0.001,-0.024],[-0.002,0.012],[0.012,0.015],[0.022,0.012],
        [0.036,0.003],[0.042,-0.003]],M.body);
      lip([[-0.002,0.011],[0,0.018],[0.009,0.019],[0.014,0.012]],M.chrome);
    }

    // Çift yatay çıta, kemerlerde ve kapı aralıklarında kesilir.
    for (const h of [low,high]) {
      const strip = (z0,z1) => {
        const p = [[-0.017,-0.003],[-0.014,0.008],[-0.009,0.012],
          [0.008,0.012],[0.013,0.009],[0.016,-0.003]];
        grid(10,p.length-1,(u,v)=>{
          const [dy,dx] = pick(p,v);
          return at(s,mix(z0,z1,u),h+dy,u===0||u===1 ? dx*0.7 : dx);
        },M.chrome,s>0);
        grid(10,1,(u,v)=>at(s,mix(z0,z1,u),h+0.011*(v-0.5),0.013),M.dark,s>0);
      };
      const cut = d => (radius+0.026)*sqrt(1-((h-0.152)/((d>0?0.634:0.652)-0.126))**2);
      strip(zr+0.045,-ax-cut(-1));
      strip(-ax+cut(-1),split-0.021);
      strip(cabEnd+0.021,left-0.004);
      strip(left+0.004,right-0.004);
      strip(right+0.004,ax-cut(1));
      strip(ax+cut(1),front-0.042);
    }

    const edge = (z,dir) => [
      at(s,z+dir*0.033,0.117,0.001),at(s,z+dir*0.01,0.124,0.001),
      ...levels.slice(3).map(y=>at(s,z,y,0.001)),
      glass(z,b-0.019,0.001),glass(z,b+0.002,0.001)
    ];
    const door = [
      ...edge(left,1),...seq(6,u=>glass(left+0.029*u,mix(b+0.025,t-0.045,u),0.001)),
      glass(left+0.057,t-0.024,0.001),glass(t1-0.065,t-0.024,0.001),
      ...seq(7,u=>{const y=mix(t-0.041,b+0.018,u);return glass(C.zF(y)-0.042,y,0.001);}),
      ...edge(right,-1).reverse()
    ];
    tube(door,0.0033,M.inner,5,true);
    tube(seq(8,u=>glass(mix(left+0.048,right-0.037,u),b+0.019,0.003)),0.006,M.chrome,6);
    const handleZ = left+0.136;
    for (const dz of [-0.068,0.068])
      cyl(M.chrome,0.014,0.03,...at(s,handleZ+dz,0.648,0.011),'x',0.014,12);
    rbox(M.chrome,0.026,0.022,0.164,...at(s,handleZ,0.648,0.027),0.01);
    cyl(M.metal,0.013,0.009,...at(s,handleZ-0.064,0.611,0.003),'x');
    cyl(M.dark,0.005,0.01,...at(s,handleZ-0.064,0.611,0.005),'x');

    // Krom aynalar ve eğimli ayakları
    const z = right-0.119;
    rbox(M.chrome,0.023,0.034,0.076,...at(s,z,0.68,0.002),0.011);
    tube([at(s,z,0.68,0.006),[s*0.961,0.716,z],[s*1.002,0.786,z]],0.012,M.chrome,8);
    const angle = (x,y,l) => [x,y,l-s*x*0.22];
    rbox(M.chrome,0.149,0.112,0.053,s*1.013,0.827,z,0.024,angle);
    rbox(M.dark,0.13,0.096,0.009,s*1.013,0.827,z-0.025,0.004,angle);
    rbox(M.metal,0.118,0.084,0.006,s*1.013,0.827,z-0.03,0.003,angle);
  }

  // Tamponun bombe ve kat yerleri köşede de aynı kesitte devam eder.
  function bumper(d) {
    const fore = d>0, edge = fore ? zf : -zr, height = fore ? 0.146 : 0.149;
    const half = X+0.016, r = 0.109, depth = edge + (fore ? 0.082 : 0.111);
    const path = seq(14,u=>[(half-r)*u,depth-0.024*u*u,0.06*u,1]);
    for (let i=1;i<=10;i++) {
      const a = PI*i/20;
      path.push([half-r+r*sin(a),depth-0.024-r*(1-cos(a)),sin(a),cos(a)]);
    }
    const tip = edge-(fore ? 0.114 : 0.158);
    path.push([half,tip+0.032,1,0],[half-0.002,tip+0.009,1,0],[half-0.01,tip,1,0]);
    const all = path.slice(1).reverse().map(([x,z,n,l])=>[-x,z,-n,l]).concat(path);
    const prof = [[0.146,-0.052],[0.048,-0.072],[0.025,-0.071],[0.013,-0.064],
      [0.003,-0.042],[0,-0.012],[0.002,0.024],[0.004,0.038],[0.007,0.05],
      [0.014,0.062],[0.031,0.07],[0.146,0.061],[0.146,-0.052]];
    const point = ([x,z,n,l],[p,h]) => {
      const inset = p>0.14 ? mix(p,0.067,abs(n)) : p;
      return [x-n*min(0.068,inset),height+h+0.008*abs(n)**2,d*(z-l*inset)];
    };
    grid(all.length-1,prof.length-1,(u,v)=>point(pick(all,u),pick(prof,v)),M.chrome,d<0,0.78);
    for (const s of S) {
      const end = pick(all,(s+1)/2), cap = [];
      for (let i=1;i<prof.length;i++)
        tri(cap,point(end,[0.033,0]),point(end,prof[i-1]),point(end,prof[i]),s===d);
      raw(cap,M.chrome);
    }
  }
  k.kap('on', true); bumper(1); k.kap();
  k.kap('arka', true); bumper(-1); k.kap();

  // Derinlikli, yuvarlatılmış pres çerçeveler. Son sıra gerekirse yüzü de kapatır.
  const nose = (x,y,o) => [x,y,front+o-0.023*x*x+0.026*(y-0.42)];
  const rear = (x,y,o) => [x,y,zr-o];
  function frame(map,m,x,y,profile,fill=false) {
    const flip = map===rear, A = [];
    const along = profile[0][0]>0.4 ? 16 : 2;
    const loop = ([a,h,r,o]) => {
      const pts = [];
      for (let i=0;i<4;i++) {
        const sx = i===0||i===3 ? 1 : -1, sy = i<2 ? 1 : -1;
        for (let j=0;j<=5;j++) {
          const theta = (i+j/5)*PI/2;
          pts.push(map(x+sx*(a-r)+r*cos(theta),y+sy*(h-r)+r*sin(theta),o));
        }
        if (!(i%2)) for (let k=1;k<along;k++)
          pts.push(map(x+sx*(a-r)*(1-2*k/along),y+sy*h,o));
      }
      return pts;
    };
    let row = loop(profile[0]);
    for (const p of profile.slice(1)) {
      const next = loop(p);
      for (let j=0;j<row.length;j++) {
        const l = (j+1)%row.length;
        quad(A,row[j],row[l],next[l],next[j],flip);
      }
      row = next;
    }
    if (fill) {
      const off = profile.at(-1)[3];
      for (let j=0;j<row.length;j++) {
        const a = row[j], c = row[(j+1)%row.length];
        const onAxis = p => map(p[0],y,off);
        quad(A,a,c,onAxis(c),onAxis(a),flip);
      }
    }
    raw(A,m,0.74);
  }

  // Alüminyum alın, yatay çift ızgara ve ayrı far tasları.
  const gy = 0.436;
  frame(nose,M.chrome,0,gy,[[0.849,0.199,0.061,-0.018],[0.849,0.199,0.061,0.035],
    [0.846,0.196,0.06,0.048],[0.836,0.186,0.052,0.055],[0.822,0.172,0.04,0.054],
    [0.815,0.165,0.036,0.041],[0.81,0.16,0.034,0.036]]);
  frame(nose,M.metal,0,gy,[[0.812,0.163,0.035,0.035],[0.802,0.154,0.031,0.031]],true);
  frame(nose,M.inner,0,gy,[[0.557,0.153,0.021,0.032],[0.55,0.145,0.016,0.038]],true);
  for (let i=-20;i<=20;i++) {
    const x = i*0.0263;
    grid(3,1,(u,v)=>nose(x+(u-0.5)*0.008,gy+0.286*(v-0.5),u===0||u===1 ? 0.037 : 0.042),M.metal);
  }
  for (const s of S) {
    frame(nose,M.chrome,0,gy+s*0.083,[[0.563,0.076,0.013,0.032],[0.558,0.074,0.014,0.056],
      [0.549,0.066,0.011,0.06],[0.542,0.06,0.009,0.04]]);
    const x = 0.687*s;
    frame(nose,M.chrome,x,gy,[[0.126,0.151,0.037,0.03],[0.122,0.146,0.036,0.049],
      [0.114,0.136,0.032,0.051],[0.106,0.126,0.03,0.038]]);
    frame(nose,M.dark,x,gy,[[0.108,0.129,0.031,0.036],[0.106,0.127,0.03,0.039]],true);
    const dish = (m,p) => grid(40,p.length-1,(u,v)=>{
      const [r,o] = pick(p,v);
      return nose(x+r*cos(2*PI*u),gy+r*sin(2*PI*u),o);
    },m,true,0.63);
    dish(M.chrome,[[0,0.049],[0.05,0.045],[0.081,0.053],[0.087,0.065],
      [0.091,0.071],[0.098,0.072],[0.103,0.063],[0.104,0.036]]);
    dish(M.lamp,[[0,0.062],[0.016,0.056],[0.025,0.045]]);
    dish(M.metal,[[0.075,0.056],[0.078,0.062],[0.08,0.055]]);
    for (let i=-6;i<=6;i++) {
      const dx = 0.012*i, h = sqrt(0.082**2-dx*dx);
      grid(2,8,(u,v)=>{
        const a = dx+0.0028*(u-0.5), l = h*(2*v-1);
        return nose(x+a,gy+l,0.082-2.48*(a*a+l*l)-(u===0.5?0:0.002));
      },M.white);
    }
    const px = s*0.438;
    frame(nose,M.chrome,px,gy-0.085,[[0.083,0.036,0.014,0.035],[0.079,0.032,0.012,0.057],
      [0.071,0.025,0.008,0.058]],true);
    frame(nose,M.amber,px,gy-0.085,[[0.071,0.025,0.008,0.058],[0.066,0.02,0.006,0.063]],true);
    dish(M.lens,[[0,0.084],[0.037,0.081],[0.066,0.074],[0.088,0.064]]);
  }
  frame(nose,M.chrome,0,gy,[[0.568,0.032,0.009,0.046],[0.557,0.027,0.007,0.064],
    [0.55,0.02,0.004,0.066]],true);
  // Kasa kapağının kıvrık üst dudağı, çift kademeli baskısı ve kilidi.
  frame(rear,M.inner,0,0.492,[[0.713,0.235,0.012,-0.005],[0.711,0.235,0.01,0.005]],true);
  frame(rear,M.body,0,0.496,[[0.703,0.231,0.01,0.003],[0.702,0.23,0.009,0.014],
    [0.697,0.222,0.008,0.021],[0.694,0.198,0.008,0.019],[0.69,0.187,0.01,0.014]],true);
  frame(rear,M.body,0,0.464,[[0.682,0.159,0.022,0.013],[0.666,0.14,0.02,0.031],
    [0.659,0.135,0.018,0.033],[0.642,0.111,0.013,0.021]]);
  frame(rear,M.chrome,0,0.464,[[0.647,0.118,0.015,0.022],[0.642,0.114,0.014,0.03],
    [0.631,0.103,0.011,0.031],[0.627,0.098,0.01,0.022]]);
  frame(rear,M.two,0,0.464,[[0.629,0.1,0.012,0.024]],true);
  frame(rear,M.inner,0,0.657,[[0.102,0.029,0.012,0.013],[0.092,0.025,0.012,0.022]],true);
  frame(rear,M.chrome,0,0.665,[[0.083,0.013,0.006,0.022],[0.08,0.01,0.005,0.038]],true);
  for (const s of S) {
    const x = 0.776*s, y = 0.452;
    frame(rear,M.inner,x,y,[[0.057,0.156,0.03,-0.004],[0.056,0.155,0.029,0.007]],true);
    frame(rear,M.chrome,x,y,[[0.054,0.153,0.026,0.005],[0.051,0.15,0.025,0.022],
      [0.044,0.141,0.02,0.023],[0.04,0.137,0.018,0.015]],true);
    frame(rear,M.red,x,y+0.033,[[0.043,0.107,0.018,0.015],[0.041,0.104,0.016,0.027],
      [0.033,0.093,0.015,0.034]],true);
    frame(rear,M.white,x,y-0.109,[[0.042,0.03,0.012,0.015],[0.037,0.026,0.01,0.028]],true);
    for (let i=-4;i<=4;i++) {
      const l = y+0.033+i*0.02;
      grid(1,2,(u,v)=>rear(x+(u-0.5)*0.067,l+v*0.003,v===0.5?0.037:0.033),M.red,true);
    }
    tube([[s*0.707,rail,zr],[s*0.707,rail,gate+0.006]],0.004,M.inner,6);
    cyl(M.metal,0.014,0.089,s*0.639,0.259,zr-0.013,'x');
  }
  // Plakalık ve tampon bağlantıları
  const plateZ = zr-0.115;
  k.kap('arka');
  rbox(M.dark,0.298,0.145,0.024,0,0.15,plateZ,0.011);
  rbox(M.white,0.281,0.128,0.006,0,0.15,plateZ-0.014,0.003);
  for (const s of S) {
    for (const h of [0.103,0.197]) cyl(M.metal,0.005,0.006,s*0.094,h,plateZ-0.017,'z',0.005,8);
    for (const x of [0.263,0.714]) {
      const dz = 0.024*(x/0.797)**2;
      cyl(M.chrome,0.012,0.011,s*x,0.145,zr-0.111+dz);
      k.kap('on'); cyl(M.chrome,0.012,0.011,s*x,0.145,zf+0.082-dz); k.kap('arka');
    }
  }
  k.kap();
  exhaust(-0.476,zr-0.044);
};
