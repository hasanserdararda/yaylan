'use strict';

(globalThis.OTO ||= {}).buggy = k => {
  const { T, M, S, X, base, hood, roof, zf, zr, ax, c1, group, mix, sm,
    raw, tri, quad, grid, tube, bend, cyl, rbox, cabin, ring } = k;
  const { abs, sin, cos, PI, min, max, sqrt } = Math;
  const seq = (n, f) => Array.from({length: n+1}, (_, i) => f(i/n));
  const pipe = (path, r, m = M.chrome, rad = 0.085) => tube(bend(path, rad), r, m, 10);
  const b = hood + 0.185, t = roof - 0.062, w = X + 0.086;
  const g1 = c1, g0 = -1.025, t1 = 0.437, t0 = -0.725, d = 0.019;
  const ic = { z0: -0.745, z1: g1, fl: base+0.075, zs: -0.745,
    F: () => ic.fl, xw: () => w };

  // cabin kapalı yan paneller de basar. Yalnız bu grupta, ağlar eklenirken
  // iki düz yan paneli ve kapı donanımını ayıkla. Ön ve arka camlar kalır.
  const cabinParts = new Set([M.two, M.trim, M.chrome, M.dash, M.dark]);
  function openSides({child}) {
    const {material: m, geometry: geo} = child;
    if (!cabinParts.delete(m)) return;
    if (!cabinParts.size) group.removeEventListener('childadded', openSides);
    const {position, normal} = geo.attributes, p = position.array, n = normal.array;
    const side = x => min(abs(abs(x)-w), abs(abs(x)-w+d)) < 0.00001;
    const door = i => abs(p[i]) > w-.056 && abs(p[i]) < w+.003 &&
      p[i+2] > g1-.92 && p[i+2] < g1-.39 && p[i+1] < b;
    let dest = 0;
    for (let i = 0; i < p.length; i += 9) {
      if ((m === M.two || m === M.trim) && side(p[i]) && side(p[i+3]) && side(p[i+6])) continue;
      if ((m === M.chrome || m === M.dash || m === M.dark) &&
          door(i) && door(i+3) && door(i+6)) continue;
      if (dest !== i) {
        p.copyWithin(dest, i, i+9);
        n.copyWithin(dest, i, i+9);
      }
      dest += 9;
    }
    if (dest === p.length) return;
    geo.setAttribute('position', new T.BufferAttribute(p.subarray(0,dest), 3));
    geo.setAttribute('normal', new T.BufferAttribute(n.subarray(0,dest), 3));
  }
  group.addEventListener('childadded', openSides);
  M.two.roughness = .78;
  M.two.clearcoat = .06;
  // Çerçeve ve arka camın çevresi tenteyle aynı renkte.
  const paint = M.body;
  let C;
  try {
    M.body = M.two;
    C = cabin({ic, b, t, g0, g1, t0, t1, w, d, tum: 0, bow: 0, win: [],
      rearIn: 0.09, roofM: M.two, crown: 0.022});
  } finally { M.body = paint; }

  // Kesit tablosu: z, dış genişlik, çamurluk tepesi, iç kenar x/y,
  // orta yükseklik, alt tekne eni ve taban. Eğimi komşu kesitlerden al.
  const stations = [
    [zr,     .753,.567,.43,.567,.573,.3,.387],
    [-1.52,  .825,.575,.43,.571,.577,.3,.417],
    [-1.46,  .882,.62, .43,.607,.617,.3,.415],
    [-1.33,  .918,.71, .43,.65,.65,.288,.41],
    [-ax,    .928,.75, .43,.647,.645,.28,.4],
    [-1.00,  .904,.716,.49,.614,.612,.287,.32],
    [-.89,   .845,.645,.54,.574,.576,.365,.16],
    [ic.z0,  .752,.54, .559,.505,.52,.567,base],
    [-.59,   .692,.41, .559,.378,0,.567,base],
    [-.41,   .661,.367,.559,.345,0,.567,base],
    [0,      .651,.352,.559,.334,0,.567,base],
    [.23,    .661,.438,.559,.421,0,.567,base],
    [.41,    .69, .555,.559,.542,0,.567,base],
    [g1,     .727,.596,.559,b,b+.012,.567,base],
    [.68,    .776,.622,.50,.592,.601,.49,base],
    [.84,    .851,.661,.414,.602,.606,.325,.12],
    [1.00,   .895,.719,.37,.62,.605,.286,.18],
    [ax,     .905,.737,.36,.596,.604,.273,.18],
    [1.28,   .89, .723,.38,.569,.571,.307,.16],
    [1.38,   .858,.675,.384,.517,.512,.35,.12],
    [1.46,   .805,.591,.39,.422,.41,.4,.106],
    [1.49,   .751,.532,.39,.376,.36,.41,.11],
    [zf,     .71, .5,.39,.351,.339,.41,.126]
  ];
  const slope = (i,j) => (stations[i+1][j]-stations[i][j])/(stations[i+1][0]-stations[i][0]);
  function row(i,u) {
    const a=stations[i], e=stations[i+1], h=e[0]-a[0];
    const tangent = (i,j) => {
      if (!i || i===stations.length-1) return 0;
      const p=slope(i-1,j), q=slope(i,j);
      return p*q<=0 ? 0 : 2*p*q/(p+q);
    };
    return a.map((v,j) => !j ? mix(v,e[j],u) : mix(v,e[j],sm(u)) +
      h*u*(1-u)*((1-u)*tangent(i,j)-u*tangent(i+1,j)));
  }
  const rows = stations.slice(0,-1).flatMap((e,i) => {
    const n = max(3,Math.ceil((stations[i+1][0]-e[0])/.04));
    return seq(n,u=>row(i,u)).slice(0,-1);
  }).concat([stations.at(-1)]);

  // Küvet ağzı önde ve arkada genişleyerek tekerlerin üzerine döner.
  const shell=[], lower=[], well=[], lining=[], carpet=[], ends=[];
  function cap(target, pts, dir) {
    const shape = pts.map(([x,y])=>new T.Vector2(x,y));
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(shape,[]))
      tri(target,pts[a],pts[b],pts[c],dir<0);
  }
  function section(s,[z,a,h,u,v,c,l,f]) {
    const point = (x,y) => [s*x,y,z];
    const arch = sm((abs(z)-.69)/.23);
    const lip = 1-.32*arch;
    const rear = sm((zr+.14-z)/.14);
    const deck = seq(12,q => point(q*u,mix(c,v,q*q)+.012*sm((z-g1)/.22)*(1-sm((q-.79)/.21))));
    const wing = seq(8,q => point(mix(u,a-.046,q),mix(v,h,sm(q))+.009*sin(q*PI)));
    wing.push(point(a-.024,h-.004),point(a-.008,h-.016),point(a,h-.037*lip),
      point(a-.002,h-.061*lip),point(a-.012,h-.071*lip),point(a-.029,h-.072*lip));
    const under = [wing.at(-1),...seq(8,q => {
      const x=mix(a-.038,l,q);
      const y=mix(h-.058*lip,v-.049*lip,sm(q))-.076*rear*sm(q*3);
      const inset=.012*sm((z+1.22)/.22)*sm((-.77-z)/.21)*sm((.675-x)/.12)*sm(q*2);
      return point(x,y-inset);
    })];
    const wall = [under.at(-1),point(l-.004,v-.078-.06*rear),
      point(l-.032,min(v-.09-.06*rear,f+.052)),
      point(l-.052,f+.018),point(l-.09,f),point(0,f)];
    const inside = [wing[0],point(.541,v-.009),point(.535,v-.031),
      point(.495,ic.fl+.018),point(.47,ic.fl),point(0,ic.fl)];
    return {deck,wing,under,wall,inside};
  }
  for (const s of S) {
    const strips=rows.map(r=>section(s,r));
    for (let i=1;i<rows.length;i++) {
      const a=strips[i-1], e=strips[i], z=(rows[i-1][0]+rows[i][0])/2;
      const join=(A,p,q,lo=0,hi=p.length-1,flip=s>0) => {
        for (let j=lo;j<hi;j++) quad(A,p[j],p[j+1],q[j+1],q[j],flip);
      };
      join(shell,a.wing,e.wing);
      join(z<zr+.07 ? shell : well,a.under,e.under);
      join(lower,a.wall,e.wall);
      if (z>ic.z0 && z<ic.z1) {
        join(shell,a.inside,e.inside,0,2,s<0);
        join(lining,a.inside,e.inside,2,4,s<0);
        join(carpet,a.inside,e.inside,4,5,s<0);
      } else join(shell,a.deck,e.deck);
    }
    for (const dir of S) {
      const end=dir>0 ? strips.at(-1) : strips[0];
      // İçbükey uçları alt ve üst kenarları karşılıklı germeden kapat.
      cap(ends,[...end.deck,...end.wing.slice(1),...end.under.slice(1),...end.wall.slice(1)],dir);
      const j=rows.findIndex(r=>r[0]===(dir>0?ic.z1:ic.z0));
      const {inside,deck}=strips[j];
      cap(lining,[...deck,...inside.slice(1)],-dir);
    }
  }
  raw(shell,M.body,.65);
  raw(ends,M.body);
  raw(lower,M.inner);
  raw(well,M.inner);
  raw(lining,M.trim);
  raw(carpet,M.carpet);

  // Tente kenarı ve devrilme kemeri
  for (const s of S) {
    const edge = [[g0+.015,b],[g0+.181,b],[t0+.196,t-.18],[t0+.236,t-.123],
      [t0+.274,t-.094],
      [t0+.334,t-.078],[t0+.404,t-.075],[t1-.004,t-.068],[t1-.012,t],[t0,t]];
    const shape = new T.Shape(edge.map(p=>new T.Vector2(...p)));
    const sail = new T.ExtrudeGeometry(shape,{depth:.019,bevelSize:.006,bevelThickness:.005,bevelSegments:3});
    k.add(sail.rotateY(-PI/2).translate(s*(w-.011)+.0095,0,0),M.white);
  }
  const bow = seq(14,q=>[.408+.106*cos(q*PI/2),t-.16+.106*sin(q*PI/2),-.71]);
  tube([[-.514,.41,-.71],[-.514,t-.19,-.71],...bow.map(([x,y,z])=>[-x,y,z]),
    [-.37,t-.054,-.71],[.37,t-.054,-.71],...bow.reverse(),
    [.514,t-.19,-.71],[.514,.41,-.71]],.025,M.chrome,14);

  // Ön rafın açık uçları ve koltuk arkasındaki döşeme
  for(const s of S) {
    rbox(M.dash,.067,.124,.279,s*.559,b-.044,g1-.164,.028);
    rbox(M.dash,.062,.064,.213,s*.572,b-.005,g1-.184,.019);
    const back = rows.filter(([z])=>z>=-.94 && z<=ic.z0);
    grid(12,back.length-1,(q,r)=>{
      const [x,y,z]=section(s,back[Math.round(r*(back.length-1))]).deck[Math.round(q*12)];
      return [x*.91,y+.004,z];
    },M.carpet,s>0);
    // Alt yan panel ve eşik kıvrımı
    const strip=rows.filter(([z])=>z>=-.59 && z<=.41);
    const profile=[[.079,-.012],[.085,.005],[.094,.011],[.105,.012],
      [.121,.009],[.143,.008],[.156,.009],[.17,.004],[.176,-.009]];
    grid(strip.length-1,profile.length-1,(u,q)=>{
      const [z,,,,v,,l,f]=strip[Math.round((strip.length-1)*u)];
      const [y,off]=profile[Math.round(q*(profile.length-1))];
      const x=l-.032+.028*(y-f-.052)/(v-.078-f-.052);
      return [s*(x+off-.019*(2*u-1)**16),y,z];
    },M.dash,s>0);
  }

  // Krom tas, reflektör, dilimli cam ve kısa mafsallı ayak
  function lathe(x,y,z,profile,m,dir=1,n=32) {
    grid(n,profile.length-1,(u,v)=>{
      const [r,h]=profile[Math.round(v*(profile.length-1))], a=2*PI*u;
      return [x+r*cos(a),y+r*sin(a),z+dir*h];
    },m,dir>0,.56);
  }
  for (const s of S) {
    const x=s*.549, y=.755, z=1.446;
    const dish=(m,p)=>lathe(x,y,z,p,m);
    dish(M.chrome,[[.095,0],[.099,-.022],[.099,-.05],[.094,-.08],[.08,-.111],
      [.062,-.13],[.034,-.145],[0,-.15]]);
    dish(M.chrome,[[0,-.034],[.04,-.03],[.064,-.019],[.083,-.006],
      [.088,.003],[.096,.003],[.1,-.006],[.098,-.019]]);
    ring(M.dark,.084,.0026,x,y,z+.001,32);
    dish(M.lamp,[[0,-.005],[.023,-.009],[.034,-.023]]);
    dish(M.lens,[[0,.022],[.039,.019],[.063,.013],[.083,.003]]);
    for(let i=-6;i<=6;i++) {
      const dx=i*.012, h=sqrt(.079**2-dx**2);
      grid(1,6,(u,v)=>{
        const a=dx+.0015*(u-.5), q=h*(2*v-1);
        return [x+a,y+q,z+.02-2.6*(a*a+q*q)];
      },M.white);
    }
    const foot = [[.017,.678],[.019,.628],[.023,.611],[.03,.593],[.033,.582],[.034,.56]];
    grid(24,foot.length-1,(u,v)=>{
      const [r,h]=foot[Math.round(v*(foot.length-1))], a=u*PI*2;
      const dx=r*cos(a), dz=r*sin(a);
      return [x+dx,h+sm(v*1.45)*(.51*dx-.81*dz),1.382+dz];
    },M.chrome);
    cyl(M.metal,.024,.029,x,.638,1.382,'y');
    // Sinyalin arka bileziği çamurluğun öne ve yana eğimini izler.
    const baseZ = zf+.011, sx = .537, sy = .47;
    const bezel = [[.028,.003],[.034,.002],[.036,-.004],[.033,-.04]];
    grid(24,3,(u,v)=>{
      const [r,h]=bezel[Math.round(3*v)], dx=r*cos(2*PI*u), dy=r*sin(2*PI*u);
      const recess=min(-.008,h+.86*(.77*dx-dy));
      return [s*(sx+dx),sy+dy,baseZ+(v===1 ? recess : h)];
    },M.chrome,s>0);
    lathe(s*sx,sy,baseZ,[[0,.021],[.019,.018],[.026,.012],[.029,.001]],M.amber,1,24);

    // Stop gövdesi ve kubbeli lens
    const tail=(m,p)=>lathe(s*.523,.493,zr,p,m,-1,24);
    tail(M.inner,[[0,.015],[.072,.014],[.078,.003],[.076,-.035]]);
    tail(M.chrome,[[.055,.023],[.069,.026],[.073,.021],[.074,.01]]);
    tail(M.red,[[0,.053],[.028,.052],[.05,.044],[.059,.034],[.063,.018]]);
    ring(M.red,.044,.002,s*.523,.493,zr-.047);

    // Dikiz aynası
    pipe([[s*.592,.686,.498],[s*.678,.712,.489],[s*.728,.786,.46]],.009,M.chrome,.032);
    lathe(s*.748,.795,.459,[[0,.025],[.035,.021],[.056,.01],[.061,-.004],[.06,-.016],[0,-.016]],M.chrome);
    ring(M.dark,.055,.003,s*.748,.795,.442);
  }
  // Ön camın düz çerçevesi, contalar ve silecekler
  for (const [map,inset] of [[C.fm,.055],[C.rm,.09]]) {
    const a=w-.024-inset, h=t-b-.06;
    const edge = [];
    for(let j=0;j<4;j++) {
      const corner=[(j===0 || j===3 ? 1 : -1)*a,j<2?h:.05];
      const delta=(k,q)=>.05*((1-q)**2*cos(k*PI/2)+q*q*cos((k+1)*PI/2));
      edge.push(...seq(6,q=>[corner[0]-delta(j,1-q),corner[1]-delta(j-1,1-q)]));
    }
    const n=edge.length;
    grid(n,1,(u,v)=>{
      const i=Math.round(n*u)%n, p=edge[i], l=edge[(i+n-1)%n], r=edge[(i+1)%n];
      const dx=r[0]-l[0], dy=r[1]-l[1], f=mix(-.013,.017,v)/Math.hypot(dx,dy);
      return map(p[0]-f*dy,p[1]+f*dx,-.017);
    },M.dark,map===C.fm);
  }
  for(const s of S) {
    tube([C.fm(s*.566,.004,.002),C.fm(s*.566,t-b-.015,.002)],.008,M.chrome);
    const x=s*.259-.136;
    const pivot=C.fm(x,.024,.017);
    tube([C.fm(x,.024,0),pivot],.011,M.chrome);
    tube([pivot,C.fm(x+.13,.09,.017)],.005,M.metal);
    tube([C.fm(x-.053,.075,.008),C.fm(x+.315,.099,.008)],.006,M.dark);
    // Katlanmış tente kenarı ve çıtçıtlar
    tube(bend([[s*(w+.005),b+.044,g0+.17],[s*(w+.005),t-.082,t0+.241],
      [s*(w+.005),t-.06,t0+.39],[s*(w+.005),t-.055,t1-.032]],.115),.0055,M.two,6);
    for(let j=0;j<3;j++)
      cyl(M.chrome,.009,.01,s*(w+.005),b+.055,g0+.054+.055*j,'x',.009,10);
  }
  // Kaputun iki yanındaki kalıp ayrımı kesitleri izler.
  for(const s of S) {
    const nose=rows.filter(r=>r[0]>=g1);
    tube(nose.map(r=>{
      const [x,y,z]=section(s,r).deck.at(-1);
      return [x,y+.001,z];
    }),.0024,M.dark,5);
  }
  cyl(M.dark,.055,.012,0,.617,1.012,'y',.055,32);
  cyl(M.chrome,.051,.018,0,.628,1.012,'y',.045,32);
  rbox(M.chrome,.072,.013,.021,0,.639,1.012,.005);

  // Hava soğutmalı yatay motor, fan muhafazası ve kayış
  const ez = zr+.139;
  rbox(M.metal,.252,.269,.332,0,.181,ez+.017,.057);
  rbox(M.dark,.524,.178,.147,0,.314,ez+.016,.065);
  cyl(M.dark,.093,.089,0,.167,zr+.019);
  cyl(M.metal,.065,.175,0,.325,zr+.048);
  for (const [y,r] of [[.16,.081],[.325,.047]]) {
    const z=zr-.045;
    cyl(M.inner,r,.026,0,y,z);
    ring(M.metal,r-.004,.005,0,y,z-.014);
    cyl(M.metal,r*.61,.013,0,y,z-.016);
    cyl(M.dark,r*.44,.014,0,y,z-.018);
    cyl(M.chrome,.014,.021,0,y,z-.021,'z',.014,6);
  }
  for(const s of S) {
    const x=a=>s*a;
    tube([[x(.079),.176,zr-.046],[x(.046),.334,zr-.046]],.008,M.inner);
    // Silindirler, soğutma kanatları ve supap kapakları
    rbox(M.inner,.228,.135,.22,x(.218),.204,ez,.021);
    for(let i=0;i<8;i++)
      rbox(M.metal,.007,.146,.233,x(.135+i*.019),.206,ez,0);
    rbox(M.metal,.076,.13,.249,x(.313),.204,ez,.024);
    rbox(M.dark,.047,.101,.213,x(.346),.204,ez,.019);
    pipe([[x(.331),.257,ez],[x(.374),.244,ez],[x(.374),.161,ez],[x(.327),.149,ez]],.005,M.chrome,.02);
    pipe([[x(.138),.35,ez],[x(.239),.356,ez],[x(.295),.254,ez]],.023,M.metal,.048);
    cyl(M.inner,.059,.052,x(.175),.383,ez,'y');
    cyl(M.chrome,.063,.011,x(.175),.411,ez,'y');
    // Buji kabloları ve egzoz toplayıcısı
    for (let j=0;j<2;j++) {
      const a=.186+j*.051;
      tube([[x(.073),.35,ez-.042],[x(.146),.362,ez-.098],
        [x(a),.324,ez-.116],[x(a),.265,ez-.10]],.005,M.rust);
      cyl(M.dark,.013,.033,x(a),.285,ez-.1,'y');
    }
    for(const j of S) {
      const a=.255+.038*j;
      pipe([[x(a),.159,ez+.069*j],[x(a),.098,ez+.069*j],
        [x(a),.077,zr+.014*j],[x(.36),.119,zr-.028]],.018,M.rust,.056);
    }
    pipe([[x(.349),.118,zr-.026],[x(.443),.139,zr-.045],
      [x(.472),.252,zr-.041],[x(.472),.31,zr-.115]],.032,M.chrome,.067);
    // Eğik, içi boş krom egzoz ağzı
    const end = (a,r,h) => [x(.472)+r*cos(a),.31+r*sin(a)*.81+h*.586,zr-.115+r*sin(a)*.586-h*.81];
    const mouth = (m,prof) => grid(20,prof.length-1,(u,v)=>
      end(2*PI*u,...prof[Math.round(v*(prof.length-1))]),m,true);
    k.kap('uc'); mouth(M.chrome,[[.032,-.032],[.041,-.013],[.042,.039],[.039,.045],[.033,.045]]);
    mouth(M.inner,[[.033,.045],[.032,.004],[0,.004]]); k.kap();
    (k.group.userData.exh ||= []).push([x(.472),.336,zr-.151,0,.586,-.81]);
  }
  // Plakalıklar ve ince boru tamponlar
  rbox(M.dark,.347,.122,.019,0,.48,zr-.009,.009);
  rbox(M.white,.326,.103,.006,0,.48,zr-.021,.002);
  rbox(M.chrome,.139,.023,.04,0,.547,zr-.013,.009);
  rbox(M.dark,.392,.125,.018,0,.219,zf+.009,.008);
  rbox(M.white,.368,.102,.008,0,.219,zf+.019,.003);
  for(const s of S) {
    cyl(M.metal,.006,.01,s*.159,.237,zf+.022);
    cyl(M.metal,.006,.008,s*.141,.499,zr-.024);
  }
  for (const dir of S) {
    k.kap(dir>0 ? 'on' : 'arka', true);
    const z=dir>0 ? zf : zr, y=dir>0 ? .10 : .022;
    for (const s of S) {
      rbox(M.dark,.082,.063,.097,s*.373,.049,z-dir*.147,.009);
      cyl(M.metal,.011,.008,s*.416,.05,z-dir*.141,'x',.011,6);
    }
    pipe([[-.362,.055,z-dir*.17],[-.459,y+.014,z+dir*.04],[-.386,y,z+dir*.11],
      [.386,y,z+dir*.11],[.459,y+.014,z+dir*.04],[.362,.055,z-dir*.17]],.019);
    k.kap();
  }
};
