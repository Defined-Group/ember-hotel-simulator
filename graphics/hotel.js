/* Original scenery for The Ember Hotel. Dimensions are in model units.
   The illustration has no clock. The host supplies every moving part. */
(() => {
  'use strict';
  const tau = Math.PI*2;
  const gold=0xcb8941, brass=0xa26b38, gilt=0xffdc89, iron=0x222338, sandstone=0xd29a6c;
  const floor=[198,282], high=458;
  const towers=['A','B','C'].map((id,i)=>({id,x:275+i*209,y:202+i*23}));
  const halls=[{id:'library-1',x:140},{id:'library-2',x:443}];
  const unit=v=>Math.min(1,Math.max(0,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const bayName=(id,i)=>id+(i?'-upper':'-lower');
  function random(seed) {
    return () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  }

  const decks=[20,151];
  function locateTower(g,id) {
    if(g.cutaway) g.place((id.charCodeAt(0)-65)*26-155,-71,0);
  }
  function locateRooms(g) {
    if(g.cutaway) g.place(372,-820,-95,true);
  }
  function locateArcade(g) {
    if(g.cutaway) g.place(131,-731,0,true,.722,1.44);
  }
  function sky(ctx,w,h,cutaway) {
    if(cutaway) {
      const night=ctx.createRadialGradient(w*.53,h*.43,h*.01,w*.55,h*.47,h*.83);
      night.addColorStop(0,'#494362');night.addColorStop(.52,'#25263e');night.addColorStop(1,'#080e1b');
      ctx.fillStyle=night;ctx.fillRect(0,0,w,h);
      return;
    }
    const rand=random(3187);
    const gradient=ctx.createLinearGradient(0,0,0,h);
    for(const [stop,value] of [[0,'#090e25'],[.21,'#242c58'],[.42,'#68507b'],[.55,'#ca7975'],[.67,'#4d385a'],[1,'#080e1c']])
      gradient.addColorStop(stop,value);
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
    const s=Math.min(w/1200,h/900);
    ctx.translate(w/2,h/2);ctx.scale(s,s);
    const half=w/s/2, vertical=h/s/2;
    function disc(x,y,r,colour) {
      ctx.fillStyle=colour;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
    }
    for(let i=0;i<420;i++) disc((rand()-.5)*half*2,-rand()*vertical,rand()**3*1.25+.18,
      'rgba(246,241,228,'+(.12+rand()*.67)+')');
    const glow=ctx.createRadialGradient(-420,-274,20,-420,-274,164);
    glow.addColorStop(0,'#ffe4ad77');glow.addColorStop(.4,'#ffbba426');glow.addColorStop(1,'#ff918100');
    disc(-420,-274,164,glow);disc(-420,-274,43,'#ffedc7');
    for(let i=0;i<71;i++) {
      const a=rand()*tau, r=rand()*35;
      disc(-420+r*Math.cos(a),-274+r*Math.sin(a),rand()*7,'#d19b7915');
    }
    for(let i=0;i<46;i++) {
      const x=rand()*half*2-half, y=rand()*315-294;
      const haze=ctx.createRadialGradient(0,0,.1,0,0,1);
      haze.addColorStop(0,i%2?'#e4a9ac19':'#10173846');haze.addColorStop(1,'#64498700');
      ctx.save();ctx.translate(x,y);ctx.scale(68+rand()*180,3+rand()*21);disc(0,0,1,haze);ctx.restore();
    }
    for(let layer=0;layer<4;layer++) {
      const colour=['#735172','#453559','#242442','#141931'][layer];
      for(let x=-half;x<half;) {
        const width=7+rand()*30, y=44+layer*51+Math.sin(x*.01+layer*1.4)*35-rand()**3*85;
        ctx.fillStyle=colour;ctx.fillRect(x,y,width,vertical-y+2);
        if(rand()>.68) {
          ctx.fillRect(x+width*.2,y-6,width*.6,6);
          ctx.fillRect(x+width*.48,y-19,1,17);
        }
        for(let j=0;j<11;j++) if(rand()>.45) ctx.fillRect(x+4,y+j*6+6,width*.56,.8);
        for(let j=3;j<width-3;j+=4) for(let k=5;k<75;k+=6) if(rand()>.71) {
          ctx.fillStyle=rand()>.8?'#faaf7666':'#fbcc863d';ctx.fillRect(x+j,y+k,2,2);
        }
        x+=width-.5;
      }
    }
    const fade=ctx.createLinearGradient(0,109,0,vertical);
    fade.addColorStop(0,'#10112600');fade.addColorStop(.55,'#0b1224ec');fade.addColorStop(1,'#060b17');
    ctx.fillStyle=fade;ctx.fillRect(-half,100,half*2,vertical);
    for(let i=0;i<9;i++) {
      const x=345+rand()*180,y=-237+rand()*65;
      ctx.beginPath();ctx.moveTo(x-6,y-2);ctx.quadraticCurveTo(x-3,y-3,x,y+1);
      ctx.quadraticCurveTo(x+2,y-4,x+7,y-4);ctx.strokeStyle='#17152f';ctx.lineWidth=1.35;ctx.stroke();
    }
  }

  function structure(g) {
    const {box,face,rod,orb,lamp,zone,lettering,cutaway,place}=g;
    zone('outside');
    const rand=random(1282);
    const pick=items=>items[Math.floor(rand()*items.length)];
    const warm=0xff8331, ivory=0xf8d59e, plum=0x341e2a, cool=0x5249e1;

    function rail(x,y,z,length,h=16,metal=0x54567c,rim=0xa4accf,spacing=13) {
      const count=Math.ceil(length/spacing);
      for(let i=0;i<=count;i++) {
        const p=x+i*length/count;
        box(p-.8,y,z,1.6,1.8,h,metal);
        if(!(i%3)) box(p-1.5,y-.5,z,3,3,h*.32,metal);
      }
      box(x-1,y,z+4,length+2,1.6,1.6,metal);box(x-1,y-.35,z+h,length+2,2.4,1.9,rim);
    }
    function plaque(x,y,z,w,h,title,metal=gold) {
      box(x-w/2,y,z,w,2,h,metal);box(x-w/2+1,y-.6,z+1,w-2,1,h-2,0x211a29);
      lettering(x-w/2+3,y-1,z+1.6,w-6,h-3.2,title,0xffe1ab,'Arial');
    }
    // A segmental arch with an actual opening, reveal and stone voussoirs.
    function arch(x,y,z,r,band,depth,colour,rise=r) {
      const point=(i,delta,d)=>[x+(r+delta)*Math.cos(i*Math.PI/16),y+d,z+(rise+delta)*Math.sin(i*Math.PI/16)];
      for(let i=0;i<16;i++) {
        face([point(i,0,0),point(i+1,0,0),point(i+1,band,0),point(i,band,0)],colour,i%2?.98:1.03);
        face([point(i,0,0),point(i+1,0,0),point(i+1,0,depth),point(i,0,depth)],colour,.54);
        face([point(i,band,0),point(i+1,band,0),point(i+1,band,depth),point(i,band,depth)],colour,1.13);
      }
      box(x-3,y-1,z+rise-2,6,depth+1,band+3,colour);
    }
    function post(x,y,z,h,size,c) {
      box(x-size/2,y,z,size,size,h,c);
      for(const [v,w,d] of [[0,1.45,4],[5,1.2,2],[h-6,1.22,2],[h-3,1.48,4]])
        box(x-size*w/2,y-size*(w-1)/2,z+v,size*w,size*w,d,c);
    }
    function lantern(x,y,z,r,c=warm) {
      box(x-2.3,y-2,z-4,4.6,4,8,0xffdb81);
      box(x-3.3,y-3,z+4,6.6,6,2,brass);box(x-3.2,y-3,z-6,6.4,6,2,brass);
      lamp(x,y-3,z,r,c,.58,.38);
    }
    function steps(x,y,z,width,depth,rise,n) {
      for(let i=0;i<n;i++) {
        const d=y+i*depth/n, top=z+(i+1)*rise/n;
        box(x,d,top-rise/n-5,width,depth/n+.1,rise/n+5,0x343357);
        box(x-1,d-.7,top-1.4,width+2,depth/n+1,1.4,0x8385af);
        box(x+3,d-1,top-2,width-6,1,.9,0x89ccff);
      }
      for(const u of [x+1,x+width-1]) {
        for(let i=0;i<=n;i+=2) {
          const v=y+i*depth/n, b=z+i*rise/n;
          box(u-1,v,b,2,2,20,0x8184a6);
        }
        for(const j of [-1,11,20]) rod([u,y,z+j],[u,y+depth,z+rise+j],j===-1?3:1.3,j===-1?0x343950:0xbccaff);
        for(let i=1;i<=3;i++) lamp(u,y+depth*i/4,z+rise*i/4+4,30,cool,.67,.12);
      }
    }
    function palm(x,y,z,h) {
      const bend=(rand()-.55)*h*.15;
      for(let j=0;j<12;j++) {
        const trunk=t=>[x+bend*t*t,y-6*t,z+t*h];
        rod(trunk(j/12),trunk((j+1)/12),h*(.038-j*.0008),j%2?0x5e3b35:0x764637,h*.03);
      }
      for(let j=0;j<18;j++) {
        const a=j*2.4,r=h*(.3+rand()*.25),rise=(.06+rand()*.19)*h,fall=(rand()*.31+.11)*h;
        const point=(t,f)=>[x+bend+Math.cos(a)*t*r-Math.sin(a)*f,y-6+Math.sin(a)*t*r+Math.cos(a)*f,
          z+h+rise*Math.sin(t*2.8)-fall*t*t-Math.abs(f)*.67];
        const c=pick([0x17443f,0x276155,0x206259,0x1d514f,0x416b52]);
        for(let k=0;k<11;k++) {
          const t=k/11, s=(k+1)/11, wide=(Math.sin(t*3.1)*.095+.01)*h;
          for(const sign of [-1,1]) face([point(t,0),point(s,0),point(s+.08,wide*.72*sign),point(t+.07,wide*sign)],
            c,(sign<0?1.06:.75)*(1.1-t*.38));
        }
      }
    }

    function windowBay(x,y,z,w,h,lit) {
      const r=w*.5;
      box(x-r-2,y-2,z-2,w+4,2,h+5,0x9f624c);
      box(x-r,y-3,z,w,2,h,0x282233);
      box(x-r+2,y-4,z+3,w-4,1,h-6,lit?0xf2a34d:0x4c4151);
      box(x-.8,y-5,z,1.6,1,h,0x674044);box(x-r,y-5,z+h*.64,w,1,2,0x674044);
      box(x-r-3,y-6,z-3,w+6,7,3,0xf3bc85);
      box(x-r-2,y-5,z+h,w+4,6,2,0xf3bc85);
      if(lit) lamp(x,y-6,z+h*.65,24,warm,.3,.35);
    }
    function weather(x,y,z,w,h) {
      for(let i=0;i<Math.floor(w*.33);i++) {
        const l=rand()**3*h*.45;
        const a=x+rand()*w;
        face([[a,y-.25,z+h],[a+rand()*3,y-.25,z+h],[a+1,y-.25,z+h-l]],pick([0xbd7a56,0xba7657,0xeaaf78]));
      }
      for(let j=0;j<w*h/155;j++) {
        const u=x+rand()*(w-1),v=z+rand()*h;
        box(u,y-.5,v,rand()*1.6,.25,rand()*2.4,pick([0xb97b5f,0xf3bc83,0x986058]));
      }
    }
    function cornice(x,y,z,w,d) {
      for(const [offset,over,h,c] of [[-10,2,3,0x87473a],[-7,4,5,0xedb97b],[-2,6,3,0x774039],[1,3,3,sandstone]])
        box(x-over,y-over,z+offset,w+over*2,d+over*2,h,c);
      for(let i=4;i<w;i+=9) box(x+i,y-3,z-14,3.5,4,6,0xd89c6a);
    }
    function roof(x,y,z,w,d,h) {
      const r=Math.min(w,d)*.44;
      const tier=t=>[[x+r*t,y+r*t,z+t*h],[x+w-r*t,y+r*t,z+t*h],
        [x+w-r*t,y+d-r*t,z+t*h],[x+r*t,y+d-r*t,z+t*h]];
      for(let i=0;i<9;i++) {
        const a=tier(i/9), b=tier((i+1)/9);
        for(let j=0;j<4;j++) {
          const k=(j+1)%4;
          face([a[j],a[k],b[k],b[j]],i%2?0xa53d2c:0xc45837,j===3?.57:1);
        }
      }
      face(tier(1),0xb24430);
      for(let i=0;i<4;i++) rod(tier(0)[i],tier(1)[i],2.2,0xe98248);
      for(let j=2;j<w;j+=5) rod([x+j,y,z+.2],[x+r+j/w*(w-2*r),y+r,z+h],.7,0xe77946);
    }
    function wing(x,y,z,w,d,h,rows,cols) {
      box(x,y,z,w,d,h,sandstone);weather(x,y,z,w,h);cornice(x,y,z+h,w,d);
      for(let row=0;row<rows;row++) {
        const base=z+20+(h-26)*row/rows;
        for(let col=0;col<cols;col++) windowBay(x+(col+.5)*w/cols,y,base,19,30,rand()>.5);
        for(let col=16;col<d-9;col+=32) {
          box(x-3,y+col,base,3,17,30,0x693d3b);
          box(x-4,y+col+2,base+2,2,13,26,rand()>.74?0xffb05c:0x29243f);
          box(x-5,y+col+8,base,1,1.7,30,0x452b31);
          box(x-6,y+col-2,base-2,6,21,3,sandstone);
        }
        if(row%2===1) {
          box(x-4,y-13,base-6,w+8,14,5,0xf4bc85);
          rail(x,y-12,base,w,12,0x523b40,0x533842,6);
        }
      }
      for(const u of [x,x+w-8]) box(u,y-3,z,8,5,h-10,0xe0a673);
      for(let j=0;j<cols;j++) lamp(x+(j+.5)*w/cols,y-11,z+10,68,0xfc822a,.44,.14);
    }
    function finial(x,y,z,h) {
      rod([x,y,z],[x,y,z+h],3.4,0xa46c47,.65);
      orb(x,y,z+h*.32,4.4,5.2,gold);orb(x,y,z+h,1.7,2,0xffdb88);
    }
    function lanternTower(x,y,z,w,h) {
      box(x,y,z,w,w,h,sandstone);cornice(x,y,z+h,w,w);
      for(let i=0;i<3;i++) windowBay(x+(i+.5)*w/3,y,z+10,12,h-27,i!==1);
      for(const dx of [0,w-10]) for(const dy of [0,w-10]) post(x+dx+5,y+dy,z+h,35,8,ivory);
      arch(x+w/2,y+1,z+h+24,w/2-10,6,9,sandstone,14);
      orb(x+w*.5,y+w*.5,z+h+19,8,12,0xffcc57);
      lamp(x+w*.5,y+10,z+h+20,49,warm,.7,.36);
      cornice(x,y,z+h+45,w,w);roof(x-5,y-5,z+h+47,w+10,w+10,25);
      finial(x+w/2,y+w/2,z+h+71,29);
    }

    if(!cutaway) {
      // Garden, foundation and the west hotel wing.
      box(-24,-12,-29,961,450,21,0x282138);
      box(-25,-13,-13,963,452,3,0xb16d40);
      box(-21,-9,-9,955,444,9,0x695463);
      for(let x=-10;x<934;x+=29) box(x,-10,-25,2,2,14,0x50384a);
      wing(5,242,0,167,144,445,7,4);
      wing(46,263,445,121,110,73,1,3);
      roof(39,256,522,136,124,30);lanternTower(72,279,518,71,64);
      wing(29,158,0,143,83,363,6,4);
      roof(22,152,365,156,95,34);
      wing(32,82,0,103,75,217,3,3);
      roof(26,78,221,116,87,28);
      for(const x of [9,169]) finial(x,244,448,36);

    }
    function crown() {
      wing(172,322,431,600,66,92,1,16);
      wing(289,290,504,339,90,64,1,9);
      box(350,285,564,216,89,24,sandstone);cornice(350,285,589,216,89);
      for(const u of [350,405,512,561]) finial(u,286,594,34);
      for(let j=0;j<5;j++) box(404+j*8,294,580+j*7,108-j*16,66,12,0xe9ae70);
      finial(458,327,621,39);
      for(const u of [182,704]) {
        const y=u===182?233:278;
        box(u,y,503,86,64,36,sandstone);cornice(u,y,539,86,64);
        roof(u-3,y-3,542,92,70,25);
        for(const x of [u+13,u+43,u+73]) windowBay(x,y,507,13,20,x===u+43);
      }
      // A freestanding brass neon marquee, supported on a steel lattice.
      const y=213;
      for(let j=0;j<10;j++) {
        const x=350+j*26;
        box(x,y,512,3,4,71,iron);
        rod([x,y,513],[x+26,y,580],1.1,0x53313d);
        rod([x,y,580],[x+26,y,513],1.1,0x53313d);
      }
      for(const z of [518,542,577]) box(342,y-3,z,281,4,3,0x482738);
      box(348,y-4,524,269,2,55,0x582838);
      for(const z of [525,577]) box(345,y-6,z,275,2,1.6,gilt);
      lettering(359,y-7,540,247,42,'E M B E R',0xffe7a1,'Georgia');
      lettering(409,y-7,524,148,18,'H O T E L',0xffdb75,'Arial');
      for(let i=0;i<5;i++) lamp(387+i*47,y-12,560,39,0xff4811,.39,.4);
      for(const x of [349,611]) finial(x,y,579,26);
      for(const x of [365,550]) box(x,y-8,532,48,1,1.6,0xffca76);
    }

    function openShaft({id,x,y}) {
      zone(id);
      // The missing ceiling exposes the full travel space, flywheels and
      // counterweight guides. Black coping marks each cut through the shell.
      const top=342, depth=151, back=y+depth;
      box(x-103,back-10,0,209,18,top,0x161a2d);
      box(x-90,back-14,9,180,6,top-14,0x0b0d19);
      box(x-104,back-14,top,213,24,6,0x393349);
      box(x-104,back-14,top+5,213,2,1,0x906650);
      for(const dir of [-1,1]) {
        const u=x+dir*95;
        box(u-10,y,0,20,depth,top,0x27273a);
        box(u-10,y-1,top,20,depth+10,6,0x453842);
        box(u-11,y-1,top+5,2,depth+10,2,0x805846);
        box(u-8,y-4,0,16,8,top+2,0x433849);
        for(const a of [-1,1]) box(u+a*6,y-6,0,2,3,top+4,0xa96c46);
        for(let z=33;z<top;z+=56) {
          box(u-9,y-7,z,20,10,5,brass);
          box(u-6,y-8,z+1,12,2,2,0xe7ae5e);
        }
        for(const offset of [47,68]) {
          box(x+dir*offset-4,y+63,17,8,11,top-21,0x373953);
          box(x+dir*offset-1,y+60,17,2.3,5,top-21,0x8e8dae);
        }
        for(const offset of [14,20,27]) box(x+dir*offset,y+96,17,1.9,2,top-26,0x51506a);
        for(let z=25;z<top-24;z+=52) {
          box(x-84,back-20,z,168,9,4,0x282b43);
          rod([x,back-23,z],[x+dir*73,back-23,z+51],2,0x37364b);
          box(x+dir*63-9,y+57,z+7,18,20,4,0x514d67);
        }
        for(let z=228;z<top;z+=33) {
          box(x+dir*79-3,y+17,z,6,7,4,0x9cceff);
          lamp(x+dir*79,y+13,z,36,0x4036cd,.52,.37);
        }
        const wheel=x+dir*23;
        rod([wheel,y+52,318],[wheel,y+63,318],18,0x955636,18,14);
        rod([wheel,y+50,318],[wheel,y+52,318],14,0x28213a,14,12);
        for(let j=0;j<4;j++) {
          const a=j*Math.PI/4;
          rod([wheel-13*Math.cos(a),y+49,318-13*Math.sin(a)],[wheel+13*Math.cos(a),y+49,318+13*Math.sin(a)],1.3,gold);
        }
        rod([wheel,y+46,318],[wheel,y+50,318],4.3,gold);
        lantern(u,y-10,253,36);
      }
      // A narrow steel header, open well and a service ladder behind it.
      box(x-84,y+68,308,168,9,7,0x46394a);
      for(let j=0;j<13;j++) box(x-80,back-30,214+j*10,19,4,2,0x7f6c5b);
      for(const a of [-81,-62]) box(x+a,back-30,206,2,4,127,0x96805d);
      box(x-85,y+3,225,170,12,5,0x332a3c);
      plaque(x,y-7,219,49,20,'LIFT  '+id);
      lamp(x,y+38,309,93,0x6848e4,.25,.12);
      for(const i of [0,1]) {
        const z=decks[i], front=i?124:87;
        landing(x,y,z,bayName(id,i),i);
        // Brass standing marks, barriers and an inset waiting pen.
        for(let row=0;row<3;row++) for(let col=0;col<4;col++) {
          const a=x-34+col*19,b=y-32-row*14;
          box(a,b,z+1,12,9,.62,0xb98240);
          box(a+1,b+1,z+1.62,10,7,.24,0x71553f);
          box(a+3,b+3,z+1.91,6,2,.13,0xeab15a);
        }
        for(const u of [x-49,x+49]) {
          const n=y-front-51;
          for(let j=0;j<=n;j+=10) box(u,front+21+j,z,1.75,2,16,0x64617b);
          box(u-1,front+21,z+15,3,n+3,2,0xd6ae72);
        }
        if(id!=='C') {
          box(x+104,front,z-9,28,y-front+11,9,0x424067);
          rail(x+104,front+1,z,28,14);
          lamp(x+116,front+15,z+7,52,0x373cbe,.68,.28);
        }
      }
    }

    function courtyard() {
      zone('outside');
      // Raised stone terraces follow the two wings, leaving the loading hall
      // and both pre-show rooms completely open to the camera.
      for(const [x,y,w,d] of [[-76,-123,905,495],[102,-721,504,600]]) {
        box(x,y,-27,w,d,24,0x362a3a);
        box(x-2,y-2,-18,w+4,d+4,3,0xa6754d);
        box(x-3,y-3,-6,w+6,d+6,6,0x786066);
      }
      for(let i=0;i<3;i++) {
        const x=120+235*i,y=230+23*i;
        box(x-154,y+3,0,48,110,288,0x3e3041);
        box(x-155,y+3,285,49,110,6,0x8c5941);
      }
      // The west return of the old hotel survives the cut through the roof.
      wing(-66,162,0,80,173,227,4,2);
      box(-68,161,226,80,175,5,0x443245);
      wing(-56,222,227,64,96,54,1,2);
      plaque(-26,154,170,74,27,'EMBER');
      for(const u of [-58,4]) lantern(u,153,175,38);
      for(const x of [-50,781]) for(const y of [x<0?-108:-76,125]) {
        box(x-14,y-22,0,41,42,12,0x89624d);
        for(let j=0;j<17;j++) orb(x+rand()*36-16,y+rand()*30-12,14+rand()*7,8,11,
          pick([0x16443d,0x335f4d,0x205044]),5);
        palm(x,y,15,y>0?135:99);
        lamp(x,y-17,24,45,0xe8893d,.56,.29);
      }

      zone('stairs');
      box(-10,-65,10,791,86,10,0x3a3955);
      box(16,15,11,697,11,9,0x4a476f);
      for(let i=0;i<46;i++) box(-8+i*17,-63,20,.85,78,.45,0x605774);
      for(const [u,w] of [[-9,179],[234,63],[377,312]]) {
        rail(u,-65,20,w,15,0x615476,0xb0a4cd);
        box(u,-67,13,w,2,2,0x7368fa);
      }
      box(690,129,142,103,113,9,0x3e416b);
      rail(690,130,151,20);rail(770,130,151,23);
      steps(711,-58,20,62,191,131,18);
      steps(171,-100,0,60,105,20,8);
      box(-66,52,142,85,99,9,0x373452);
      steps(-61,-65,20,54,121,131,18);
      box(-65,-86,10,88,35,10,0x3b3a62);
      for(let j=0;j<10;j++) lamp(45+74*j,-39,27,57,j%3===1?0x06698f:0x4037c5,.64,.08);
      for(const x of [57,255,465,668]) {
        box(x,-59,21,13,12,17,0x181b2c);box(x-1,-60,38,15,14,2,brass);
        orb(x+6,-54,42,3,4,0xffaf5c);
        lamp(x+6,-54,44,33,warm,.5,.56);
      }
      for(const x of [297,493]) {
        for(let j=0;j<9;j++) box(x+j*7,-32,21,2,2,17,0x514360);
        box(x,-32,37,58,3,2,0xb4acbe);
      }
      zone('entrance');
      // The lobby lies between the long queue arcade and the library wall.
      box(268,-699,-4,141,630,4,0xa58975);
      for(let i=0;i<7;i++) for(let j=0;j<31;j++)
        box(268+20*i,-697+j*20,0,19.6,19.6,.35,(i+j)%2?0x70515a:0x886568);
      box(299,-685,.5,65,594,.5,0x752538);
      for(const u of [302,359]) box(u,-685,1,2,594,.3,0xdb994c);
      place(259,-693,0,true);
      for(let j=0;j<8;j++) {
        const u=39+j*78;
        const fullHeight=j===1||j===6;
        const wallHeight=fullHeight?76:15;
        box(u-39,142,0,78,10,wallHeight,0xd4a776);
        box(u-39,139,0,78,4,10,0x7f4e39);
        box(u-39,139,wallHeight,78,12,5,0x493043);
        if(fullHeight) {
          box(u-17,136,0,34,6,49,0x382632);
          post(u-20,132,0,49,5,ivory);post(u+20,132,0,49,5,ivory);
          arch(u,133,50,17,5,6,ivory,15);
          for(let k=-2;k<=2;k++) box(u+k*6-2,137,50,4,2,14-Math.abs(k)*2,0x72524b);
        } else {
          // Keep the sight line through the cut wall to the reading rooms.
          for(let k=-2;k<=2;k++) box(u+14*k-5,137,2,10,2,11,0x703e32);
          post(u-28,135,0,33,6,brass);
        }
        lantern(u-28,132,fullHeight?43:37,46);
        if(j===2||j===5) {
          box(u-31,104,0,64,26,23,0x763721);
          box(u-33,101,23,68,31,4,0xd49158);
          box(u-15,109,27,18,11,2,0xffd897);
          orb(u+19,112,31,4,4,gold);
          lamp(u+15,108,37,54,warm,.42,.26);
        }
      }
      place();
      for(const y of [-701,-123]) for(const x of [114,568]) {
        box(x-7,y-6,1,13,15,17,0x93513a);
        for(let i=0;i<9;i++) orb(x+rand()*14-7,y+rand()*12-6,18+rand()*8,5,10,0x255542,6);
        lantern(x,y-7,33,40);
      }
      for(const y of [-680,-378,-77]) {
        box(412,y,0,144,7,12,0x713d29);box(410,y,12,148,7,3,gold);
      }
    }

    function shaft({x,y,id}) {
      zone('outside');
      const top=514;
      box(x-104,y+88,187,209,58,top-187,0x17172c);
      box(x-83,y+85,200,166,3,top-200,0x0c1021);
      for(let z=208;z<top;z+=46) {
        box(x-83,y+78,z,166,6,6,0x343452);
        for(const a of [-1,1]) {
          rod([x,y+79,z+4],[x+74*a,y+78,z+46],2.6,0x30334d);
          box(x+a*61,y+65,z+5,6,19,5,0x575170);
        }
      }
      for(const a of [-1,1]) {
        const u=x+83*a;
        // Depth of the cut edge stays visible behind the running rails.
        box(u-7,y+2,190,14,120,top-190,0x382f48);
        box(a<0?x-104:x+79,y,193,26,124,top-193,0xb97854);
        box(a<0?x-101:x+92,y-5,198,10,10,top-198,0xe5a271);
        for(let z=212;z<top;z+=45) {
          box(u-6,y-1,z,14,10,4,0x4d3742);
          box(u-10,y+3,z+2,20,20,3,0x773d39);
          for(let i=0;i<6;i++) {
            const w=rand()*7;
            box(u-3+a*w,y-rand()*1.5,z+rand()*31,w+2,3,rand()*12,pick([0x61404a,0x955143,0x392c3d]));
          }
        }
        for(const inset of [55,65]) {
          box(x+a*inset-3,y+44,190,6,6,top-190,0x494761);
          box(x+a*inset-1,y+43,190,2,2,top-190,0x9397b6);
        }
        for(let z=359;z<501;z+=32) {
          box(x+a*68-5,y+13,z,10,6,4,0x5566ac);
          box(x+a*68-3,y+12,z,6,3,3,0x95c9ff);
          lamp(x+a*68,y+10,z,28,0x4546ea,.75,.22);
        }
        for(let i=0;i<3;i++) box(x+a*(10+6*i),y+67,204,1.6,2,300,0x51435b);
        rod([x+a*21,y+59,487],[x+a*21,y+70,487],16,0x4c4162);
        rod([x+a*21,y+56,487],[x+a*21,y+59,487],9,0x201b35);
        box(x+a*21-3,y+52,484,6,6,6,gold);
      }
      box(x-104,y-1,507,209,141,12,0xcd8963);
      cornice(x-104,y,521,209,126);
      box(x-80,y+4,498,160,6,8,0x392738);
      box(x-78,y+8,495,156,1,2,0x9967fd);
      for(let j=-1;j<=1;j++) lamp(x+54*j,y+40,491,57,0x4b32db,.49,.36);
      for(const a of [-1,1]) {
        box(x+a*94-3,y-4,372,6,2,17,0x472844);
        lantern(x+a*94,y-9,381,36);
      }
      plaque(x,y-7,497,32,23,id);
      for(const i of [0,1]) landing(x,y,floor[i],bayName(id,i),i);
    }

    function landing(x,y,z,id,level) {
      const front=level?124:87;
      zone(id);
      // Recessed portal. Car and moving leaves sit in front of the well.
      for(const side of [-1,1]) {
        const u=x+side*60;
        box(u-20,y-3,z,40,14,69,0x28233b);
        box(u-17,y-5,z+8,34,4,50,0x393654);
        for(let j=0;j<5;j++) box(u-14+j*6.5,y-6,z+9,1.5,3,48,0x59526e);
        for(const v of [9,31,55]) box(u-17,y-8,z+v,34,3,2.2,0x837899);
        box(x+side*38-3,y-12,z,6,18,61,brass);
        box(x+side*38-1,y-13,z,2,4,61,gilt);
        lantern(x+side*47,y-15,z+40,34);
        for(const j of [0,1]) {
          const p=x+side*(65+j*8);
          box(p-2,y-12,z,4,6,64,0x76608a);
          for(let v=5;v<63;v+=21) box(p-3,y-13,z+v,6,7,2,0xa99aab);
        }
      }
      box(x-44,y-12,z+57,88,12,5,0xb37a44);
      box(x-45,y-13,z+61,90,8,1.5,gilt);
      box(x-35,y-10,z+63,70,6,6,0x422936);
      for(let j=-5;j<=5;j++) box(x+j*5.6-1.6,y-12,z+63,3.2,2,10-Math.abs(j)*1.35,gold);
      box(x-41,y-16,z,82,22,1.4,gilt);
      box(x-104,front,z-9,209,y-front,9,0x363858);
      for(let k=0;k<14;k++) box(x-103+k*14.8,front,z,1,y-front-13,.6,0x696896);
      for(let k=front+4;k<y-15;k+=6) box(x-104,k,z,209,.9,.55,0x484d81);
      for(let j=0;j<3;j++) {
        const u=x+(-1+j)*57;
        lamp(u,front+(y-front)*.45,z+13,65,cool,.54,.04);
        box(u-12,front+9,z+1,24,2,1,0xafa2c2);
      }
      box(x-104,front-2,z-9,209,3,9,0x2d2b50);
      box(x-104,front-3,z-3,209,3,2,0x8399fa);
      for(let j=-1;j<=1;j++) {
        box(x-19+j*67,front-4,z-4,38,1,2.8,0xb3dbff);
        lamp(x+67*j,front-5,z-4,35,0x384dff,.53,.43);
      }
      rail(x-104,front+1,z+1,208,13,0x696589,0xb6ccfb,11);
      plaque(x,front-5,z-9,74,13,id[0]+'   '+(level?'UPPER':'LOWER'),0x9a89b3);
      for(const a of [-1,1]) {
        const u=x+58*a;
        box(u-5,y-32,z,10,10,20,0x272434);
        box(u-6,y-34,z+19,12,13,3,0x756486);
        for(let j=0;j<3;j++) box(u-4+j*3.2,y-32,z+22,2,4,1.4,j===1?0x67f5ec:0xf59661);
      }
    }
    for(const tower of towers) {
      if(cutaway) {
        locateTower(g,tower.id);
        openShaft(tower);
        place();
      } else shaft(tower);
    }
    if(!cutaway) {
      crown();
      zone('stairs');
      box(799,148,273,120,112,9,0x37345f);
      box(799,25,189,120,217,9,0x383659);
      for(const x of [805,913]) for(const y of [37,152,226]) box(x,y,95,6,6,y>140?182:96,0x343550);
      rail(799,147,282,47);rail(799,24,198,120);
      rail(799,84,198,52);rail(909,146,282,11);
      steps(847,36,198,60,113,84,14);
      box(746,24,86,173,206,9,0x353451);
      steps(788,29,95,54,109,103,16);
      for(const z of [95,198,282]) lamp(815,z===282?179:85,z+18,71,cool,.8,.1);
      steps(108,98,198,53,112,84,14);
      box(106,210,273,65,27,9,0x383659);
      box(104,83,189,68,27,9,0x393f61);
      zone('outside');

    }
    function bookcase(x,y,z,w,rows) {
      box(x,y,z,w,10,rows*12+7,0x572d22);
      const bindings=[0x9c2e2d,0x28575b,0xca7f3b,0xa35334,0x672432,0x705168,0xe1af65,0x2d394d];
      for(let j=0;j<rows;j++) {
        let k=x+3;
        while(k<x+w-5) {
          const width=1.4+rand()*3,h=6+rand()*4.2;
          box(k,y-2,z+3+j*12,width,4,h,pick(bindings));
          if(rand()>.52) box(k,y-2.4,z+3+j*12+h*.7,width,.5,.55,gilt);
          k+=width+.5;
        }
        box(x,y-4,z+1+j*12,w,6,2,0x8a4826);
      }
      for(const a of [x,x+w-3]) box(a,y-4,z,3,9,rows*12+6,brass);
      box(x-1,y-5,z+rows*12+3,w+2,14,4,0x9b572c);
    }
    function carpet(x,y,z,w,d,c,c2) {
      for(const [edge,col] of [[0,c],[2,0xde9e58],[3,c2],[7,0xeaba6b],[8,c]])
        box(x+edge,y+edge,z+edge*.06,w-edge*2,d-edge*2,.2,col);
      for(let i=0;i<12;i++) {
        const a=i*tau/12, b=a+.25, u=x+w*.5, v=y+d*.5;
        face([[u,v,z+.8],[u+w*.22*Math.cos(a),v+d*.32*Math.sin(a),z+.8],
          [u+w*.12*Math.cos(b),v+d*.18*Math.sin(b),z+.8]],c2);
      }
    }
    function chandelier(x,y,z) {
      rod([x,y,z+4],[x,y,z+40],1,brass);
      for(let j=0;j<7;j++) {
        const u=x+Math.cos(j*tau/7)*16,v=y+Math.sin(j*tau/7)*16;
        rod([x,y,z],[u,v,z+5],1.1,gold);rod([u,v,z+5],[u,v,z+12],1.7,0xffca6d);
        orb(u,v,z+13,1.6,2.8,0xfff6c8,5);
      }
      orb(x,y,z,3.7,5.4,gilt);lamp(x,y,z+7,57,warm,.67,.34);
    }
    function library({id,x},i) {
      zone(id);
      const z=95, y=162, w=300, fabric=i?0x216359:0x962837;
      box(x,38,z-8,w,158,8,0x83462b);
      box(x,38,z-7,w,4,6,0x3c2329);
      box(x,37,z-2,w,3,2,brass);
      for(let k=0;k<20;k++) box(x+k*15,39,z,1.1,122,.3,0x4a2826);
      box(x,y,z,w,15,103,0x5c2d25);box(x,y-4,z,w,6,31,0x462128);
      box(x,y-5,z+30,w,5,2,0x9a5733);
      for(let k=0;k<24;k++) box(x+k*12.5,y-1,z+30,1.8,1,66,0x753722);
      box(x,y-15,z+80,w,16,7,0x82452b);
      for(let j=0;j<3;j++) {
        const a=x+8+j*53;
        bookcase(a,y-12,z,51,6);
      }
      // Stained-glass transom, a wood door and two cutaway return walls.
      const door=x+260;
      box(door-23,y-5,z,46,7,57,0x171629);
      for(const u of [door-24,door+21]) post(u,y-12,z,55,5,brass);
      arch(door,y-10,z+55,21,4,8,gold,12);
      for(let j=-2;j<=2;j++) box(door+j*6-2,y-8,z+55,4,2,11-Math.abs(j)*2,i?0x4c8e88:0x973e48);
      for(const u of [x+2,x+w-5]) {
        box(u,42,z,6,117,7,0x77372a);post(u+2,108,z,95,8,brass);
      }
      carpet(x+33,53,z+.5,180,77,fabric,i?0x73a28a:0xd67641);
      // Fireplace and framed landscape.
      box(x+171,134,z,58,25,35,0xaa7251);
      box(x+180,132,z,40,3,27,0x2a1921);
      for(let j=0;j<11;j++) rod([x+185+j*2.9,130,z+3],[x+186+j*2.9,130,z+7+rand()*11],2.4,
        j%2?0xffba37:0xf85011,0);
      box(x+167,128,z+32,66,30,4,0xe6a35e);
      box(x+179,154,z+39,41,8,34,brass);box(x+182,153,z+42,35,2,28,i?0x335568:0x923f42);
      orb(x+200,152,z+57,8,10,0xe2a459);
      lamp(x+199,125,z+12,49,0xff6020,.89,.3);
      for(const u of [x+28,x+141,x+230,x+287]) lantern(u,138,z+55,43);
      // Wingback chairs, a desk, linen-shaded lamp and an open book.
      for(const u of [x+40,x+149]) {
        box(u,106,z,32,28,12,fabric);box(u,125,z+10,32,8,23,fabric);
        box(u+3,105,z+10,26,20,4,i?0x459485:0xc14e3a);
        for(const a of [u,u+27]) box(a,105,z+11,5,24,10,fabric);
      }
      const u=x+92;
      for(const a of [u-7,u+35]) for(const v of [98,117]) box(a,v,z,4,4,16,0x5e3023);
      box(u-11,95,z+16,54,29,4,0x9e5931);
      box(u+12,99,z+20,22,14,1.5,0xffdd9e);box(u+22,99,z+21,1,14,1,0xb07e46);
      rod([u,109,z+20],[u,109,z+34],1.7,brass);
      rod([u,109,z+31],[u,109,z+41],9,i?0xf7bd66:0xffba65,5);
      lamp(u,106,z+33,39,warm,.69,.32);
      chandelier(x+123,92,z+69);
      for(const a of [x+44,x+164,x+260]) lamp(a,79,z+24,83,0xf18a3c,.3,.07);
      rail(x+5,41,z,212,11,0x692f26,gold,9);
      plaque(x+112,36,z-8,108,15,'LIBRARY  '+(i?'II':'I'));
    }
    if(cutaway) courtyard();
    locateRooms(g);
    halls.forEach(library);
    locateArcade(g);

    zone('entrance');
    const pitch=78;
    box(32,0,-3,876,85,3,0xaf8569);
    for(let j=0;j<7;j++) for(let i=0;i<72;i++) {
      box(37+i*12,j*12,0,11.7,11.7,.6,(i+j)%2?0xd1ac81:0x684244);
    }
    box(48,80,0,858,cutaway?9:27,cutaway?7:92,0xac6d47);
    box(36,-1,83,879,cutaway?16:105,7,0xc78d5d);
    box(36,-2,88,879,4,4,ivory);box(36,-1,79,879,4,4,0x904e35);
    for(let i=0;i<=11;i++) {
      const x=48+pitch*i;
      post(x,1,0,48,10,ivory);post(x,73,0,80,9,sandstone);
      if(i===11) break;
      arch(x+39,1,49,34,5,12,ivory,30);
      for(const side of [0,1]) {
        for(let j=0;j<8;j++) {
          const a=j/8*Math.PI*.5, dx=39-34*Math.cos(a);
          const u=side?x+pitch-dx:x;
          box(u,4,50+29*Math.sin(a),dx,8,30-29*Math.sin(a),0xe6b47c);
        }
      }
      const v=x+39;
      if(cutaway) {
        // A second set of open arches lets the lobby show through.
        arch(v,73,46,34,5,8,0xe6b47c,27);
        box(x,75,77,pitch,9,4,0x5c3536);
      } else {
        box(v-22,76,0,44,4,54,0x47232c);
        for(let j=-1;j<=1;j++) {
          box(v+j*13-5,75,14,10,2,34,0x542937);
          box(v+j*13-4,74,16,8,2,31,0xb4613a);
        }
        arch(v,72,50,21,3,5,0xd5965d,12);
      }
      for(const u of [x+10,x+67]) lantern(u,65,42,45);
      lantern(v,32,59,47);
      rod([v,32,64],[v,32,82],1,brass);
      if(i>0) lamp(v,32,12,48,0xf49645,.33,.06);
    }
    for(const y of [25,48]) {
      for(let j=0;j<=19;j++) {
        const x=214+j*33;
        rod([x,y,1],[x,y,14],1.3,gold);orb(x,y,15,1.9,1.9,gilt,5);
        if(j) {
          rod([x-33,y,13],[x-16,y,9],1.25,0x992035);
          rod([x-16,y,9],[x,y,13],1.25,0x992035);
        }
      }
    }
    // Porte-cochère and the entrance gates.
    for(let i=0;i<6;i++) box(59+i*2,-36+i*6,-11+i*2,135-i*4,6.3,2,0xd19a72);
    for(const x of [66,185]) {
      post(x,-26,0,50,9,sandstone);
      lantern(x,-31,31,36);finial(x,-22,56,17);
    }
    for(let j=0;j<18;j++) {
      const u=54+j*8;
      face([[u,-31,53],[u+8,-31,53],[u+8,1,72],[u,1,72]],j%2?0x892136:0xb23837);
      box(u,-32,48,8,2,6,j%2?0x771633:0xa63630);
      box(u+2,-33,47,3,2,2,0xffdc88);
    }
    plaque(126,-34,50,107,18,'ENTRANCE');
    carpet(89,-22,1,74,83,0x942b39,0xa97343);
    for(const x of [67,181]) lamp(x,-21,46,42,0xff8c38,.65,.38);

    zone('outside');
    place();
    if(cutaway) return;
    for(const [x,y,r] of [[-6,380,124],[-5,296,170],[-6,176,209],[12,58,118],[920,53,179],[918,255,125]]) {
      box(x-12,y-12,0,25,28,15,0x9d694c);
      for(let j=0;j<14;j++) orb(x+rand()*29-14,y+rand()*29-14,14+rand()*10,7+rand()*5,9,
        pick([0x254b49,0x2b5443,0x385b3f]),6);
      palm(x,y,16,r);
      lamp(x,y-18,21,58,0xeb8328,.5,.29);
    }
    for(const x of [2,921]) for(let y=80;y<430;y+=29) {
      orb(x+rand()*11,y,9,17+rand()*7,17+rand()*12,pick([0x103a39,0x275742,0x133741]),7);
    }
  }

  // Routes are named in the same way as the simulator's stations.
  function pointOnRoute(id, t=0, slot) {
    t=unit(t);
    if(id==='queue') {
      const stops=[[110,-27,2],[110,13,2],[868,13,2],[868,37,2],[181,37,2],[181,61,2],[866,61,2]];
      let travel=t*2218;
      for(let i=1;i<stops.length;i++) {
        const a=stops[i-1], b=stops[i], len=Math.hypot(b[0]-a[0],b[1]-a[1]);
        if(travel<=len || i===stops.length-1)
          return [mix(a[0],b[0],unit(travel/len)),mix(a[1],b[1],unit(travel/len)),2,Math.atan2(b[1]-a[1],b[0]-a[0])];
        travel-=len;
      }
    }
    if(id==='stairs') return [875,36+113*t,200+84*t,Math.PI/2];
    if(id==='lower-stairs') return [813,29+109*t,97+103*t,Math.PI/2];
    const hall=halls.find(h=>h.id===id);
    if(hall && slot!==undefined) {
      const row=Math.floor(slot/16);
      return [hall.x+19+slot%16*15,49+row*13+23*t,97,Math.PI/2];
    }
    if(hall) return [hall.x+24+t*237,68+78*Math.max(0,(t-.88)/.12),97,t>.88?Math.PI/2:0];
    for(const tower of towers) for(const level of [0,1]) if(id===bayName(tower.id,level)) {
      if(slot!==undefined) {
        const x=tower.x-28+(slot%4)*19, y=tower.y-28-Math.floor(slot/4)*14;
        return [x,mix(y,tower.y+15,t),floor[level]+2,Math.PI/2];
      }
      const start=level?145:109;
      return [tower.x-76+76*Math.min(1,t*1.5),mix(start,tower.y+8,Math.max(0,(t-.6667)*3)),floor[level]+2,t>.67?Math.PI/2:0];
    }
    throw RangeError('Unknown guest route: '+id);
  }

  const coats=[0xdc5239,0x26bcae,0xf3b03f,0x6882e2,0xe47992,0xe0d0a9,0x8275bc,0x9dad4c,0x296694];
  const skins=[0xd28c5c,0xffbf83,0x915637,0xf4b784,0x8e5033,0xe9a074];
  const hair=[0x382233,0x793d22,0x271c26,0xc87734,0x4b2c24,0xd9a44d];

  function person(g,x,y,z,angle,stride,index,colour,seated=false) {
    const {rod,orb,box}=g;
    const c=colour??coats[index%coats.length], skin=skins[index%skins.length];
    const dx=Math.cos(angle),dy=Math.sin(angle), bob=seated?0:Math.abs(stride)*1.1;
    const hip=seated?5:10.5+bob, shoulders=hip+8.8;
    const point=(side,forward,height)=>[x+dx*forward-dy*side,y+dy*forward+dx*side,z+height];
    if(!seated) box(x-4,y-2,z-.6,8,5,.4,0x312337);
    for(const side of [-1,1]) {
      const step=stride*side;
      const knee=point(2*side,seated?5:step*2.1+1,seated?6:5.8+Math.max(0,step));
      const ankle=point(2*side,seated?5:step*4.4,1.5+Math.max(0,step));
      rod(point(side*1.9,0,hip),knee,1.8,0x28253b,1.5,4);
      rod(knee,ankle,1.5,0x353047,1.3,4);
      rod(ankle,point(side*2,(seated?5:step*4.4)+2.1,1),1.45,0x1a1723,1.3,4);
      const elbow=point(side*4.5,seated?2:-step*2,shoulders-4.4);
      rod(point(side*3.5,0,shoulders),elbow,1.85,c,1.42,5);
      rod(elbow,point(side*4.3,seated?4:1-step*3,hip+1.7),1.35,skin,1.05,4);
    }
    rod(point(0,0,hip-1),point(0,0,shoulders),3.6,c,4.6,7);
    orb(x,y,z+shoulders+4.1,3.85,4.45,skin,7);
    orb(x-dx*.85,y-dy*.85,z+shoulders+6.2,4.1,2.93,hair[index%hair.length],7);
    if(index%5===1) orb(x-dx*3.4,y-dy*3.4,z+shoulders+4,2.2,2.8,hair[index%hair.length],5);
    if(index%7===0) rod(point(0,.7,shoulders+6),point(0,.7,shoulders+7),5,0xffd17b,4.8,7);
  }

  function doors(g,x,y,z,w,h,fraction,light,wood=false) {
    const {box,face}=g;
    const width=w*(1-unit(fraction))*.5;
    if(width<.15) return;
    const palette=light>.42?(wood?[0x8d4228,0x44232a,0xce843e]:[0xe4a439,0x8c4b24,0xffdf87]):
      [0x765030,0x422b2c,0xb07e53];
    const [outer,inner,trim]=palette;
    for(const dir of [-1,1]) {
      const a=x+(dir<0?-w/2:w/2-width);
      box(a,y,z,width,3,h,outer);
      box(a+width*.08,y-.55,z+3,width*.84,1,h-6,inner);
      box(a+width*.12,y-1,z+4,width*.76,.6,h-8,outer);
      for(let i=1;i<7;i++) box(a+width*i/7,y-1.4,z+4,width*.025,.5,h-8,i%3?inner:trim);
      const u=a+width*.5,v=z+h*.55;
      for(const [factor,c] of [[1,inner],[.74,trim],[.4,inner]]) {
        const r=factor*width*.32,d=y-1.9+factor*.36;
        face([[u-r,d,v],[u,d,v+factor*13],[u+r,d,v],[u,d,v-factor*13]],c);
      }
      box(a+(dir<0?width*.93:0),y-2,z,width*.065,3,h,trim);
      box(a+width*.05,y-2,z+3,width*.9,1,1.5,trim);
      box(a+width*.05,y-2,z+h-4,width*.9,1,1.5,trim);
    }
  }

  function actors(g,state) {
    const {box,rod,lamp,orb}=g;
    const light=id=>unit(state.lights?.[id]??1);
    const opening=id=>unit(state.doors?.[id]??0);
    for(const {x,y,id} of towers) {
      const car=state.cars?.[id]??{};
      locateTower(g,id);
      const stops=g.cutaway?decks:floor;
      const origin=mix(stops[0],stops[1],unit(car.position??0));
      const z=mix(origin,g.cutaway?282:high,unit(car.rise??0));
      const glow=light(id), trim=car.fault?0xff5748:glow>.35?0xffc365:0x8c6448;
      const d=y+8;
      box(x-36,d,z,72,47,5,iron);
      box(x-34,d+39,z+4,68,4,41,glow>.3?0x923738:0x411928);
      for(const a of [-1,1]) {
        box(x+34*a-2,d,z+3,4,45,42,brass);
        box(x+34*a-1,d-1,z+3,2,2,42,trim);
        rod([x+28*a,y+23,z+48],[x+20*a,y+55,g.cutaway?319:487],1.35,0x817289);
      }
      box(x-37,d-1,z+43,74,47,4,iron);
      box(x-33,d+2,z+47,66,40,1.7,0x813c38);
      box(x-37,d-2,z+42,74,3,3,trim);
      box(x-37,d-2,z+2,74,3,3,trim);
      for(let j=0;j<4;j++) {
        const u=x-25.5+j*17;
        box(u-7.5,d+25,z+6,15,8,20,0x651632);
        box(u-7.5,d+12,z+7,15,17,5,0xb43e39);
        if(j<(car.riders??0)) person(g,u,d+16,z+8,-Math.PI/2,0,j+3,undefined,true);
      }
      box(x-33,d+2,z+12,66,2,2,trim);
      box(x-30,d-3,z+38,60,4,2,glow>.3?0xffe7a1:0x625045);
      lamp(x,d,z+31,49,car.fault?0xff1312:0xff8632,.5*glow,.25);
      for(const level of [0,1]) {
        const bay=bayName(id,level), power=light(bay), f=opening(bay), h=stops[level];
        doors(g,x,y-7,h+1,72,55,f,power);
        const signal=car.fault?0xff3421:power<.25?0x644043:f>.05?0x60fadc:0xffab38;
        orb(x,y-14,h+67,3.7,3.5,signal,7);
        lamp(x,y-17,h+67,18,signal,.42*power,.4);
        if(f<.95) lamp(x,y-19,h+31,44,0xff932c,.24*power,.12);
      }
    }
    locateRooms(g);
    for(const {id,x} of halls) doors(g,x+260,149,96,41,53,opening(id),light(id),true);
    locateArcade(g);
    for(const dir of [-1,1]) {
      const w=33*(1-opening('entrance'));
      if(w<.2) continue;
      const x=126+(dir<0?-33:33-w);
      for(let j=0;j<7;j++) box(x+w*j/7,-14,2,Math.min(w/7,2.6),2,27,brass);
      box(x,-14,25,w,2,3,gilt);box(x,-14,6,w,2,3,gold);
    }
    for(const [i,guest] of (state.guests??[]).entries()) {
      let [x,y,z,angle]=guest.route?pointOnRoute(guest.route,guest.progress,guest.slot):[guest.x,guest.y,guest.z,0];
      if(g.cutaway) {
        const id=guest.route||guest.space||'world';
        if(id==='queue') locateArcade(g);
        else if(id.startsWith('library-')) locateRooms(g);
        else if(/^[ABC]-(upper|lower)$/.test(id)) {
          locateTower(g,id);
          const level=Number(id.endsWith('upper'));
          z+=decks[level]-floor[level];
        } else {
          g.place();
          if(id==='stairs') [x,y,z]=[742,-58+191*unit(guest.progress??0),22+131*unit(guest.progress??0)];
          if(id==='lower-stairs') [x,y,z]=[201,-100+105*unit(guest.progress??0),2+20*unit(guest.progress??0)];
        }
      }
      person(g,x,y,z,guest.angle??angle,Math.sin((guest.step??0)*tau),guest.variant??i,guest.colour);
    }
  }

  // Pure translation of the operator's published state. The game owns the
  // clock, interlocks, counters and transfers, including paused jobs.
  function fromSimulation(state,timing,{reducedMotion=false}={}) {
    const on=state.powered && !state.stopped;
    const lights={outside:on?1:.65, stairs:on?1:.35, entrance:on?1:.4};
    const doors={entrance:state.entrance.enabled?1:0};
    const guests=[], cars={};
    const jobProgress=(station,duration)=>unit(1-(station.job?.remaining??duration)/duration);
    const entranceStep=reducedMotion?0:unit(state.entrance.arrivalTime/timing.arrival);
    for(let i=0;i<Math.min(32,state.entrance.guests);i++) {
      guests.push({route:'queue',progress:(i+entranceStep)/32,step:entranceStep*2,variant:i});
    }
    for(const library of state.libraries) {
      const {id,phase}=library;
      const t=jobProgress(library,timing.load);
      const travel=phase==='loading' && !reducedMotion;
      lights[id]=!on ? .29 : phase==='show' ? .08 : library.enabled?1:.55;
      doors[id]=travel?unit(Math.min(t,1-t)*6):Number(phase==='loading');
      const count=Math.min(32,library.waiting+library.guests);
      for(let j=0;j<count;j++) {
        guests.push({route:id,slot:j,progress:travel?t:Number(phase!=='empty'),step:travel?t*2:0,variant:j});
      }
    }
    // Represent each shared queue on the approach to its loading floor.
    for(const [level,count] of state.queues.entries()) {
      for(let j=0;j<Math.min(10,count);j++) {
        guests.push({route:level?'stairs':'lower-stairs',progress:(j+.5)/10,variant:j+level});
      }
    }
    for(const tower of state.towers) {
      const {id,shaft,shaftJob,ride,fault}=tower;
      const active=on&&tower.enabled;
      lights[id]=fault ? .62 : active?1:.26;
      const car={position:shaft,rise:0,riders:0,fault};
      if(shaftJob && !reducedMotion) {
        car.position=mix(shaftJob.from,shaftJob.to,unit(shaftJob.elapsed/timing.shaft));
      }
      if(ride && !reducedMotion) {
        // The same beats as the console's shaft indicator, clipped to the
        // lower landing because the cutaway has no below-ground pit.
        const t=unit(ride.elapsed/timing.ride);
        const beats=[[0,ride.level,0],[.24,1,1],[.39,1,1],[.52,0,0],[.71,1,.38],[.84,.17,0],[1,ride.level,0]];
        for(let k=1;k<beats.length;k++) {
          const [end,to,top]=beats[k];
          if(t>end) continue;
          const [start,from,bottom]=beats[k-1], f=(t-start)/(end-start);
          car.position=mix(from,to,f);car.rise=mix(bottom,top,f);
          break;
        }
      }
      cars[id]=car;
      for(const bay of tower.bays) {
        const {phase,level}=bay;
        const loading=phase==='loading', unloading=phase==='unloading';
        const aligned=!shaftJob && !ride && level===shaft;
        const moving=(loading||unloading)&&!reducedMotion;
        const t=jobProgress(bay,unloading?timing.unload:timing.load);
        const transfer=loading||unloading;
        lights[bay.id]=active&&!fault&&bay.enabled?1:.25;
        doors[bay.id]=transfer?(moving?unit(Math.min(t,1-t)*6):1):0;
        const travel=moving?unit((t-.14)/.72):0;
        const boarded=loading?travel:unloading?1-travel:1;
        const visible=transfer?Math.round(bay.guests*(1-boarded)):0;
        if((ride&&ride.level===level)||aligned) car.riders=Math.min(4,bay.guests-visible);
        for(let j=0;j<Math.min(12,bay.waiting+visible);j++) {
          guests.push({route:bay.id,slot:j,variant:j+level,progress:j<bay.waiting?0:boarded,step:moving?t*2:0});
        }
      }
    }
    return {cars,doors,guests,lights};
  }

  function create(canvas) {
    return EmberProjection.create(canvas,{sky,structure,actors});
  }
  globalThis.EmberGraphics = Object.freeze({create,fromSimulation,pointOnRoute});
})();
