'use strict';

(globalThis.OTO ||= {}).kutu = k => {
  const { M, S, X, base, hood, roof, zf, zr, ax, ar, mix, sm,
    raw, quad, tri, grid, tube, rbox, cyl, ring, loft, cabin, patch, seam, line } = k;
  const { abs, sin, cos, PI, max, min, sqrt } = Math;
  const seq = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));

  // Kaputun kaması ve camların oturduğu omuz.
  const b = hood, t = roof - 0.052, g0 = zr + 0.048, g1 = 0.794;
  const t0 = g0 + 0.394, t1 = 0.329, w = 0.752;
  const zs = -ax + ar + 0.018;
  const ic = { z0: g0 + 0.025, z1: g1 + 0.024, zs, fl: base + 0.058, fh: ar + 0.04,
    F: z => z < zs ? ic.fh : ic.fl };
  const top = z => b - 0.119 * max(0, (z - g1) / (zf - g1));
  const nose = y => 0.014 * (0.48 - y) + 0.064 * sm((0.175 - y) / 0.24);
  const tail = y => 0.025 * sm((y - 0.37) / 0.22) + 0.07 * sm((0.15 - y) / 0.22);
  const radius = ar - 0.022, cy = 0.005;
  const R = loft({
    ic, z0: zr, z1: zf, top, nose, tail,
    half: z => X - 0.015 * sm((abs(z) - 1.1) / 0.7),
    sill: z => base + 0.012 + (z > 0 ? 0.055 : 0.081) * sm((abs(z) - ax - 0.26) / 0.23),
    arch: S.map(s => ({ z: s * ax, r: radius, p: 2, cy })),
    flare: 0.005, cr: 0.032, crown: 0.017, tuck: 0.066, lean: 0.037,
    er0: 0.022, er1: 0.017, face: 0.014,
    extra: [ic.z0, zs, ic.z1, g1, g0, zf - 0.08, zr + 0.08]
  });

  // Yan cam kalıpları (z,y). Arka camın alt köşesi kesik.
  function glassEdge(points) {
    const contour = [];
    points.forEach(([z, y, r], i) => {
      const toward = j => {
        const [a, h] = points[(i + j + points.length) % points.length];
        const d = min(0.47, r / Math.hypot(a - z, h - y));
        return [mix(z, a, d), mix(y, h, d)];
      };
      const p = toward(-1), q = toward(1);
      contour.push(...seq(5, u => [z, y].map((x, j) => mix(mix(p[j], x, u), mix(x, q[j], u), u))));
    });
    return subdivide(contour);
  }
  const rear = glassEdge([[-1.197,b+0.039,0.056],[-0.474,b+0.031,0.032],
    [-0.453,t-0.049,0.042],[-1.03,t-0.055,0.052],[-1.268,b+0.122,0.052]]);
  const door = glassEdge([[-0.39,b+0.031,0.024],[0.683,b+0.031,0.04],
    [0.295,t-0.049,0.041],[-0.375,t-0.049,0.029]]);
  // cabin yan panelin deliklerini win.map ile alır.
  const C = cabin({ ic, b, t, g0, g1, t0, t1, w, rows: 2, tum: 0.151,
    win: { map: () => [rear, door] },
    bow: 0.036, crown: 0.012, rearIn: 0.092 });

  for (const s of S) {
    tube(seq(6, u => {
      const y = mix(b + 0.026, t - 0.051, u);
      return [s * (C.sx(y) - 0.009), y, 0.355 - 0.066 * u];
    }), 0.013, M.dark);
    const belt = z => 0.444 - 0.024 * (z / zf);
    patch(R, s, zr + 0.031, zf - 0.052, z => belt(z) - 0.01, z => belt(z) + 0.01, 0.006, M.dark, 46);

    // Dairesel iç dönüş, dar dış dudak ve düşey etekler.
    for (const a of S) {
      const lip = [[0.002,-0.016],[0,0.012],[0.004,0.018],[0.018,0.016],[0.036,0.006],[0.04,-0.003]];
      const arc = seq(36, u => [cos(PI*u), sin(PI*u), 0]);
      for (const e of S) {
        const end = R.edge(a * ax + e * (radius + 0.005));
        if (end < cy) arc[e > 0 ? 'unshift' : 'push']([e,0,end - cy]);
      }
      const n = arc.length - 1;
      grid(28,1,(u,v) => {
        const angle = PI*u;
        return [s*mix(0.53,0.786,v),cy+(radius-0.008)*sin(angle),a*ax+(radius-0.008)*cos(angle)];
      },M.inner,s<0);
      grid(n, lip.length - 1, (u, v) => {
        const [dz, dy, h] = arc[Math.round(n*u)], [dr, dx] = lip[Math.round((lip.length-1)*v)];
        const z = a*ax + dz*(radius + dr), y = cy + h + dy*(radius + dr);
        return R.at(s, z, y, dx);
      }, M.dark, s < 0, 0.74);
    }
    line(R, s * 0.675, g1 + 0.06, s * 0.663, zf - 0.026);
  }

  // Tamponun aynı kesiti önden köşeye, oradan kemere döner.
  function bumper(d, y) {
    const front = d > 0, end = front ? zf : -zr, depth = end + 0.111;
    const tip = ax + radius + 0.038, width = X + 0.018, turn = 0.105;
    const half = seq(8, u => [(width - turn) * u, depth - 0.016 * u * u, 0, 1]);
    for (let j = 1; j <= 10; j++) {
      const a = PI * j / 20;
      half.push([width - turn + turn * sin(a), depth - 0.016 - turn * (1 - cos(a)), sin(a), cos(a)]);
    }
    half.push([width, tip + 0.04, 1, 0], [width - 0.002, tip + 0.009, 1, 0], [width - 0.009, tip, 1, 0]);
    const path = half.slice(1).reverse().map(([x, z, nx, nz]) => [-x, z, -nx, nz]).concat(half);
    const profile = [[-0.135,-0.049],[-0.03,-0.063],[-0.011,-0.06],[-0.002,-0.048],
      [0,0.019],[-0.003,0.024],[0,0.028],[-0.001,0.045],[-0.011,0.058],
      [-0.024,0.062],[-0.135,0.056],[-0.135,-0.049]];
    const point = (i, j) => {
      const [x, z, nx, nz] = path[i], [p, h] = profile[j];
      // İç duvarı köşede yarıçapın ötesine katlama.
      const wall = p < -0.1;
      const dx = wall ? -0.047 : p;
      const dz = wall ? mix(p,-0.068,abs(nx)) : p;
      const sweep = sm((tip + 0.094 - z)/0.094) * ((y+h-cy)**2 / (2*radius));
      return [x + nx * dx, y + h, d * (z + nz * dz - sweep)];
    };
    const n = path.length - 1, m = profile.length - 1;
    grid(n, m, (u, v) => point(Math.round(u * n), Math.round(v * m)), M.two, d < 0, 0.84);
    const caps = [];
    for (const i of [0, n]) {
      const center = point(i, 0).map((x, j) => mix(x, point(i, 8)[j], 0.5));
      for (let j = 0; j < m; j++)
        tri(caps, center, point(i, j), point(i, j + 1), (i === n) === front);
    }
    raw(caps, M.dark);
  }
  k.kap('on', true); bumper(1, 0.162); k.kap();
  k.kap('arka', true); bumper(-1, 0.164); k.kap();

  // Alt etek ve ön hava yönlendiricisi.
  function apron(d, section, m) {
    grid(26, section.length - 1, (u, v) => {
      const [h, y, z, sweep] = section[Math.round(v * (section.length - 1))], x = 2*u-1;
      return [h*x, y, (d > 0 ? zf : zr) + d * (z - sweep * x**6)];
    }, m, d < 0, 0.72);
    for (const s of S) {
      grid(1,section.length-1,(u,v) => {
        const [x,y,z,e] = section[Math.round(v*(section.length-1))];
        return [s*x*(1-u*0.18),y,(d>0?zf:zr)+d*(z-e-u*0.078)];
      },m,d*s<0);
    }
  }
  apron(1, [[0.508,-0.082,-0.118,0.073],[0.555,-0.085,-0.008,0.073],[0.606,-0.079,-0.025,0.085],
    [0.673,0.003,-0.037,0.095],[0.677,0.022,-0.059,0.091]], M.dark);
  apron(-1, [[0.53,-0.093,-0.171,0.05],[0.544,-0.089,-0.061,0.055],
    [0.628,-0.027,-0.022,0.072]], M.inner);
  apron(-1, [[0.628,-0.027,-0.022,0.072],[0.72,0.055,-0.02,0.093],
    [0.754,0.13,0.004,0.093]], M.body);

  // Yuvarlatılmış çerçeve. Geniş yüzlerde de eğriliği örnekle.
  function outline(x, y, a, h, r, n = 3, fixed = false) {
    const p = [];
    for (let i = 0; i < 4; i++) {
      const dx = i === 0 || i === 3 ? 1 : -1, dy = i < 2 ? 1 : -1;
      for (let j = 0; j <= n; j++) {
        const q = (i + j/n) * PI/2;
        p.push([x + dx*(a-r) + r*cos(q), y + dy*(h-r) + r*sin(q)]);
      }
    }
    return subdivide(p, fixed ? n + 1 : 0);
  }
  function subdivide(p, corner = 0) {
    return p.flatMap((v, i) => {
      const q = p[(i+1)%p.length];
      let count = Math.ceil(Math.hypot(q[0]-v[0], q[1]-v[1])/0.11);
      // Eşleşen iç ve dış çerçevelerde kenar başına aynı sayıda nokta.
      if (corner) {
        const side = (i+1)/corner;
        count = Number.isInteger(side) ? (side%2 ? 13 : 5) : 1;
      }
      return Array.from({ length: count }, (_, j) => v.map((e,k) => mix(e,q[k],j/count)));
    });
  }
  function tile(map, d, m, x, y, a, h, r, back, face) {
    const edge = outline(x,y,a,h,r), A = [], mid = map(x, y, face);
    const at = (i,z) => map(...edge[i % edge.length],z);
    for (let i = 0; i < edge.length; i++) {
      quad(A,at(i,back),at(i+1,back),at(i+1,face),at(i,face),d<0);
      tri(A,mid,at(i,face),at(i+1,face),d<0);
    }
    raw(A,m,0.75);
  }
  // Yatay lameller, kırmızı fitil ve iki yuvarlak optik.
  const gy = 0.334, lx = 0.614;
  const grille = (x,y,o) => [x,y,zf + 0.011 - 0.014*(x/0.751)**2 + o];
  tile(grille,1,M.inner,0,gy,0.75,0.105,0.032,-0.026,0.007);
  tube(outline(0,gy,0.738,0.095,0.025,5).map(p => grille(...p,0.018)), 0.0056,M.red,7,true);
  for (let i = -4; i <= 4; i++) {
    const y = gy + 0.019*i, a = lx - sqrt(0.1**2 - (y-gy)**2) + 0.005;
    grid(14,3,(u,v) => {
      const [dy,z] = [[-0.006,0.004],[-0.003,0.021],[0.002,0.022],[0.006,0.004]][Math.round(v*3)];
      return grille(a*(2*u-1), y+dy, z);
    },M.dark,false,0.92);
  }
  for (let i = -3; i <= 3; i++) {
    const x = i*0.146;
    rbox(M.dark,0.005,0.178,0.011,...grille(x,gy,0.009),0.002);
  }
  for (const s of S) {
    const x = s*lx, z = grille(x,gy,0.022)[2];
    cyl(M.dark,0.099,0.022,x,gy,z-0.01,'z',0.099,44);
    ring(M.chrome,0.089,0.005,x,gy,z+0.002,44);
    const dish = (profile,m) => grid(40,profile.length-1,(u,v) => {
      const [r,d] = profile[Math.round(v*(profile.length-1))];
      return [x + r*cos(u*2*PI),gy + r*sin(u*2*PI),z+d];
    },m,true,0.8);
    dish([[0,0.007],[0.03,0.005],[0.056,0.003],[0.074,0.008],[0.085,0.002]],M.chrome);
    dish([[0,0.012],[0.018,0.009],[0.026,0.006]],M.lamp);
    dish([[0,0.026],[0.034,0.023],[0.064,0.017],[0.085,0.005]],M.lens);
    for (let i = -6; i <= 6; i++) {
      const dx = i*0.012, h = sqrt(0.08**2-dx*dx);
      tube(seq(4,u => {
        const dy = h*(2*u-1);
        return [x+dx,gy+dy,z+0.023-2.4*(dx*dx+dy*dy)];
      }),0.00078,M.white,4);
    }
    const signal = (x,y,o) => [x,y,zf+0.111-0.016*(x/0.721)**2 + o];
    k.kap('on');
    tile(signal,1,M.inner,x,0.151,0.081,0.03,0.008,-0.01,0.004);
    tile(signal,1,M.amber,x,0.151,0.067,0.019,0.005,0.003,0.006);
    k.kap();
  }
  k.kap('on');
  rbox(M.dark,0.478,0.124,0.048,0,0.073,zf+0.057,0.006);
  rbox(M.white,0.46,0.105,0.006,0,0.073,zf+0.082,0.002);
  k.kap();

  // Dik bagaj kapağı, plakalık ve iki katlı stop grubu.
  const back = (x,y,o) => [x,y,R.faceZ(x,y,-1)-o];
  const ly = 0.362;
  tile(back,-1,M.dark,0,ly,0.768,0.087,0.013,-0.012,0.006);
  tile(back,-1,M.body,0,ly,0.315,0.08,0.007,0.004,0.011);
  tile(back,-1,M.inner,0,ly,0.283,0.071,0.008,0.008,0.017);
  tile(back,-1,M.white,0,ly,0.266,0.057,0.005,0.016,0.021);
  for (const s of S) {
    tile(back,-1,M.inner,s*0.533,ly,0.236,0.085,0.01,0.001,0.018);
    for (const [a,e,row,m] of [
      [0.307,0.451,1,M.red],[0.456,0.563,1,M.white],[0.569,0.761,1,M.amber],
      [0.307,0.45,-1,M.red],[0.454,0.648,-1,M.red],[0.652,0.761,-1,M.red]
    ]) {
      const x = s*(a+e)*0.5, y = ly+row*0.04;
      tile(back,-1,m,x,y,(e-a)*0.5,0.035,0.004,0.016,0.026);
      for (const sign of S) {
        const lineY = y + sign*0.029;
        tube(S.map(d => back(x+d*((e-a)/2-0.005),lineY,0.026)),0.0016,m,5);
      }
    }
    cyl(M.metal,0.004,0.003,...back(s*0.24,ly,0.022));
  }
  cyl(M.dark,0.018,0.022,...back(0,0.513,0.009));
  cyl(M.chrome,0.011,0.006,...back(0,0.513,0.021));
  rbox(M.inner,0.003,0.013,0.004,...back(0,0.513,0.024),0);
  k.exhaust(0.478,zr+0.025);

  // Arka camın etrafındaki geniş siyah kaplama.
  const h = t-b, hw = w-0.024;
  const inner = outline(0,h/2-0.005,hw-0.092+0.005,h/2-0.05,0.053,6,true);
  const outer = outline(0,h/2-0.003,hw-0.022,h/2-0.011,0.019,6,true);
  const surround = [];
  for (let i=0; i<inner.length; i++) {
    const edge = (p,j) => C.rm(...p[j%p.length],0.0035);
    quad(surround,edge(outer,i),edge(outer,i+1),edge(inner,i+1),edge(inner,i),true);
  }
  raw(surround,M.dark);
  const pivot = C.rm(0.086,0.024,0.013);
  cyl(M.dark,0.015,0.034,...pivot);
  tube([pivot,C.rm(0.192,0.062,0.032),C.rm(0.362,0.144,0.015)],0.008,M.dark);
  tube(seq(6,u => C.rm(0.351+0.043*u,0.071+0.31*u,0.001)),0.008,M.dark,6);

  // Kapı aralığı, kol, eşik ve ayna.
  for (const s of S) {
    const p = (z,y,o=0) => R.at(s,z,y,o);
    const side = (z,y,o=0) => [s*(C.sx(y)+o), y, z];
    seam(R,s,[[-0.431,0.55],[-0.431,0.27],[-0.432,0.046],[-0.422,0.022],
      [-0.399,0.013],[0.699,0.013],[0.716,0.029],[0.732,0.26],[0.732,0.55]],0.0026);
    const post = z => [p(z,0.55),p(z,0.565,0.004),side(z,b,0.003),side(z,0.63,0.001)];
    tube([...post(-0.431),...seq(5,u => side(mix(-0.43,-0.418,u),mix(0.66,t-0.045,u),0.001)),side(-0.4,t-0.022),
      side(-0.351,t-0.02),side(0.281,t-0.02),side(0.323,t-0.032),
      ...seq(7,u => side(mix(0.335,0.732,u),mix(t-0.044,b,u),0.001)),
      p(0.732,0.565,0.004),p(0.732,0.55)],0.0024,M.inner,5);
    for (const z of [-0.37,-0.23]) rbox(M.dark,0.022,0.03,0.03,...p(z,0.506,0.008),0.007);
    rbox(M.dark,0.022,0.025,0.17,...p(-0.3,0.506,0.021),0.008);
    rbox(M.metal,0.004,0.006,0.12,...p(-0.292,0.511,0.032),0.001);
    cyl(M.chrome,0.009,0.008,...p(-0.368,0.505,0.033),'x');
    patch(R,s,-ax+radius+0.02,ax-radius-0.02,()=>base+0.021,()=>0.002,0.006,M.dark,28);
    tube([side(0.344,b+0.031,-0.008),[s*0.77,0.624,0.337],[s*0.837,0.679,0.323]],0.019,M.dark);
    rbox(M.dark,0.153,0.107,0.067,s*0.883,0.694,0.317,0.023,
      (x,y,z) => [x,y+0.045*s*x,z-0.19*s*x]);
    rbox(M.chrome,0.131,0.086,0.008,s*0.883,0.694,0.282,0.004,
      (x,y,z) => [x,y+0.045*s*x,z-0.19*s*x]);
    tube(seq(6,u => [s*(C.wt+0.001),t-0.004,mix(t0+0.016,t1-0.012,u)]),0.006,M.dark);
  }

  // Sağ arka çamurluktaki kapak.
  const cap = (u,r,o) => {
    const z = -1.358 + r*cos(u*2*PI), y = 0.533+r*sin(u*2*PI);
    return [-0.765+0.248*(y-0.533)-o,y,z];
  };
  const capProfile = [[0,0.022],[0.045,0.022],[0.053,0.018],[0.055,0.011],
    [0.061,0.011],[0.062,-0.017]];
  grid(36,5,(u,v)=>cap(u,...capProfile[Math.round(v*5)]),M.dark,true);
  cyl(M.metal,0.007,0.011,-0.785,0.533,-1.358,'x');

  for (const x of [0.479,-0.048]) {
    const foot = C.fm(x,0.018,0.014);
    cyl(M.dark,0.014,0.032,...foot);
    tube([foot,C.fm(x-0.117,0.047,0.033),C.fm(x-0.27,0.066,0.015)],0.007,M.dark,6);
    tube(seq(6,u => C.fm(x-0.473+0.409*u,0.082-0.022*u,0.006)),0.007,M.dark,6);
  }

  // Cam fitillerinin kabine bakan yüzü.
  function gasket(points, map, flip) {
    const n = points.length, A = [];
    const strip = points.map(([a,h],i) => {
      const p = points[(i+n-1)%n], q = points[(i+1)%n];
      const dx = q[0]-p[0], dy = q[1]-p[1], l = Math.hypot(dx,dy);
      return [-0.009,0.012].map(r => map(a-dy*r/l,h+dx*r/l,-0.015));
    });
    strip.forEach(([p,q],i) => {
      const [a,b] = strip[(i+1)%n];
      quad(A,p,a,b,q,flip);
    });
    raw(A,M.dark);
  }
  for (const [map,inset,flip] of [[C.fm,0.055,true],[C.rm,0.092,false]]) {
    const a = hw-inset;
    gasket(glassEdge([[-a,0.05,0.05],[a,0.05,0.05],[a,h-0.06,0.05],[-a,h-0.06,0.05]]),map,flip);
  }
  for (const s of S) {
    for (const glass of [door,rear]) gasket(glass,(z,y,c) => [s*(C.sx(y)+c),y,z],s<0);
    // Alt sacın ışık tutan kırımı.
    const rib = [[0.094,-0.002],[0.102,0.004],[0.11,0.005],[0.12,-0.002]];
    grid(36,3,(u,v) => {
      const [y,dx] = rib[Math.round(3*v)];
      return R.at(s,(ax-radius-0.02)*(2*u-1),y,dx);
    },M.body,s>0,0.95);
    tube(seq(8,u => C.rm(s*(hw-0.012),h*u,0.001)),0.0025,M.inner,5);
    tube([C.rm(s*(hw-0.012),0,0.001),back(s*0.73,0.552,0.002),
      back(s*0.742,0.455,0.001)],0.0025,M.dark,5);
  }
  tube(seq(12,u => back(1.484*u-0.742,0.452,0.001)),0.0028,M.dark,6);
  // Kaput hava kanalları ve tavan anteni.
  const vent = g1+0.121;
  for (const s of S) for (let i=0; i<24; i++) {
    const x = s*(0.048+i*0.017);
    tube([vent-0.025,vent+0.025].map(z => [x,R.topY(x,z)-0.001,z]),0.004,M.inner,5);
  }
  tube(seq(16,u => {
    const x = 1.35*u-0.675, z = g1+0.065+0.028*(1-(2*u-1)**2);
    return [x,R.topY(x,z),z];
  }),0.0025,M.dark,5);
  const az = t0+0.176;
  cyl(M.dark,0.024,0.032,0,roof-0.005,az,'y',0.014);
  tube([[0,roof,az],[0,roof+0.267,az-0.141]],0.0038,M.dark,6);
};
