'use strict';
/* 月份用 1–12。出生时刻按北京时间零点算，绝不依赖设备时区或本地夏令时。 */
const birthday = Object.freeze({year:2005, month:11, day:5});
const CST = 8 * 3600 * 1000;
const pad = n => String(n).padStart(2,'0');
function duration(seconds){
  return {d:Math.floor(seconds/86400), h:pad(Math.floor(seconds/3600)%24), m:pad(Math.floor(seconds/60)%60), s:pad(seconds%60)};
}
function calendar(timestamp){
  // 把北京时间映射到一条 UTC 日期轴，再只使用 UTC 日历运算，保留闰日。
  const now = new Date(timestamp+CST);
  const y=now.getUTCFullYear(),m=now.getUTCMonth()+1,d=now.getUTCDate();
  const anniversary=year=>Date.UTC(year,birthday.month-1,birthday.day);
  const before=now.getTime()<anniversary(y),last=before?y-1:y;
  const today=m===birthday.month && d===birthday.day;
  const target=anniversary(before?y:y+1);
  const years=Math.max(0,last-birthday.year);
  const age=duration(Math.max(0,Math.floor((now-anniversary(Math.max(last,birthday.year)))/1000)));
  const remaining=duration(today?0:Math.ceil((target-now)/1000));
  const weekday='日一二三四五六'[now.getUTCDay()];
  const clock=[now.getUTCHours(),now.getUTCMinutes(),now.getUTCSeconds()].map(pad).join(':');
  return {y,m,d,weekday,clock,years,age,remaining,today,christmas:m===12&&d>=18&&d<=25};
}

