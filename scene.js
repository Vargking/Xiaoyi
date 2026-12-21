/* 星湖：画面只在尺寸或主题改变时重绘。第二张透明画布负责星芒、流星、萤火。 */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('lake'), glowCanvas = $('lights'), home = $('home');
  const ctx = canvas.getContext('2d'), fx = glowCanvas.getContext('2d');
  if (!ctx || !fx) return;
  let w,h,dpr,sky,scale,base,land,yFrog,xFrog,phone,day,seed,moonX,moonY,rMoon;
  let stars = [], bugs = [], glints = [], meteors = [], last = 0, raf = 0, resizeRAF = 0;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pi = Math.PI, tau = pi*2, {sin,cos,pow,abs,min,max,floor,ceil,sqrt} = Math;
  const mix = (a,b,t) => a+(b-a)*t;
  const clamp = (a,lo,hi) => min(hi,max(lo,a));
  function rand(){ return (seed = (Math.imul(1664525,seed)+1013904223)>>>0) / 4294967296; }
  const between = (a,b) => mix(a,b,rand());
  const pick = list => list[floor(rand()*list.length)];
  function palette(g,stops) {
    stops.forEach((v,i)=> Array.isArray(v) ? g.addColorStop(v[0],v[1]) : g.addColorStop(i/(stops.length-1),v));
    return g;
  }
  const vertical = (y1,y2,colors) => palette(ctx.createLinearGradient(0,y1,0,y2),colors);
  function ellipse(c,x,y,rx,ry,color,rotation=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,tau);c.fill();
  }
  function halo(c,x,y,rx,ry,color){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const g = c.createRadialGradient(0,0,0,0,0,1);
    palette(g,Array.isArray(color)?color:[color,color.slice(0,7)+'00']);
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function line(c,x,y,x2,y2,color,size) {
    c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=size;c.stroke();
  }
  function geometry(){
    const area=home.getBoundingClientRect(), ledge=$('shore'),frog=$('frog');
    w=area.width;h=area.height;phone=w<=720;day=document.documentElement.classList.contains('dawn');
    if(!w||!h)return false;
    // 限制画布内存；即使在高 DPR 手机上也只需绘制一次静态远景。
    dpr=min(2.5,devicePixelRatio||1,sqrt(4400000/(w*h)),5700/max(w,h));
    for(const [c,b] of [[ctx,canvas],[fx,glowCanvas]]) {
      b.width=Math.round(w*dpr); b.height=Math.round(h*dpr); c.setTransform(b.width/w,0,0,b.height/h,0,0);
    }
    const shoreRect=ledge.getBoundingClientRect();
    base=shoreRect.top-area.top; land=shoreRect.height;
    xFrog = frog.offsetLeft+frog.offsetWidth*.5;
    yFrog = base+frog.offsetTop+frog.offsetHeight*.963;
    scale=clamp(min(w/960,h/800),.64,1.6);
    sky=base+land*(phone?.506:.47);
    moonX = w*(phone?.803:.76);
    moonY = min(sky*(phone?.308:.327), base*.5);
    rMoon = clamp(min(w*.056,h*.041),16,54);
    return true;
  }
  function firmament(){
    const g = vertical(0,sky,day?['#78a6da',[.44,'#b1d5ec'],[.74,'#ffe8d1'],[.91,'#ffc9ae'],'#fcdec3']:
      ['#080f2c',[.25,'#15245b'],[.5,'#373f86'],[.695,'#6865b2'],[.818,'#a57ac0'],[.905,'#ef9dba'],[.972,'#ffbfac'],'#ffddba']);
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    if(!day){
      halo(ctx,w*.47,sky*.13,w*.61,sky*.93,['#0e1b4d9c','#17266100']);
      halo(ctx,w*.035,sky*.61,w*.44,sky*.69,['#506ed78c','#4854be00']);
      halo(ctx,w*.86,sky*.52,w*.44,sky*.65,['#8256c880','#875ac200']);
      // 银河用松散、透明的星尘团构成。
      for(let i=0;i<90;i++){
        let t=rand(),x=w*(t*.79-.24),y=sky*(.98-t*1.17)+between(-.19,.19)*sky,r=between(.07,.23)*sky;
        halo(ctx,x,y,r*1.3,r,pick(['#8bb8ff0c','#b290ff0d','#8e9dff0c']));
      }
      for(let i=0;i<min(4900,w*2.8);i++){
        const t=rand(),x=w*(t*.79-.24),y=sky*(.98-t*1.17)+sky*(rand()+rand()+rand()-1.5)*.23;
        ellipse(ctx,x,y,between(.15,.7),between(.15,.7),pick(['#fff5e77a','#d9e1ff82','#fffaff61']));
      }
    }
    halo(ctx,w*.44,sky,w*.58,sky*.21,day?'#fffed7b2':'#ffb26788');
    halo(ctx,w*.49,sky*1.02,w*.27,sky*.155,day?'#fffbd7c9':'#ffe1abef');
  }
  function sparkle(c,x,y,r,color){
    c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=color;c.beginPath();
    c.moveTo(0,-1.35);c.bezierCurveTo(.08,-.21,.13,-.1,.9,0);c.bezierCurveTo(.13,.1,.08,.21,0,1.35);
    c.bezierCurveTo(-.08,.21,-.13,.1,-.9,0);c.bezierCurveTo(-.13,-.1,-.08,-.21,0,-1.35);c.fill();c.restore();
  }
  function heavens(){
    seed=54;
    if (!day){
      for(let i=0;i<min(2100,w*sky/476);i++){
        const x=rand()*w,y=pow(rand(),1.11)*sky*.89;
        if((x-moonX)**2+(y-moonY)**2 < rMoon*rMoon*1.3)continue;
        let r=(.19+pow(rand(),5)*1.15)*scale+.09;
        const color=pick(['#fff6cf','#ffffff','#adcafa','#ffd4b3','#fbfaff']);
        ctx.globalAlpha=between(.33,1)*clamp(3-y/sky*3.3,.16,1);
        if(r>1.04*scale)halo(ctx,x,y,r*6,r*6,color+'77');
        ellipse(ctx,x,y,r,r,color);
        if(i%27===0 || r>1.18*scale)stars.push({x,y,speed:between(.63,1.6),p:rand()*tau,r:r*3});
      }
      ctx.globalAlpha=1;
      for(const [ax,ay,r] of [[.076,.42,5],[.204,.27,6],[.354,.116,3.8],[.115,.654,4.7],[.686,.184,4.6],[.889,.53,6.7],[.946,.27,3.4],[.771,.59,3.5],[.297,.55,3.2],[.82,.08,3]]){
        const x=w*ax,y=sky*ay,s=r*scale;
        halo(ctx,x,y,s*3,s*3,'#ffdb9164');sparkle(ctx,x,y,s,'#fff5cf');
        stars.push({x,y,r:s*1.32,speed:1.5,p:rand()*tau});
      }
      // 在页首保留两道很淡的彗尾，其他流星会缓慢划过。
      for(const [ax,ay,dx,dy] of [[.135,.455,.17,-.159],[.853,.163,.116,-.106],[.628,.088,.072,-.063]]){
        trail(ctx,w*ax,sky*ay,w*dx,sky*dy,.7);
      }
    }
    const x=moonX,y=moonY,r=rMoon;
    halo(ctx,x,y,5.6*r,5.6*r,day?['#fffadbd4','#ffe39400']:['#ffdfad66','#f1adbd23','#ffe1a000']);
    halo(ctx,x,y,2.1*r,2.1*r,day?'#fff7c9af':'#ffe4a35c');
    if(day){ellipse(ctx,x,y,r,r,'#ffffe6');return;}
    ctx.save();ctx.shadowColor='#ffe6ab';ctx.shadowBlur=8*dpr;ctx.translate(x,y);ctx.scale(r,r);
    ctx.rotate(-.24);ctx.beginPath();
    ctx.moveTo(.17,-.99);ctx.bezierCurveTo(-.55,-1.06,-1.05,-.49,-1,.12);
    ctx.bezierCurveTo(-.91,1.15,.55,1.41,.97,.18);
    ctx.bezierCurveTo(.18,.56,-.46,-.33,.17,-.99);ctx.fillStyle='#fff0bd';ctx.fill();ctx.restore();
    sparkle(ctx,x+.55*r,y-.52*r,.24*r,'#fff0b4');
    sparkle(ctx,x+1.17*r,y-.86*r,.105*r,'#fffacb');
  }
  function trail(c,x,y,dx,dy,opacity){
    c.save();c.globalAlpha=opacity;
    let g=palette(c.createLinearGradient(x,y,x+dx,y+dy),['#fffdf7','#fffafe45','#a3b6ff00']);
    c.beginPath();c.moveTo(x-1*scale,y);c.lineTo(x+dx,y+dy);c.lineTo(x+scale,y+scale);c.fillStyle=g;c.fill();
    halo(c,x,y,6,6,'#fff9f493');ellipse(c,x,y,1.2*scale,1.2*scale,'#fffbea');c.restore();
  }
  function clouds(){
    seed=492;
    for(const [x0,y0,span,width,level] of [[-.09,.54,.39,.054,0],[1.04,.56,-.38,.067,0],[.1,.63,.24,.011,0],[.96,.675,-.27,.016,0],[1.1,.81,-.46,.064,1],[-.04,.785,.48,.049,1],[.58,.877,.27,.013,2],[.06,.89,.39,.009,2],[.26,.842,.21,.005,2]]){
      const n=120, offset=between(0,30);
      const cloud=day?['#fffaf4','#fff9e9','#ffecdc'][level]:['#8e86db','#db9bcf','#ffd5bf'][level];
      const lining=day?'#ffffff':level?'#ffdfba':'#f2add8';
      for(let i=0;i<n;i++){
        const t=rand(), f=(1-t)*(.76+.24*sin(t*15+offset));
        const y=sky*(y0+t*width*.74-(rand()+rand())*.59*f*width);
        const x=w*(x0+span*t),height=sky*width*(.023+f*rand()*.51);
        const length=max(height*1.48,rand()*w*abs(span)*.157);
        ellipse(ctx,x,y,length,height,cloud+(level?'24':'18'),span*.073);
        if(i%4===0)ellipse(ctx,x+length*.3,y+height,length*1.18,.22+height*.08,lining+'38',span*.07);
      }
    }
  }
  function ridge(points,x){
    const n=points.length-1,i=clamp(floor(x*n),0,n-1),t=x*n-i;
    const a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(n,i+2)];
    return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
  }
  function fractal(x,layer){
    return .22*sin(x*27+layer*3)+.11*sin(x*65+layer*4.8)+.045*sin(x*135+layer)+.032*sin(x*310+layer)+.013*sin(x*810);
  }
  function mountains(){
    seed=2026;
    // 控制点为相对水线的高度；不同长宽比共用同一条山脊。
    const shapes=[
      [14,15,11,14,8,11,7,8,5,4,6,5,8,13,9,17,16,20],
      [8,13,12,9,10,5,3,4,2,3,5,9,7,9,13,12,14],
      [18,15,11,10,6,4,2,1,1,2,3,4,6,11,14],
      [12,7,6,4,2,1.2,.3,.1,.2,.9,3,6,7,11]
    ];
    const colors=day?[
      ['#a899bb','#efb8ad'],['#898bb0','#e6ada5'],['#728bb2','#b899ae'],['#466995','#7688aa']]:[
      ['#79579b','#dd8aa8'],['#574385','#af739e'],['#32316b','#7a548a'],['#21265c','#463b72']];
    const rise=min(10.5,sky*.013,land*.038);
    shapes.forEach((points,i)=>{
      const high=(x)=>sky-max(0,(ridge(points,x)+fractal(x,i)*6+fractal(x*3.8,i+2)*2)*rise);
      const g=vertical(sky-rise*(i<3?16:6),sky,colors[i]);
      ctx.beginPath();ctx.moveTo(-1,sky+1);
      for(let x=0;x<=w+2;x+=1){
        let t=min(1,x/w);
        ctx.lineTo(x,high(t)+between(-.87,.87)*scale-(i===3?abs(.47-t)*rand()*9*scale:0));
      }
      ctx.lineTo(w+2,sky+1);ctx.closePath();ctx.fillStyle=g;ctx.fill();
      if(i===2){
        halo(ctx,w*.44,sky+4,w*.39,rise*12,day?'#ffd7abda':'#ffbcacb0');
      }
    });
    halo(ctx,w*.46,sky+4,w*.17,4.5*rise,day?'#ffffdebb':'#ffb484ad');
    line(ctx,0,sky,w,sky,day?'#fffedd':'#ffe0bc',2.2*scale);
  }
  function lake(){
    seed=748;
    const end=sky+land*.49;
    ctx.fillStyle=vertical(sky,end+land*.83,day?['#a4c6de','#6e9fc0','#486e9a','#33496a','#243a5d']:
      ['#8877c6',[.165,'#514d96'],[.43,'#242e68'],[.77,'#10193f'],'#080f26']);
    ctx.fillRect(0,sky,w,h-sky);
    halo(ctx,w*.45,sky,w*.43,land*.57,day?'#ffe0b5ef':'#ffa4bcde');
    halo(ctx,w*.45,sky,w*.118,land*.4,day?'#ffffdc':'#ffd497');
    for(let i=0;i<w*2.4;i++){
      const t=pow(rand(),1.7),x=rand()*w,y=sky+t*(end-sky)*1.25;
      const len=between(.6,7+t*40)*scale;
      const color=pick(day?['#ffffff62','#6aa0d244','#44579140']:['#1718574a','#aca8ff6e','#ffd1ca4b']);
      ellipse(ctx,x,y,len,.22+rand()*scale*(.4+t*.6),color);
    }
    for(let i=0;i<260;i++){
      const t=rand(),x=w*(.45+(rand()+rand()-1)*(.05+t*.056)),y=sky+t*land*.46;
      const r=between(2,13)*scale*(.56+t);
      ctx.globalAlpha=.9-t*.86;
      ellipse(ctx,x,y,r,.28+rand()*.76*scale,pick(['#ffebbd','#fff1d9','#ffc49c']));
      if(i%13===0) glints.push({x,y,r,p:rand()*tau});
    }
    ctx.globalAlpha=1;
    // 山脚灯影与水纹。
    for(const [center,breadth,count] of [[.07,.18,43],[.249,.137,39],[.37,.061,11],[.61,.075,19],[.79,.22,66],[.927,.13,37]]){
      const amount=count*(phone?.55:1);
      for(let i=0;i<amount;i++){
        const x=w*(center+between(-.5,.5)*breadth),y=sky-1-pow(rand(),2)*min(1,abs(x/w-.46)*5)*scale*9;
        const r=scale*between(.4,1.54);
        if(day){ellipse(ctx,x,y,r*2,r,'#fff7d6c0');continue;}
        halo(ctx,x,y,r*6,r*4,'#ff905abb');ellipse(ctx,x,y,r*1.3,r,'#ffe0a1');
        if(rand()>.51) continue;
        for(let j=0;j<8;j++) ellipse(ctx,x+between(-2,2),sky+rand()*scale*19,between(.4,3.5)*scale,.4,'#ffcc904f');
      }
    }
  }
  function pine(x,y,height,color){
    ctx.fillStyle=color;
    ctx.beginPath();ctx.moveTo(x,y-height);
    for(let side of [-1,1]){
      ctx.moveTo(x,y-height);
      for(let i=1;i<=33;i++){
        const f=i/36;
        const thick=height*(f+.03)*side;
        ctx.lineTo(x+thick*between(.052,.103),y-height*(1-f));
        ctx.lineTo(x+thick*between(.11,.21),y-height*(1-f*.95)+height*.082*f);
        ctx.lineTo(x+thick*between(.07,.14),y-height*(1-f*.98)+height*.09*f);
      }
      ctx.lineTo(x+height*.024*side,y+1);ctx.lineTo(x,y+1);ctx.closePath();
    }
    ctx.fill();
  }
  function ground(x){
    const t=x/w;
    return yFrog+land*(ridge([-.11,-.045,.025,.11,.14,.144,.104,.021,-.01,-.012,-.086],t)+.011+fractal(t,2)*.062);
  }
  function greenery(){
    seed=152;
    const pineColor=day?'#304765':'#101439';
    const border=day?'#3d6186':'#1f2155';
    for(let s=0;s<=1;s++){
      for(let i=0;i<95;i++){
        const r=between(0,s?.274:.185),x=abs(s-r)*w;
        const y=sky+land*(.065+.254*r/(s?.351:.264));
        let height=land*between(.34,.86)*pow(1-r/(s?.28:.2),2.3);
        if(!s)height*=.72;
        pine(x,y,2+height,border);
        ctx.fillStyle=border;ctx.fillRect(x-1.4,y-2,2.8,2+land*.029);
      }
      const start=phone?.025:.014;
      for(let i=0;i<42;i++){
        const r=between(0,s?.24:.205),x=abs(s-r)*w;
        const y=sky+land*(.042+r*.94);
        pine(x,y,4+land*pow(1-r/.25,2)*between(.11,.47),pineColor);
      }
      for(const [rx,rh] of [[.005,.96],[.04,.72],[.023,.61],[.075,.52],[.102,.33],[.118,.236],[.071,.35]]){
        const r=rx*(phone?.73:1)+start*(s?0:1);
        const x=abs(s-r)*w,y=sky+land*(.22+r*.99);
        pine(x,y,land*rh*(s?.91:1.1),pineColor);
      }
    }
    // 两侧向湖心伸出的岸线。
    for(const s of [0,1]){
      const m=s?.351:.264;
      ctx.fillStyle=pineColor;ctx.beginPath();ctx.moveTo(s*w,h);
      for(let i=0;i<=200;i++){
        const t=i/200;
        ctx.lineTo(abs(s-t*m)*w,sky+land*(.032+.254*t+fractal(t,1)*.048));
      }
      ctx.lineTo(s*w,sky+land*.39);ctx.fill();
    }
    const dark = day?'#233858':'#080f26';
    ctx.fillStyle=vertical(yFrog-land*.17,yFrog+land*.5,day?['#477995','#304e74',dark]:['#171944','#0e1230',dark]);
    ctx.beginPath();ctx.moveTo(0,h);
    for(let i=0;i<=ceil(w);i++) ctx.lineTo(i,ground(i)+between(-1,1));
    ctx.lineTo(w,h);ctx.fill();
    const greens=day?['#274967','#315c7b','#426e81','#36657a']:['#0c1132','#181842','#212058','#151b46'];
    const count=min(3100,w*1.9), occupied=$('frog').offsetWidth*.42;
    for(let i=0;i<count;i++){
      const x=rand()*w, edge=abs(x/w-.5)*2;
      const safe=clamp((abs(x-xFrog)-occupied)/(38*scale),.04,1);
      const height=land*(.087+edge**3*.28)*pow(rand(),2)*safe;
      const y=ground(x)+between(0,10)*scale;
      const dx=height*between(-.75,.75),color=pick(greens);
      ctx.beginPath();ctx.fillStyle=color;ctx.moveTo(x-1.6*scale,y);
      ctx.quadraticCurveTo(x+dx*.24,y-height*.66,x+dx,y-height);
      ctx.quadraticCurveTo(x+dx*.36,y-height*.69,x+1.6*scale,y);ctx.fill();
      if(i%4===0 && height>land*.026){
        const col=pick(day?['#fff0ab','#dababa','#cda0bc','#c4bacf']:['#4b4b98','#595cc0','#9087d9','#7165ab','#daa0bc']);
        const size=(.5+rand()*1.75)*scale;
        for(let j=0;j<4;j++) ellipse(ctx,x+dx+cos(j*pi/2)*size,y-height+sin(j*pi/2)*size,size*.82,size,col,j*.8);
        ellipse(ctx,x+dx,y-height,size*.58,size*.52,'#ffde90');
      }
    }
    for(let i=0;i<(phone?22:64);i++){
      const x=w*rand(),y=ground(x)+land*between(-.42,.11);
      if(abs(x-xFrog)<54*scale)continue;
      bugs.push({x,y,p:rand()*tau,r:between(.64,2.22)*scale,v:between(.35,1.06)});
    }
  }
  function animate(time){
    if (document.hidden) return;
    if(!motion.matches)raf=requestAnimationFrame(animate);
    if(time-last < 1000/24 && time!==0 && last!==0)return;
    last=time;
    const t=time*.001;
    fx.clearRect(0,0,w,h);
    for (const s of stars){
      const k=(.5+.5*sin(t*s.speed+s.p));
      if(k<.3)continue;
      fx.globalAlpha=k*k;
      sparkle(fx,s.x,s.y,s.r*(.2+k*.92),'#fff6e3');
    }
    for(const a of glints){
      fx.globalAlpha=.5+.5*sin(t*1.55+a.p);
      ellipse(fx,a.x+sin(t+a.p)*3,a.y,a.r,.65,'#fff3c3');
    }
    for(const b of bugs){
      const x=b.x+cos(t*b.v+b.p)*7,y=b.y+sin(t*b.v+b.p)*5;
      fx.globalAlpha=.54+.46*sin(t*2.3*b.v+b.p);
      halo(fx,x,y,7*b.r,7*b.r,day?'#fff2acaa':'#ffbd458e');ellipse(fx,x,y,b.r,b.r,'#fff2b7');
    }
    fx.globalAlpha=1;
    for(const m of meteors){
      const dt=(t+m.p)%m.interval;
      if(dt>1.65)continue;
      const f=dt/1.65;
      trail(fx,m.x-f*m.dx,m.y+f*m.dy,m.dx*.58,-m.dy*.58,sin(f*pi)*.91);
    }
  }
  function paint(){
    cancelAnimationFrame(raf);last=0;
    if(!geometry()) return;
    stars=[];bugs=[];glints=[];meteors=[];seed=1105;
    if(!day)meteors=[
      {x:w*.47,y:sky*.12,dx:w*.36,dy:sky*.33,p:0,interval:12.8},
      {x:w*.944,y:sky*.31,dx:w*.23,dy:sky*.28,p:8.21,interval:15.6}
    ];
    firmament();heavens();clouds();mountains();lake();greenery();
    animate(0);
  }
  function schedule(){cancelAnimationFrame(resizeRAF);resizeRAF=requestAnimationFrame(paint);}
  paint();
  if('ResizeObserver' in window){
    let first=true;
    const ro=new ResizeObserver(()=>{
      if(first){first=false;return;}
      schedule();
    });
    ro.observe(home);ro.observe($('shore'));ro.observe($('frog'));
  }
  window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('skychange',schedule);
  if(motion.addEventListener)motion.addEventListener('change',schedule);
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(raf);
    if(!document.hidden){last=0;animate(0);}
  });
})();
