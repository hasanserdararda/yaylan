'use strict';

(globalThis.OTO ||= {}).canavar = k => {
  const { M, S, X, ax, ar, base, hood, roof, zr, zf, c0, c1, mix, sm, cl,
    raw, quad, tri, grid, tube, bend, rbox, cyl, ring, cabin, group } = k;
  const { PI, sin, cos, abs, min, max, sqrt, round } = Math;
  const seq = (n, f) => Array.from({length: n+1}, (_, i) => f(i/n, i));
  const join = (A, a, b, flip) => {
    for (let i = 1; i < a.length; i++) quad(A, a[i-1], a[i], b[i], b[i-1], flip);
  };
  // Sac birleşimlerini üç eksende ince şeritlerle izle.
  function stroke(points,r,m=M.inner) {
    const A = [];
    let prev;
    for (let i=0;i<points.length;i++) {
      const p = points[i], a = points[max(i-1,0)], b = points[min(i+1,points.length-1)];
      const v = b.map((x,j) => x-a[j]), L = Math.hypot(...v);
      const [x,y,z] = v.map(a => a*r/L);
      const edges = [[0,-z,y],[z,0,-x],[-y,x,0]].map(n =>
        S.map(s => p.map((a,j) => a+s*n[j])));
      if (prev) for (let j=0;j<3;j++) for (const flip of [false,true]) join(A,prev[j],edges[j],flip);
      prev = edges;
    }
    raw(A,m);
  }

  const b = hood-0.015, t = roof-0.062, w = X-0.057;
  const g0 = c0-0.235, g1 = c1+0.183, t0 = g0+0.048, t1 = g1-0.326;
  const ic = { z0: g0+0.023, z1: g1-0.029, zs: g0, fl: base+0.105,
    F: () => ic.fl, xw: () => w-0.049 };
  const bed = g0-0.097, back = zr+0.105, bedY = hood-0.155;

  // Dönüş ve sıkışma payı için kemerleri içeri al, kaput ortasını alçakta tut.
  const dist = z => abs(abs(z)-ax);
  const arc = z => sqrt(max(0, 1-(dist(z)/ar)**2));
  const edge = z => max(base+0.049+0.091*sm((abs(z)-ax-0.8)/0.19),
    0.455 + 0.598*arc(z));
  const peak = z => sm((arc(z)-0.08)/0.92);
  const front = z => sm((z-g1)/(zf-g1));
  const deck = z => b-0.009-0.039*front(z)-0.012*sm((g0-z)/0.1);
  const shoulder = z => deck(z)+0.078*peak(z);
  const end = z => z > 0 ? zf : zr;
  const width = z => {
    const r = 0.061, a = max(0,r-abs(end(z)-z));
    return X-0.368*(1-sm(dist(z)/0.866))-r+sqrt(max(0,r*r-a*a));
  };
  const side = (z,y) => {
    const h = shoulder(z), f = sm((h-y-0.115)/0.53);
    const upper = width(z)-0.023*f-0.04*f**5-0.021*sm((y-h+0.127)/0.075);
    const dz = dist(z);
    const lower = 0.47+0.426*(dz/ar)**2;
    return mix(upper,min(lower,upper),cl((h-0.048-y)/(h-0.048-edge(z)),0,1));
  };
  const face = (d,x,y) => (d>0 ? zf : zr) - d*((d>0 ? 0.031 : 0.012)*x*x +
    (d>0 ? 0.034 : 0.014)*(y-0.8));
  const pt = (x,y,z) => [x,y,z+(face(Math.sign(z),x,y)-end(z))*sm(1-abs(z-end(z))/0.19)];
  const top = (x,z) => deck(z) + 0.012*(1-(x/0.87)**2) +
    0.025*sm((0.402-abs(x))/0.091)*sm((z-g1-0.1)/0.18)*sm((zf-z)/0.2);

  // Sac kesiti eşikten omuza, oradan kaputa ya da kasa içine döner.
  function section(z, open, tray) {
    const h = shoulder(z), a = edge(z), lip = h-0.048;
    const p = [0,0.04,0.16,0.4,0.64,0.81,0.92,1].map(u => {
      const y = mix(a,lip,u);
      return pt(side(z,y),y,z);
    });
    const x = side(z,lip);
    for (const [dx, dy] of [[0.004,0.027],[0.015,0.012],[0.031,0.003],[0.048,0]])
      p.push(pt(x-dx,h-dy,z));
    if (open) return p;
    const q = x-0.048;
    for (const u of [0.15,0.34,0.65,0.85,1]) {
      const xx = mix(q,0.376,u);
      p.push(pt(xx,mix(h,top(xx,z),sm(u)),z));
    }
    if (tray) {
      p.push([0.362,deck(z)+0.007,z],[0.35,deck(z)-0.004,z],[0.347,bedY+0.019,z],
        [0.33,bedY,z],[0,bedY,z]);
    } else for (const xx of [0.34,0.31,0.23,0.115,0]) p.push(pt(xx,top(xx,z),z));
    return p;
  }
  const Z = [zr,zf,ic.z0,ic.z1,bed,back,g0,g1,...seq(16,u => mix(-0.7,0.7,u)),0.852,0.877,0.956,zf-0.2];
  for (const d of S) {
    Z.push(...seq(34,u => d*ax + ar*cos(PI*u)));
    for (const a of [0.001,0.004,0.01,0.02,0.035,0.05,0.061,0.075])
      Z.push((d>0?zf:zr)-d*a);
  }
  const stations = Z.sort((a,b) => a-b).filter((z,i) => !i || z-Z[i-1]>0.0001);
  // Şeritleri sacla aynı üçgenlerden kes, kemerin üstünde incelt.
  const stripe = [];
  function paint(s,a,c,z,l) {
    const band = z => {
      const h = shoulder(z)-0.066, room = h-edge(z);
      const dip = sm((z+1.34)/1.27)*(1-sm((z+0.23)/1.47));
      const taper = 0.49+0.51*sm((z-zr)/1.98)*(1-sm((z-0.18)/1.94));
      const top = h-0.021-0.196*dip;
      const size = min(room*0.51,0.148*taper);
      return [top-size,top,top+0.014,top+0.023];
    };
    const L = band(z), R = band(l);
    const cut = (pts,j,d) => {
      const out = [];
      for (let i=0;i<pts.length;i++) {
        const p = pts[i], q = pts[(i+1)%pts.length];
        const f = p => d*(p[1]-mix(L[j],R[j],p[3]));
        const u = f(p), v = f(q);
        if (u>=0) out.push(p);
        if ((u<0)!==(v<0)) out.push(p.map((x,k) => mix(x,q[k],u/(u-v))));
      }
      return out;
    };
    const at = p => [p[0]+s*0.003,p[1],p[2]];
    for (let i=1;i<=7;i++) {
      const A = [...a[i-1],0], B = [...a[i],0], D = [...c[i-1],1], E = [...c[i],1];
      for (const j of [0,2]) for (const p of [[A,B,E],[A,E,D]]) {
        const row = cut(cut(p,j,1),j+1,-1).map(at);
        for (let i=2;i<row.length;i++) tri(stripe,row[0],row[i-1],row[i],s<0);
      }
    }
  }
  const skin = [], inside = [], trim = [], floor = [];
  for (const s of S) {
    const reflect = p => [s*p[0],p[1],p[2]];
    for (let i=1; i<stations.length; i++) {
      const z = stations[i-1], l = stations[i], m = (z+l)/2;
      const open = m>ic.z0 && m<ic.z1, tray = m>back && m<bed;
      const row = u => section(u,open,tray).map(reflect);
      const a = row(z), c = row(l);
      join(skin, a, c, s<0);
      if (m>zr+0.06 && m<zf-0.06) paint(s,a,c,z,l);
      const liner = (p,z) => {
        const y = min(p[1],z<bed ? bedY-0.035 : hood-0.14);
        const tunnel = base+0.046+0.227*sm((0.73-dist(z))/0.41);
        return [p,[s*0.36,y,p[2]],[s*0.36,tunnel,p[2]],[0,tunnel,p[2]]];
      };
      join(inside,liner(a[0],z),liner(c[0],l),s>0);
      if (open) {
        const wall = (p,l) => [p,[s*ic.xw(),b-0.006,l],[s*ic.xw(),ic.fl,l]];
        join(trim,wall(a.at(-1),z),wall(c.at(-1),l),s<0);
        quad(floor,[0,ic.fl,z],[0,ic.fl,l],[s*ic.xw(),ic.fl,l],[s*ic.xw(),ic.fl,z],s<0);
      }
    }
    for (const d of S) {
      const z = d>0 ? zf : zr, a = section(z).map(reflect);
      const rim = seq(10,u => pt(a[0][0]*u,a[0][1],z));
      join(inside,rim,rim.map(([x,y]) => [x,y,a[0][2]]),s===d);
      quad(inside,[0,base+0.046,a[0][2]],[s*0.36,base+0.046,a[0][2]],
        [s*0.36,a[0][1],a[0][2]],[0,a[0][1],a[0][2]],s!==d);
      const lineY = a[7][1];
      for (let i=1; i<=7; i++) {
        const row = j => seq(10,u => pt(a[j][0]*u,a[j][1],z));
        join(skin,row(i-1),row(i),d!==s);
      }
      for (let i=8; i<a.length; i++) {
        const foot = p => pt(p[0],lineY,z);
        quad(skin,foot(a[i]),foot(a[i-1]),a[i-1],a[i],d!==s);
      }
    }
  }
  for (const [z,d,y,x] of [[ic.z0,1,ic.fl,ic.xw()],[ic.z1,-1,ic.fl,ic.xw()],
    [back,1,bedY,0.35],[bed,-1,bedY,0.35]]) {
    const wall = u => [x*(2*u-1),y,z];
    const A = y===bedY ? skin : trim;
    join(A,seq(12,wall),seq(12,u => [wall(u)[0],top(wall(u)[0],z),z]),d<0);
  }
  raw(stripe,M.two,0.73);
  raw(skin,M.body,0.76);
  raw(inside,M.inner);
  raw(trim,M.trim);
  raw(floor,M.carpet);
  const C = cabin({ic,b,t,w,g0,g1,t0,t1,tum:0.107,win:[[0.151,0.94,0.068]],
    rearIn:0.119,bow:0.04,crown:0.022});

  rbox(M.trim,1.69,0.052,0.046,0,b-0.014,ic.z0+0.009,0.008);
  grid(16,1,(u,v) => {
    const x = (u*2-1)*0.85;
    return [x,b+0.011,mix(C.rm(x,0.012,-0.015)[2],ic.z0+0.027,v)];
  },M.trim,true);
  // Kafesin alt düğümleri şasiye ve kabin tabanına oturur.
  const bar = (a,c,r=0.031,m=M.two) => tube([a,c],r,m,9);
  for (const s of S) {
    const low = z => [s*0.586,base-0.255,z];
    const high = z => [s*0.789,base+0.054,z];
    bar(low(-0.58),low(0.58));
    bar(high(-0.67),high(0.67));
    for (const d of S) {
      bar(low(d*0.58),high(d*0.67));
      bar(low(d*0.58),high(0),0.025);
      bar(high(d*0.67),[s*0.566,base,d*0.67]);
      const rail = [s*0.39,0.907,d*ax];
      for (const a of S) {
        const joint = [s*0.391,0.67,d*(ax+a*0.52)];
        bar(rail,joint);
        bar(joint,[s*0.566,base,d*(ax+(a>0?0.9:-0.98))]);
      }
      bar([s*0.566,base,d*(ax+0.9)],[s*0.59,0.62,d*(ax+0.97)]);
      bar(rail,[s*0.33,0.925,d*ax]);
      bar([s*0.566,base,d*(ax+0.9)],[s*0.34,base+0.08,d*(ax+0.96)],0.028,M.metal);
    }
    for (const z of [-0.58,0.58]) {
      bar(low(z),[s*0.566,base,z],0.022,M.metal);
      bar(low(z),[s*0.811,base+0.006,z*0.77],0.022,M.metal);
    }
    bar([s*0.811,base+0.006,-0.447],[s*0.811,base+0.006,0.447],0.022,M.metal);
    const p = s*0.716;
    tube(bend([[s*0.786,ic.fl,g0+0.099],[p,t-0.085,t0+0.082],
      [p,t-0.085,t1-0.071],[s*0.786,b+0.018,g1-0.104],[s*0.786,ic.fl,g1-0.104]],0.115),0.027,M.two);
    bar([p,t-0.11,t0+0.082],[-s*0.756,b-0.065,g0+0.098],0.021);
  }
  for (const z of [t0+0.09,t1-0.081]) bar([-0.716,t-0.085,z],[0.716,t-0.085,z],0.025);

  // Dıştan içe ofsetlerle köşesi yuvarlatılmış baskı ve çerçeve.
  function bezel(d,m,x,y,w,h,r,profile) {
    const n = Math.ceil(w/0.105), rows = profile.map(([inset,depth]) => {
      const points = [];
      for (let i=0; i<4; i++) {
        const dx = i===0 || i===3 ? 1 : -1, dy = i<2 ? 1 : -1;
        const a = w/2-r, b = h/2-r, R = r-inset;
        const put = (u,v) => points.push([u,v,face(d,u,v)+d*depth]);
        for (let j=0; j<=4; j++) {
          const angle = (i+j/4)*PI/2;
          put(x+dx*a+R*cos(angle),y+dy*b+R*sin(angle));
        }
        if (i%2===0) for (let j=1;j<n;j++) put(x+dx*a*(1-2*j/n),y+dy*(b+R));
      }
      return [...points,points[0]];
    });
    const A = [];
    for (let j=1; j<rows.length;j++) join(A,rows[j-1],rows[j],d<0);
    raw(A,m,0.79);
  }
  const panel = (d,m,x,y,w,h,r,depth) => {
    const h2 = h/2;
    const rows = [-h2,-h2+0.134*r,-h2+0.5*r,-h2+r,h2-r,h2-0.5*r,h2-0.134*r,h2];
    grid(Math.ceil(w/0.075),7,(u,v) => {
      const a = rows[round(v*7)], b = max(0,abs(a)-h2+r);
      const q = x+(2*u-1)*(w/2-r+sqrt(max(0,r*r-b*b)));
      return [q,y+a,face(d,q,y+a)+depth*d];
    },m,d<0);
  };
  // Tek parça krom çerçevenin içinde derin ızgara ve far çanakları.
  const gy = 0.862;
  panel(1,M.inner,0,gy,1.712,0.361,0.046,0.006);
  bezel(1,M.chrome,0,gy,1.74,0.382,0.057,
    [[0,-0.018],[0,0.034],[0.004,0.046],[0.012,0.052],[0.03,0.052],[0.037,0.046],[0.04,0.009]]);
  for (let i=-6;i<=6;i++) {
    const x = i*0.087;
    rbox(M.metal,0.011,0.313,0.028,x,gy,face(1,x,gy)+0.018,0.002);
  }
  const slat = (y,h,z,a) => grid(24,5,(u,v) => {
    const [q,depth] = [[-1,0.009],[-1,z-0.004],[-0.55,z],[0.6,z],[1,z-0.003],[1,0.009]][round(v*5)];
    const x = (2*u-1)*a, l = y+q*h;
    return [x,l,face(1,x,l)+depth];
  },M.chrome,false,0.85);
  for (let j=-3;j<=3;j++) slat(gy+0.04*j,j?0.005:0.013,j?0.04:0.051,0.561);
  for (const s of S) {
    const x = 0.698*s, y = gy+0.036, z = face(1,x,y);
    bezel(1,M.chrome,x,gy,0.278,0.333,0.033,[[0,0.008],[0,0.04],[0.005,0.045],[0.016,0.045],[0.021,0.01]]);
    function dish(mat,profile) {
      grid(32,profile.length-1,(u,v) => {
        const [r,d] = profile[round(v*(profile.length-1))];
        return [x+r*cos(2*PI*u),y+r*sin(2*PI*u),z+d];
      },mat,true,0.73);
    }
    dish(M.chrome,[[0,0.016],[0.042,0.02],[0.086,0.04],[0.092,0.054],[0.101,0.057],[0.108,0.051],[0.112,0.01]]);
    dish(M.lamp,[[0,0.047],[0.024,0.044],[0.042,0.019]]);
    dish(M.lens,[[0,0.073],[0.044,0.069],[0.078,0.06],[0.094,0.051]]);
    panel(1,M.amber,x,gy-0.105,0.192,0.045,0.011,0.041);
    bezel(1,M.metal,x,gy-0.105,0.21,0.061,0.017,[[0,0.006],[0,0.039],[0.009,0.042]]);
  }

  // Katlanmış arka kapak ve dikey stoplar.
  panel(-1,M.inner,0,0.861,1.478,0.458,0.022,0.005);
  panel(-1,M.body,0,0.867,1.452,0.446,0.017,0.011);
  bezel(-1,M.body,0,0.845,1.401,0.295,0.059,
    [[0,0.01],[0.018,0.023],[0.036,0.023],[0.05,0.01]]);
  for (const s of S) {
    const x = 0.797*s;
    panel(-1,M.inner,x,0.864,0.121,0.365,0.028,0.009);
    bezel(-1,M.chrome,x,0.864,0.121,0.356,0.025,[[0,0.003],[0,0.024],[0.009,0.028],[0.012,0.02]]);
    for (const [y,h,m] of [[0.955,0.139,M.red],[0.844,0.071,M.white],[0.751,0.103,M.red]])
      panel(-1,m,x,y,0.1,h,0.012,0.026);
  }
  bezel(-1,M.dark,0,1.024,0.224,0.069,0.017,[[0,0.009],[0.004,0.025],[0.007,0.025]]);
  panel(-1,M.dark,0,1.024,0.216,0.061,0.013,0.024);
  rbox(M.chrome,0.164,0.018,0.028,0,1.034,zr-0.029,0.008);

  // Far camının düşey prizmaları.
  for (const s of S) {
    const x = s*0.698, y = gy+0.036;
    for (let i=-6;i<=6;i++) {
      const a = i*0.0132, l = sqrt(0.089**2-a*a);
      grid(2,6,(u,v) => {
        const dx = a+0.0025*(u-0.5), dy = l*(2*v-1);
        return [x+dx,y+dy,face(1,x,y)+0.072-2.27*(dx*dx+dy*dy)+(u===0.5?0.002:0)];
      },M.lens);
    }
  }
  // Sarma tampon: kapalı kesiti iki dirsek boyunca taşı.
  function bumper(d) {
    const z = (d>0 ? zf : -zr)+0.105, turn = 0.14, x = X-0.124;
    const path = seq(12,u => [x*u,z-0.021*u*u,0,1]);
    for (let i=1;i<=12;i++) {
      const a = i*PI/24;
      path.push([x+turn*sin(a),z-0.021-turn*(1-cos(a)),sin(a),cos(a)]);
    }
    path.push([x+turn,ax+ar+0.016,1,0],[x+turn-0.005,ax+ar,1,0]);
    const full = path.slice(1).reverse().map(([x,z,n,m]) => [-x,z,-n,m]).concat(path);
    const profile = [[0.124,-0.071],[0.047,-0.078],[0.023,-0.076],[0.009,-0.065],
      [0.003,-0.049],[0,-0.01],[0.003,0.028],[0.007,0.034],[0.005,0.041],
      [0.009,0.058],[0.019,0.067],[0.033,0.072],[0.124,0.072],[0.124,-0.071]];
    const rows = full.map(([x,z,n,m]) => profile.map(([a,h]) => {
      const depth = a*(1-0.35*abs(n));
      return [x-depth*n,0.58+h,d*(z-depth*m)];
    }));
    const A = [];
    for (let i=1;i<rows.length;i++) join(A,rows[i-1],rows[i],d>0);
    for (const i of [0,rows.length-1]) {
      const row = rows[i], center = row[0].map((v,j) => mix(v,row[7][j],0.5));
      for (let j=1;j<row.length;j++) tri(A,center,row[j-1],row[j],(i!==0)===(d>0));
    }
    raw(A,M.chrome,0.78);
    for (const s of S) {
      const q = s*0.45, l = d*(z-0.008);
      bar([s*0.565,base,d*(ax+0.9)],[q,0.568,l-d*0.056],0.044,M.dark);
      cyl(M.metal,0.018,0.018,q,0.592,l,'z',0.018,8);
      if (d<0) {
        bar([q,0.55,l+0.035],[q,0.544,l-0.032],0.016,M.dark);
        ring(M.red,0.035,0.009,q,0.515,l-0.033,18);
      }
    }
  }
  for (const d of S) { k.kap(d > 0 ? 'on' : 'arka', true); bumper(d); k.kap(); }

  // Kaputtan çıkan kompresör ve üç kelebekli emiş.
  const iz = ax-0.085, iy = hood+0.007;
  rbox(M.inner,0.544,0.04,0.675,0,iy-0.015,iz,0.017);
  rbox(M.metal,0.42,0.152,0.474,0,iy+0.067,iz-0.035,0.046);
  for (const s of S) {
    cyl(M.chrome,0.088,0.485,s*0.119,iy+0.068,iz-0.028);
    for (let j=-2;j<=2;j++)
      rbox(M.metal,0.02,0.103,0.018,s*0.205,iy+0.07,iz+j*0.081-0.03,0.004);
  }
  cyl(M.dark,0.084,0.067,0,iy+0.068,iz+0.234);
  cyl(M.chrome,0.061,0.073,0,iy+0.068,iz+0.234);
  cyl(M.metal,0.022,0.085,0,iy+0.068,iz+0.234,'z',0.022,8);
  rbox(M.chrome,0.566,0.212,0.587,0,iy+0.234,iz,0.081,
    (x,y,z) => [x*(1+min(z,0)*0.87),y*(1+min(z,0)*1.78)+min(z,0)*0.27,z]);
  // Kabinden görünen arka yatak kapakları.
  for (const s of S) {
    const x = s*0.119, y = iy+0.068;
    cyl(M.dark,0.066,0.012,x,y,iz-0.278,'z',0.066,24);
    cyl(M.metal,0.056,0.014,x,y,iz-0.282,'z',0.056,24);
    cyl(M.chrome,0.018,0.013,x,y,iz-0.29,'z',0.018,8);
    for (const a of S) for (const d of S)
      cyl(M.chrome,0.006,0.01,x+0.032*a,y+0.032*d,iz-0.29,'z',0.006,6);
  }
  for (const x of [-0.165,0,0.165]) {
    const z = iz+0.303, y = iy+0.233;
    cyl(M.inner,0.071,0.033,x,y,z,'z',0.071,32);
    ring(M.chrome,0.072,0.007,x,y,z+0.018,32);
    cyl(M.red,0.058,0.006,x,y,z+0.018,'z',0.058,28);
    bar([x-0.069,y,z+0.023],[x+0.069,y,z+0.023],0.005,M.metal);
  }

  // Kasa bağlantıları ve çift dik egzoz.
  const hoop = bed-0.049, topBar = t-0.044;
  tube(bend([[-0.681,1.074,hoop],[-0.681,topBar,hoop],
    [0.681,topBar,hoop],[0.681,1.074,hoop]],0.118),0.031,M.dark,9);
  for (const s of S) {
    const x = s*0.486, z = bed-0.222, tip = roof+0.036;
    const foot = [s*0.51,1.127,zr+0.211];
    bar([s*0.681,topBar-0.087,hoop],foot,0.026,M.dark);
    cyl(M.metal,0.056,0.073,foot[0],1.121,foot[2],'y');
    /* dik boru */ const stack = [[0.061,1.07],[0.061,tip-0.095],[0.066,tip-0.04],[0.067,tip],
      [0.064,tip+0.004],[0.057,tip+0.004],[0.055,tip-0.002],[0.055,tip-0.07]];
    grid(24,stack.length-1,(u,v) => {
      const [r,y] = stack[round(v*(stack.length-1))];
      const dz = r*sin(u*2*PI);
      return [x+r*cos(u*2*PI),y+dz*0.38*sm((y-tip+0.093)/0.05),z+dz];
    },M.chrome,true);
    cyl(M.inner,0.057,0.009,x,tip-0.058,z,'y',0.057,24);
    for (const y of [1.226,1.499]) cyl(M.metal,0.066,0.022,x,y,z,'y');
    for (let j=0;j<5;j++) {
      for (const d of S) {
        rbox(M.inner,0.009,0.025,0.012,x+s*0.059,1.26+j*0.05,z+d*0.019,0.002);
        rbox(M.inner,0.012,0.025,0.009,x+s*0.019,1.26+j*0.05,z+d*0.059,0.002);
      }
    }
    (group.userData.exh ||= []).push([x,tip,z,0,1,0]);
  }
  for (let i=-3;i<=3;i++)
    rbox(M.metal,0.027,0.016,bed-back-0.06,i*0.091,bedY+0.004,(bed+back)/2,0.004);

  // Kapı, kelebek camı ve ayna bağlantıları.
  for (const s of S) {
    const at = (z,y,o=0) => [s*(side(z,y)+o),y,z];
    const windowAt = (z,y,o=0) => [s*(C.sx(y)+o),y,z];
    const wing = u => windowAt(0.306-0.024*u,mix(b+0.032,t-0.051,u),-0.009);
    tube(seq(4,wing),0.014,M.dark,7);
    tube(seq(4,u => {
      const p = wing(u);
      return [p[0]+s*0.011,p[1],p[2]];
    }),0.005,M.chrome,6);
    const a = -0.446, e = 0.664;
    const gap = z => seq(16,u => at(z,mix(0.575,shoulder(z)-0.048,u),0.0045));
    stroke([...gap(a).reverse(),at(a+0.01,0.56,0.005),at(a+0.04,0.55,0.005),
      at(e-0.04,0.55,0.005),at(e-0.01,0.56,0.005),...gap(e)],0.004);
    for (const z of [a,e]) {
      const row = section(z,true).slice(7).map(([x,y,z]) => [s*(x+0.002),y,z]);
      stroke([...row.slice(0,4),...seq(6,u => windowAt(z+(z===a?0.021:-0.306)*u,
        mix(b-0.006,t-0.023,u),0.001))],0.003);
    }
    stroke(seq(8,u => windowAt(mix(a+0.021,e-0.306,u),t-0.023,0.001)),0.003);
    tube(seq(8,u => windowAt(mix(a+0.048,e-0.027,u),b+0.019,0.002)),0.006,M.chrome,6);
    for (const z of [-0.362,-0.218])
      rbox(M.metal,0.033,0.034,0.026,...at(z,1.018,0.009),0.005);
    rbox(M.chrome,0.031,0.024,0.173,...at(-0.29,1.018,0.029),0.011);
    cyl(M.chrome,0.014,0.017,...at(-0.36,0.959,0.006),'x',0.014,12);

    const mx = X+0.166, my = b+0.133, mz = 0.474;
    for (const z of [0.402,0.554]) {
      rbox(M.metal,0.018,0.044,0.037,...at(z,1.042,0.004),0.006);
      bar(at(z,1.042,0.009),[s*mx,my-0.074,mz],0.012,M.chrome);
    }
    const tilt = (x,y,z) => [x,y,z-s*0.23*x];
    rbox(M.chrome,0.165,0.184,0.057,s*mx,my,mz,0.027,tilt);
    rbox(M.inner,0.146,0.167,0.012,s*mx,my,mz-0.028,0.005,tilt);
    rbox(M.chrome,0.132,0.152,0.008,s*mx,my,mz-0.034,0.004,tilt);
  }

  // Kaput aralıkları ve silecekler.
  for (const s of S) {
    const z0 = g1+0.144;
    stroke(seq(26,u => {
      const z = mix(z0,zf,u);
      return pt(s*0.376,top(0.376,z)+0.001,z);
    }),0.003);
    stroke(seq(8,u => [s*0.376*u,top(0.376*u,z0)+0.001,z0]),0.003);
    const x = 0.331*s+0.097;
    const pivot = C.fm(x,0.022,0.016);
    bar(C.fm(x,0.022,-0.007),pivot,0.013,M.dark);
    bar(pivot,C.fm(x-0.183,0.078,0.009),0.006,M.dark);
    tube(seq(5,u => C.fm(x-0.425+0.48*u,0.087-u*0.022,0.004)),0.006,M.dark,6);
  }

  // Kapak içi şerit, menteşeler ve çamurluk yan lambaları.
  panel(-1,M.two,0,0.846,1.284,0.071,0.021,0.013);
  panel(-1,M.two,0,0.897,1.26,0.009,0.004,0.013);
  for (const s of S) {
    cyl(M.metal,0.016,0.14,s*0.516,0.665,zr-0.019,'x',0.016,12);
    for (const a of S) {
      const x = s*0.516+a*0.048;
      rbox(M.metal,0.032,0.041,0.018,x,0.674,zr-0.015,0.004);
      cyl(M.dark,0.018,0.01,x,0.665,zr-0.019,'x',0.018,12);
    }
    for (const d of S) {
      const z = (d>0?zf:zr)-d*0.107, y = 0.823;
      const x = s*side(z,y);
      rbox(M.dark,0.014,0.051,0.078,x,y,z,0.004);
      rbox(d>0?M.amber:M.red,0.013,0.038,0.066,x+s*0.006,y,z,0.004);
    }
    const split = g0-0.055;
    stroke(section(split).slice(0,17).map(([x,y,z],i) =>
      [s*(x+(i<10?0.004:0)),y+(i<10?0:0.002),z]),0.005);
    const start = [s*(C.wt+0.001),t-0.006,C.L0+0.017];
    bar(start,[start[0],start[1],C.L1-0.014],0.006,M.chrome);
    for (let j=0;j<12;j++) {
      const x = s*(0.082+0.02*j);
      rbox(M.inner,0.009,0.004,0.045,x,top(x,g1+0.09),g1+0.09,0.001);
    }
  }

  // Tavanın eğrisine oturan beş gabari lambası.
  for (const u of [-0.79,-0.245,0,0.245,0.79]) {
    const x = u*C.wt, z = t1-0.091+0.035*(1-u*u);
    const y = t-0.012+0.05*sqrt(1-abs(u)**9)+0.007*(1-u*u);
    for (const [m,h,r,off] of [[M.dark,0.013,0.042,-0.001],[M.amber,0.033,0.034,0.008]]) {
      grid(14,5,(a,q) => {
        const p = 2*PI*a, angle = PI*q*0.61;
        const dz = r*2*sin(angle)*sin(p);
        return [x+r*sin(angle)*cos(p),y+off+h*cos(angle)-0.084*dz,z+dz];
      },m);
    }
  }
  // Traversleri kardan millerinin hareket alanından uzak tut.
  for (const d of S) {
    const z = d*0.21;
    bar([-0.586,base-0.255,z],[0.586,base-0.255,z],0.022,M.dark);
  }

  // Davlumbazın kıvrılmış kenarı.
  for (const d of S) for (const s of S) {
    const points = stations.filter(z => abs(z-d*ax)<ar+0.002);
    const A = [];
    let last;
    for (const z of points) {
      const y = edge(z);
      const row = [[-0.014,-0.001],[0.004,-0.002],[0.01,0.005],[0.009,0.014],[-0.002,0.021]]
        .map(([dx,dy]) => pt(s*(dx+side(z,y+dy)),y+dy,z));
      if (last) join(A,last,row,s<0);
      last = row;
    }
    raw(A,M.dark,0.65);
  }
};