(() => {
  const $=id=>document.getElementById(id);
  const put=(id,value)=>{const el=$(id); if(el.textContent!==String(value))el.textContent=value;};
  const detail=t=>`${t.h} 时 ${t.m} 分 ${t.s} 秒`;
  let timer;
  function update(){
    clearTimeout(timer);
    const data=calendar(Date.now());
    const {y,m,d,weekday,clock,years,age,remaining,today,christmas}=data;
    put('year',y);put('clockValue',clock);
    $('clockValue').dateTime=`${y}-${pad(m)}-${pad(d)}T${clock}+08:00`;
    put('dateValue',`${y}.${pad(m)}.${pad(d)}　星期${weekday}`);
    put('years',years);put('ageDays',age.d);put('ageClock',detail(age));
    put('birthdayLabel',today?'生日快乐':'生日倒计时');
    put('days',today?years:remaining.d);put('dayUnit',today?'岁啦': '天');
    put('leftClock',today?'今天，一起许个愿吧！':detail(remaining));
    $('hat').toggleAttribute('hidden',!christmas);
    timer=setTimeout(update,1008-Date.now()%1000);
  }
  window.addEventListener('pageshow',update);
  document.addEventListener('visibilitychange',update);
  update();

  // 不自动播放音乐。主题偏好仅在本机保存，文件预览禁用存储也能正常工作。
  const root=document.documentElement;
  const theme=$('theme'),music=$('music'),frog=$('frog'),bubble=$('bubble');
  function label(el,msg){el.title=msg;el.setAttribute('aria-label',msg);}
  function setTheme(dawn){
    root.classList.toggle('dawn',dawn);
    document.querySelector('meta[name="theme-color"]').content=dawn?'#78a6da':'#080f2c';
    label(theme,dawn?'切换到星夜':'切换到晨曦');
    window.dispatchEvent(new Event('skychange'));
  }
  try{if(localStorage.getItem('xiaoyi-dawn')==='true')setTheme(true);}catch(e){}
  theme.addEventListener('click',()=>{
    const dawn=!root.classList.contains('dawn');setTheme(dawn);
    try{localStorage.setItem('xiaoyi-dawn',String(dawn));}catch(e){}
  });
  let bubbleTimer,jumpTimer,n=0;
  function say(msg){
    clearTimeout(bubbleTimer);clearTimeout(jumpTimer);
    bubble.textContent=msg;bubble.classList.add('show');
    frog.classList.remove('jump');void frog.offsetWidth;frog.classList.add('jump');
    jumpTimer=setTimeout(()=>frog.classList.remove('jump'),650);
    bubbleTimer=setTimeout(()=>bubble.classList.remove('show'),3100);
  }
  frog.addEventListener('click',()=>{
    say(calendar(Date.now()).christmas?'小意大王圣诞快乐':'啊哈哈哈哈哈哈哈');
  });
  const zoom=$('zoom');
  $('portrait').addEventListener('click',()=>{
    if(!zoom.querySelector('img'))zoom.appendChild(document.querySelector('.portrait img').cloneNode());
    if(zoom.showModal)zoom.showModal();else zoom.setAttribute('open','');
  });
  zoom.addEventListener('click',()=>{if(zoom.close)zoom.close();else zoom.removeAttribute('open');});

  // 原创小曲：慢速分解和弦 + 钟琴旋律。一次性离线合成循环，后台不运行排音定时器。
  let sound,source,master,wanted=false,rendered,request=0;
  async function compose(sampleRate){
    const beat=.76,length=32*beat;
    const Offline = window.OfflineAudioContext||window.webkitOfflineAudioContext;
    const off=new Offline(2,Math.ceil((length+5)*sampleRate),sampleRate);
    function bell(note,when,vol,decay,side){
      const pan=off.createStereoPanner?.();
      if(pan){pan.pan.value=side;pan.connect(off.destination);}
      for (const [partial,gain,rate] of [[1,1,1],[2,.24,.55],[3.002,.088,.32],[5.005,.04,.21]]){
        const o=off.createOscillator(),g=off.createGain();
        o.frequency.value=440*Math.pow(2,(note-69)/12)*partial;
        const t=when*beat,end=t+rate*decay;
        g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*gain,t+.022);
        g.gain.exponentialRampToValueAtTime(.00001,end);o.connect(g);g.connect(pan||off.destination);o.start(t);o.stop(end+.02);
      }
    }
    const chords=[[50,57,61,66],[45,52,59,64],[47,54,57,62],[42,49,57,61],[43,50,57,59],[50,54,57,64],[40,47,54,59],[45,52,55,62]];
    chords.forEach((ch,i)=>{
      [0,1,2,3,2,1].forEach((k,j)=>bell(ch[k],i*4+[0,.75,1.5,2,2.75,3.5][j],j===0?.096:.045,4.6,(j%2?1:-1)*.27));
    });
    [[.5,73],[1.5,76],[2,78],[3.5,81],[5,76],[6.5,71],[7.5,73],[8.5,74],[10,78],[11,81],[12.5,80],[14,76],[15.5,73],[16,71],[17,74],[18.5,81],[20,78],[21.5,76],[22,74],[23.5,71],[24.5,69],[25,71],[26,74],[27.5,78],[28,76],[30,69]].forEach(([at,note])=>{
      bell(note,at,.075,3.5,.16);bell(note,at+.75,.015,2.55,-.4);
    });
    const all=await off.startRendering();
    const result=sound.createBuffer(2,Math.round(length*sampleRate),sampleRate);
    for(let k=0;k<2;k++){
      const from=all.getChannelData(k),to=result.getChannelData(k);
      to.set(from.subarray(0,to.length));
      for(let j=to.length;j<from.length;j++)to[j-to.length]+=from[j];
    }
    return result;
  }
  function reflect(){
    music.setAttribute('aria-pressed',String(wanted));label(music,wanted?'暂停音乐':'播放音乐');
  }
  music.addEventListener('click',async()=>{
    wanted=!wanted;reflect();const id=++request;
    if(!wanted){
      if(master){master.gain.cancelScheduledValues(sound.currentTime);master.gain.setTargetAtTime(0,sound.currentTime,.045);}
      setTimeout(()=>{if(id===request&&sound)sound.suspend().catch(()=>{});},240);
      return;
    }
    try{
      if(!sound){
        sound=new (window.AudioContext||window.webkitAudioContext)();
        master=sound.createGain();master.gain.value=0;master.connect(sound.destination);
      }
      await sound.resume();
      if(!rendered)rendered=compose(24000);
      const buffer=await rendered;
      if(id!==request)return;
      if(!source){source=sound.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(master);source.start();}
      master.gain.cancelScheduledValues(sound.currentTime);master.gain.setTargetAtTime(.49,sound.currentTime,.28);
    }catch(e){
      if(id!==request)return;
      wanted=false;rendered=null;reflect();label(music,'暂时无法播放，点击重试');
    }
  });
})();
