'use strict';

(globalThis.OTO ||= {}).konfor = k => {
  const { M, S, X, base, hood, roof, zf, zr, ax, ar, cl, sm, mix, raw, quad, tri,
    grid, tube, rbox, cyl, cabin, exhaust } = k;
  const { abs, max, min, sqrt, sin, cos, PI } = Math;
  const seq = (n, f) => Array.from({length: n+1}, (_, i) => f(i/n));
  const b = hood + 0.023, t = roof - 0.058, w = X - 0.046;
  const g0 = zr + 0.087, g1 = 0.84, t0 = g0 + 0.215, t1 = g1 - 0.399;
  const ic = { z0: g0 + 0.014, z1: g1 + 0.009, fl: base + 0.061, fh: 0.278,
    zs: -0.93, F: z => z < ic.zs ? ic.fh : ic.fl, xw: () => w - 0.032 };

  // Kaputun dış omuzları ortadaki düz sacın üstüne çıkar.
  const end = d => d > 0 ? zf : zr;
  const front = z => cl((z-g1)/(zf-g1), 0, 1);
  const roll = z => sm((z-zf+0.13)/0.13);
  const height = z => b - 0.029*front(z) - 0.046*roll(z) - 0.013*sm((g0-z)/0.083);
  const fold = z => height(z) - 0.053;
  const width = z => {
    const r = 0.034, u = max(0, r - abs(end(z)-z));
    return X - 0.008*sm((abs(z)-1.45)/0.55) - r + sqrt(r*r-u*u);
  };
  const face = (d,x,y) => end(d) + d*(0.013*(1-(x/X)**2)
    + (d>0 ? 0.062*(y-0.5) : -0.091*(y-0.32)) - 0.073*sm((0.244-y)/0.19));
  const at = (x,y,z) => [x,y,z+(face(Math.sign(z),x,y)-end(z))*sm(1-abs(z-end(z))/0.155)];
  const sill = z => base + 0.006 + 0.115*sm((abs(z)-ax-0.33)/0.27);
  const bottomY = z => base + 0.095*sm((abs(z)-ax-0.33)/0.28);
  const radius = ar-0.027, cy = 0.196, rise = 0.454;
  const edge = z => {
    const u = abs(abs(z)-ax)/radius;
    return u >= 1 ? sill(z) : cy + rise*sqrt(1-u*u);
  };
  const side = (z,y) => {
    const q = cl((fold(z)-y)/0.65,0,1);
    return width(z) - 0.012*q - 0.051*q**5;
  };
  const belt = (s,z,y,o=0) => at(s*(side(z,y)+o),y,z);
  const ridge = z => 0.682 - 0.052*front(z);
  const top = (x,z) => height(z) + 0.008*(1-(x/0.78)**2)
    - 0.036*sm((z-g1-0.017)/0.15)*(1-roll(z))*sm((ridge(z)-abs(x))/0.055);
  function section(z) {
    const h = height(z), a = width(z), f = fold(z);
    const p = [0,0.09,0.21,0.39,0.65,0.89,1].map(u => belt(1,z,mix(edge(z),f,u)));
    p.push(at(a-0.002,f+0.009,z),at(a-0.017,h-0.012,z),
      at(a-0.029,h-0.003,z),at(a-0.047,h,z));
    const r = ridge(z);
    for (const x of [a-0.064,r+0.016,r,r-0.012,r-0.04,r-0.055,r-0.078,0.45,0.24,0])
      p.push(at(x,top(x,z),z));
    return p;
  }

  // Aynı istasyonlarda çamurluğu, iç davlumbazı ve döşemeyi kapat.
  const Z = [ic.z0,ic.z1,ic.zs,g0,g1,0,-0.93,0.93];
  for (const d of S) {
    for (const a of [0,0.001,0.004,0.01,0.019,0.034,0.055,0.08,0.105,0.13,0.155])
      Z.push(end(d)-d*a);
    Z.push(...seq(30,u => d*ax+(radius-0.00001)*cos(u*PI)));
    for (const s of S) Z.push(d*ax+s*radius);
  }
  Z.push(...seq(8,u => 0.76+u*0.24));
  const stations = Z.sort((a,b) => a-b).filter((z,i) => !i || z-Z[i-1]>1e-6);
  const rows = stations.map(section), body = [], liner = [], trim = [], floor = [];
  for (const s of S) {
    const reflect = ([x,y,z]) => [s*x,y,z];
    for (let j=1; j<rows.length; j++) {
      const a = rows[j-1].map(reflect), c = rows[j].map(reflect);
      const z = stations[j-1], zz = stations[j], mid = (z+zz)/2;
      const open = mid>ic.z0 && mid<ic.z1;
      for (let i=0; i<(open ? 11 : a.length-1); i++)
        quad(body,a[i],a[i+1],c[i+1],c[i],s<0);
      const ix = s*(mid<0 ? 0.535 : 0.37);
      const inner = p => [ix,p[1],p[2]];
      quad(liner,a[0],c[0],inner(c[0]),inner(a[0]),s<0);
      const foot = p => [ix,bottomY(p[2]),p[2]];
      quad(liner,inner(a[0]),inner(c[0]),foot(c[0]),foot(a[0]),s<0);
      quad(liner,foot(a[0]),foot(c[0]),[0,foot(c[0])[1],c[0][2]],[0,foot(a[0])[1],a[0][2]],s<0);
      if (open) {
        const y = ic.F(mid), x = s*ic.xw();
        quad(trim,a[11],c[11],[x,y,zz],[x,y,z],s>0);
        const wheel = abs(mid+ax)<radius;
        const low = wheel ? ix : x;
        quad(floor,[low,y,z],[low,y,zz],[0,y,zz],[0,y,z],s>0);
        if (wheel) {
          const hump = p => [ix,max(y,p[1]+0.012),p[2]];
          const outside = p => [x,hump(p)[1],p[2]];
          quad(trim,[ix,y,z],[ix,y,zz],hump(c[0]),hump(a[0]),s<0);
          quad(trim,hump(a[0]),hump(c[0]),outside(c[0]),outside(a[0]),s<0);
        }
      }
    }
    for (const d of S) {
      const row = (d>0 ? rows.at(-1) : rows[0]).map(reflect);
      const rim = row.slice(6);
      for (let i=0;i<rim.length-1;i++) {
        const p = (j,h) => {
          const x = rim[i+j][0]*row[h][0]/rim[0][0], y = row[h][1];
          return [x,y,face(d,x,y)];
        };
        for (let h=0;h<6;h++) quad(body,p(1,h),p(0,h),p(0,h+1),p(1,h+1),s!==d);
        quad(body,p(1,6),p(0,6),rim[i],rim[i+1],s!==d);
        const bottom = ([x]) => [x,bottomY(row[0][2]),row[0][2]];
        quad(liner,bottom(p(1,0)),bottom(p(0,0)),p(0,0),p(1,0),s!==d);
      }
    }
  }
  for (const [z,lo,hi] of [[ic.z0,ic.fh,b],[ic.z1,ic.fl,b],[ic.zs,ic.fl,ic.fh]]) {
    const x = ic.xw();
    quad(trim,[-x,lo,z],[x,lo,z],[x,hi,z],[-x,hi,z],z>0);
  }
  raw(body,M.body,0.91);
  raw(liner,M.inner,0.64);
  raw(trim,M.trim);
  raw(floor,M.carpet);

  // Düz B ve C direkleri için yan camların kendi kalıpları.
  function pane(left,right,upperRight,upperLeft) {
    const p = [[left,b+0.04],[right,b+0.04],[upperRight,t-0.047],[upperLeft,t-0.047]];
    return p.flatMap((a,i) => {
      const toward = (a,c,r) => {
        const q = r/Math.hypot(c[0]-a[0],c[1]-a[1]);
        return a.map((x,j) => mix(x,c[j],q));
      };
      const c = p[(i+1)%4], u = toward(a,p[(i+3)%4],0.034), v = toward(a,c,0.034);
      const end = toward(c,a,0.034);
      return [...seq(4,q => a.map((x,j) => mix(mix(u[j],x,q),mix(x,v[j],q),q))),
        ...[0.25,0.5,0.75].map(q => v.map((x,j) => mix(x,end[j],q)))];
    });
  }
  const windows = [pane(-1.836,-1.112,-1.086,-1.685),
    pane(-1.04,-0.247,-0.249,-1.015),pane(-0.174,0.729,0.392,-0.176)];
  const paint = M.body;
  let C;
  try {
    M.body = M.dark;
    C = cabin({ic,b,t,w,g0,g1,t0,t1,tum:0.12,rows:2,win:{map:()=>windows},
      bow:0.034,crown:0.014,rearIn:0.08,roofM:M.white});
  } finally {
    M.body = paint;
  }


  // Yağmur oluğu tavanın dört köşesini de dolaşır.
  const roofPath = [];
  for (const s of S) {
    const r = 0.04, a = C.wt-r;
    for (const d of S) {
      const l = d*s>0 ? C.L1 : C.L0;
      for (let i=0;i<=7;i++) {
        const q = (d>0 ? i : 7-i)*PI/14;
        roofPath.push([s*(a+r*cos(q)),l+s*d*r*(sin(q)-1),s*cos(q),s*d*sin(q)]);
      }
      if (d>0) for (let j=1;j<18;j++) {
        const u = 1-j/9;
        roofPath.push([s*a*u,l+s*0.034*(1-u*u),0,s]);
      }
    }
  }
  function gutter(profile,m) {
    const n = roofPath.length, h = profile.length-1;
    grid(n,h,(u,v) => {
      const [x,z,nx,nz] = roofPath[Math.round(u*n)%n];
      const [o,y] = profile[Math.round(v*h)];
      return [x+nx*o,t+y,z+nz*o];
    },m,true,0.82);
  }
  gutter([[-0.026,-0.023],[0.01,-0.023],[0.017,-0.018],[0.017,-0.009]],M.dark);
  gutter([[0.017,-0.011],[0.019,-0.006],[0.019,0.008],[0.015,0.012],[-0.029,0.011]],M.white);

  // Dar dış kıvrım ve kemerin içe dönen sac kenarı.
  for (const s of S) for (const d of S) {
    const arc = seq(30,q => [cos(q*PI),sin(q*PI),cy]);
    for (const j of S) {
      const z = d*ax+j*radius;
      const ends = [sill(z),0.12].map(y => [j,0,y]);
      if (j>0) arc.unshift(...ends);
      else arc.push(...ends.reverse());
    }
    const lip = [[-0.004,-0.024],[-0.003,0.004],[0.005,0.012],[0.016,0.014],[0.024,0.01],[0.034,-0.002]];
    const n = arc.length-1;
    grid(n,5,(u,v) => {
      const [a,h,y0] = arc[Math.round(u*n)], [dr,dx] = lip[Math.round(v*5)];
      const z = d*ax+a*(radius+dr), y = y0+h*(rise+dr);
      return belt(s,z,y,dx);
    },M.body,s<0,0.81);
  }


  // Dar tampon: kesit yüz boyunca ilerleyip çamurluğa döner.
  const bumperZ = (d,x) => end(d)+d*(0.105-0.022*x*x);
  function bumper(d) {
    const h = d>0 ? 0.204 : 0.187;
    const path = seq(10,q => [0.75*q,bumperZ(d,0.75*q),0,d,0]);
    for (let i=1;i<=12;i++) {
      const a = PI*i/24;
      path.push([0.75+0.129*sin(a),bumperZ(d,0.75)-d*0.147*(1-cos(a)),sin(a),d*cos(a),0]);
    }
    const last = ax+radius+0.024;
    for (const q of [0.4,0.78,0.92,1]) {
      path.push([0.879,d*mix(abs(path[22][1]),last,q),1,0,sm((q-0.78)/0.22)]);
    }
    const profile = [[0.136,-0.055],[0.028,-0.06],[0.011,-0.057],[0.002,-0.045],
      [0,-0.033],[0,0.024],[0.003,0.032],[0.002,0.043],[0.008,0.054],
      [0.018,0.058],[0.136,0.058],[0.136,-0.055]];
    for (const s of S) {
      const sections = path.map(([x,z,nx,nz,tip]) => profile.map(([depth,y]) => {
        const i = depth*(1-0.48*nx);
        return [s*(x-nx*i-0.01*tip),h+y,z-nz*i];
      }));
      const a = [];
      for (let i=1;i<sections.length;i++) for (let j=1;j<profile.length;j++)
        quad(a,sections[i-1][j-1],sections[i][j-1],sections[i][j],sections[i-1][j],s!==d);
      const cap = sections.at(-1);
      for (let j=1;j<cap.length;j++) tri(a,[s*0.838,h,d*last],cap[j-1],cap[j],s===d);
      raw(a,M.dark,0.88);
    }
  }
  for (const d of S) { k.kap(d > 0 ? 'on' : 'arka', true); bumper(d); k.kap(); }

  // Izgara ve aydınlatma grupları, yüzün kendi eğiminde.
  const point = (d,x,y,o) => [x,y,face(d,x,y)+d*o];
  function panel(d,m,x,y,w,h,r,back,depth,map=point) {
    const edge = [];
    for (let i=0;i<4;i++) {
      const dx = (i===0 || i===3 ? 1 : -1)*(w/2-r), dy = (i<2 ? 1 : -1)*(h/2-r);
      for (let j=0;j<=3;j++) {
        const a = (i+j/3)*PI/2;
        edge.push([x+dx+r*cos(a),y+dy+r*sin(a)]);
      }
    }
    const a = [], center = map(d,x,y,depth);
    for (let i=0;i<edge.length;i++) {
      const p = edge[i], q = edge[(i+1)%edge.length];
      const n = Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/0.09);
      const pt = (j,z) => map(d,mix(p[0],q[0],j/n),mix(p[1],q[1],j/n),z);
      for (let j=0;j<n;j++) {
        quad(a,pt(j,back),pt(j+1,back),pt(j+1,depth),pt(j,depth),d<0);
        tri(a,center,pt(j,depth),pt(j+1,depth),d<0);
      }
    }
    raw(a,m,0.72);
  }
  const gy = 0.407, light = 0.574;
  panel(1,M.inner,0,gy,1.416,0.268,0.009,-0.008,0.009);
  for (let i=-4;i<=4;i++) {
    const y = gy+i*0.028;
    const len = light-sqrt(max(0,0.106**2-(gy-y)**2));
    grid(18,3,(u,v) => {
      const [dy,o] = [[-0.011,0.004],[-0.006,0.029],[0.004,0.03],[0.01,0.009]][Math.round(v*3)];
      return point(1,len*(2*u-1),y+dy,o);
    },M.dark,false,0.88);
  }
  for (let i=-3;i<=3;i++)
    rbox(M.dark,0.007,0.254,0.013,...point(1,i*0.137,gy,0.012),0.003);

  for (const s of S) {
    const lampX = s*light;
    function dish(m,profile) {
      const n = profile.length-1;
      grid(36,n,(u,v) => {
        const [r,o] = profile[Math.round(v*n)], a = u*2*PI;
        return point(1,lampX+r*cos(a),gy+r*sin(a),o);
      },m,true,0.75);
    }
    dish(M.dark,[[0.087,0.026],[0.096,0.031],[0.103,0.029],[0.11,0.013],[0.11,0.004]]);
    dish(M.chrome,[[0,0.012],[0.039,0.014],[0.076,0.023],[0.088,0.034],[0.094,0.03]]);
    dish(M.lamp,[[0,0.031],[0.021,0.028],[0.031,0.014]]);
    dish(M.lens,[[0,0.049],[0.035,0.047],[0.069,0.041],[0.089,0.033]]);
    for (let j=-5;j<=5;j++) {
      const x = j*0.015, h = sqrt(0.084**2-x*x);
      grid(1,6,(u,v) => {
        const y = (2*v-1)*h;
        return point(1,lampX+x+0.0016*(u-0.5),gy+y,0.047-1.96*(x*x+y*y));
      },M.white);
    }
  }
  k.kap('on');
  rbox(M.dark,0.426,0.119,0.024,0,0.13,bumperZ(1,0),0.009);
  rbox(M.white,0.405,0.096,0.006,0,0.13,bumperZ(1,0)+0.014,0.002);


  // Tampon altı rüzgârlığı ve plaka ayağı.
  const apron = [[0.51,0.018,-0.143],[0.57,0.014,-0.055],[0.612,0.02,-0.021],
    [0.723,0.133,0.024],[0.735,0.165,0.022],[0.723,0.178,-0.087],[0.51,0.018,-0.143]];
  const skirt = (u,i) => {
    const [x,y,z] = apron[i];
    return [x*u,y,zf+z-0.103*u**6];
  };
  grid(28,6,(u,v) => skirt(2*u-1,Math.round(6*v)),M.dark,false,0.8);
  for (const s of S) {
    const a = [];
    for (let i=0;i<6;i++) tri(a,[s*0.64,0.09,zf-0.146],skirt(s,i),skirt(s,i+1),s>0);
    raw(a,M.dark);
    rbox(M.inner,0.044,0.096,0.116,s*0.147,0.117,zf+0.044,0.005);
    cyl(M.metal,0.005,0.006,s*0.158,0.154,bumperZ(1,0)+0.018,'z',0.005,10);
  }
  k.kap();

  // İki parçalı kapak, üst kilit ve plaka yuvası.
  const rear = (x,y,o=0) => point(-1,x,y,o);
  const split = 0.554;
  tube(seq(16,q => rear((2*q-1)*0.81,split,0.001)),0.005,M.inner,6);
  for (const s of S) {
    tube(seq(5,q => rear(s*0.641,mix(0.24,split,q),0.001)),0.0038,M.dark,5);
    tube([rear(s*0.64,split),rear(s*0.689,0.64),rear(s*0.712,0.706),
      C.rm(s*0.718,0.006,0.001)],0.003,M.dark,5);
  }
  panel(-1,M.inner,0,0.403,0.483,0.154,0.011,-0.002,0.01);
  panel(-1,M.white,0,0.402,0.438,0.112,0.006,0.009,0.013);
  panel(-1,M.dark,0,0.492,0.499,0.038,0.006,-0.004,0.04);
  panel(-1,M.dark,0,0.687,0.212,0.043,0.012,-0.009,0.032);
  cyl(M.metal,0.012,0.008,...rear(0,0.687,0.033));
  for (const s of S) {
    cyl(M.metal,0.005,0.005,...rear(s*0.177,0.414,0.014),'z',0.005,10);
    const x = s*0.743;
    panel(-1,M.amber,x,0.497,0.16,0.068,0.009,0.026,0.031);
    panel(-1,M.white,x-s*0.042,0.421,0.065,0.061,0.004,0.026,0.032);
    for (const y of [0.32,0.383,0.459])
      tube(S.map(j => rear(x+j*0.084,y,0.029)),0.0026,M.inner,5);
  }
  exhaust(-0.43,zr+0.017);

  // Kavisli sinyal ve stop camı, çamurluğa kesintisiz döner.
  for (const s of S) {
    function corner(d,m,left,low,high,o) {
      const lens = o>0.02;
      const curve = [[left,0],[0.753,0],[0.823,0],[0.84,0.003],[0.85,0.009],
        [0.856,0.019],[0.859,0.035],[0.859,0.081],[0.856,0.09]];
      const p = (u,v,inner) => {
        const [x,z] = curve[Math.round(u*8)];
        const bevel = v===0 || v===1 ? 0.003 : 0;
        const a = x - sm(z/0.035)*((lens?0:0.005)+bevel+(inner?0.028:0));
        const y = mix(low,high,[0,0.04,0.5,0.96,1][Math.round(v*4)]);
        return point(d,s*a,y,(inner?-0.009:o)-z-bevel);
      };
      grid(8,4,(u,v) => p(u,v,false),m,s!==d);
      for (const e of [0,1]) {
        grid(8,1,(u,v) => p(u,e,v),m,(s===d)===!!e);
        grid(1,4,(u,v) => p(e,v,u),m,(s===d)!==!!e);
      }
    }
    corner(1,M.dark,0.695,0.275,0.539,0.012);
    corner(1,M.amber,0.706,0.385,0.526,0.03);
    corner(1,M.white,0.706,0.288,0.38,0.029);
    corner(-1,M.inner,0.65,0.257,0.546,0.012);
    corner(-1,M.red,0.66,0.267,0.535,0.028);
    for (const d of S) for (let i=0;i<11;i++) {
      const y = 0.29+0.023*i;
      const x = d>0 ? 0.772 : 0.743;
      const depth = d>0 ? 0.03 : (y>0.46?0.031:0.028);
      grid(2,2,(u,v) => point(d,s*x+(2*u-1)*(d>0 ? 0.058 : 0.075),
        y+0.0025*v,depth+(v===0.5?0.002:0)),M.lens,d<0);
    }
  }


  // Çıta profili ve beldeki keskin sac izi.
  for (const s of S) {
    const sidePoint = (z,y,o=0.001) => belt(s,z,y,o);
    const windowPoint = (z,y,o=0) => [s*(C.sx(y)+o),y,z];
    const strip = (a,e,section,m) => {
      const n = section.length-1;
      grid(10,n,(u,v) => {
        const [y,o] = section[Math.round(v*n)];
        return sidePoint(mix(a,e,u),y,o*(u===0||u===1 ? 0.35 : 1));
      },m,s>0,0.86);
    };
    strip(-0.94,0.94,[[-0.004,-0.037],[0,0.007],[0.023,0.011],[0.062,0.008],[0.068,-0.003]],M.dark);
    const trimLine = [[0.207,-0.003],[0.212,0.011],[0.245,0.013],[0.251,0.007],[0.253,-0.001]];
    for (const [a,e] of [[-0.915,-0.214],[-0.207,0.784],[0.793,0.914]])
      strip(a,e,trimLine,M.dark);
    for (const [a,e] of [[-2.026,-1.72],[-1.078,1.078],[1.72,1.986]]) {
      const y = z => 0.55-0.004*z;
      strip(a,e,[[0.543,-0.002],[0.551,0.005],[0.561,0.002],[0.565,-0.002]],M.body);
      tube(seq(6,u => sidePoint(mix(a,e,u),0.55,0.005)),0.003,M.dark,5);
    }

    // Panellerin dikey aralıkları omuz üzerinden cam dikmelerine çıkar.
    for (const z of [-1.076,-0.21,0.788]) {
      const p = section(z).slice(6,12).reverse().map(([x,y,l]) => [s*(x+0.001),y+0.001,l]);
      const y0 = z<-1 ? 0.555 : 0.064;
      tube([...p,...seq(8,q => sidePoint(z,mix(fold(z)-0.006,y0,q)))],0.0032,M.inner,5);
    }
    for (const z of [-0.948,-0.082]) {
      const y = 0.605;
      rbox(M.dark,0.025,0.073,0.123,...sidePoint(z,y,0.006),0.011);
      rbox(M.metal,0.01,0.039,0.086,...sidePoint(z,y+0.005,0.02),0.004);
      rbox(M.chrome,0.011,0.012,0.087,...sidePoint(z,y+0.02,0.022),0.003);
      cyl(M.inner,0.009,0.009,...sidePoint(z-0.042,y-0.02,0.018),'x',0.009,12);
    }
    // Sabit ön kelebek camı, arka kapı bölmesi ve ayna.
    for (const [a,e] of [[0.395,0.332],[-0.888,-0.857]]) {
      grid(4,9,(u,v) => {
        const [dz,o] = [[-0.013,-0.025],[-0.013,-0.004],[0,0],[0.013,-0.004],[0.013,-0.025]][Math.round(u*4)];
        return windowPoint(mix(a,e,v)+dz,mix(b+0.035,t-0.045,v),o);
      },M.dark,s>0);
      grid(1,9,(u,v) => windowPoint(mix(a,e,v)+0.026*(u-0.5),mix(b+0.035,t-0.045,v),-0.025),M.dark,s<0);
    }
    tube([windowPoint(0.542,b+0.022,-0.008),[s*0.86,0.782,0.53],[s*0.906,0.813,0.52]],0.022,M.dark,8);
    const rotate = (x,y,z) => [x,y+0.045*s*x,z-0.24*s*x];
    rbox(M.dark,0.174,0.119,0.077,s*0.951,0.847,0.51,0.023,rotate);
    rbox(M.chrome,0.15,0.095,0.009,s*0.951,0.847,0.472,0.004,rotate);
  }

};
