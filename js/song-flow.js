let clkT=0,clkP=0;
function audioNow(){
  const t=ac.currentTime,p=performance.now()/1000;
  if(ac.state!=='running'){clkT=t;clkP=p;return t;}
  const e=clkT+p-clkP;
  clkT=Math.abs(e-t)>0.06?t:e+(t-e)*0.08;
  clkP=p;
  return clkT;
}
function songNow(){return audioNow()-G.T0-G.lat-PRG.off/1000;}
function openSong(si){G.si=si;startCut('in');}
function startPlay(){
  initAudio();
  ac.resume();
  mg.gain.value=PRG.vol;
  if(bus)bus.disconnect();
  bus=ac.createGain();bus.connect(mg);
  const s=SONGS[G.si],df=G.df;
  Object.assign(G,{
    s,objs:buildChart(G.si,df),ev:getEV(G.si),ei:0,T0:ac.currentTime+4,
    lat:Math.min(0.3,(ac.baseLatency||0)+(ac.outputLatency||0)),
    cur:0,score:0,combo:0,maxCombo:0,n3:0,n1:0,n5:0,n0:0,gauge:50,rs:0,bk:0,kick:0,sk:0,gv:50,gt:50,gsh:0,gfl:0,gprev:50,over:false,paused:false,clear:false,newBest:false,
    react:{k:'',u:0},brkMood:'',win:WIN[df],ar:AR[df],R:RAD[df],spb:60/s.bpm,dur:s.bars*4*60/s.bpm
  });
  pops.length=0;sps.length=0;fxs.length=0;rips.length=0;cmb={n:0,t:-9};
  const T0=G.T0;
  sfxBeep(T0-2.4,523,0.2);sfxBeep(T0-1.8,523,0.2);sfxBeep(T0-1.2,523,0.2);sfxBeep(T0-0.6,880,0.5);
  speak('Are you ready?');
  S='play';
}
function pause(){
  if(VS){vsQuit();return;}
  if(S!=='play'||G.over||G.paused)return;
  G.paused=true;G.rs=0;ac.suspend();ptrs.clear();
}
function resume(){if(!G.rs)G.rs=tt+3;}
function leaveSong(){
  ac.resume();
  if(bus)bus.disconnect();
  G.ei=G.ev.length;G.paused=false;G.over=true;
  S='songs';
}
function endSong(clear){
  if(VS){G.over=true;VS.finish();return;}
  G.over=true;G.clear=clear;
  const tot=G.objs.length,acc=(G.n3*300+G.n1*100+G.n5*50)/(tot*300);
  G.acc=acc;
  G.rank=acc>=0.95?'S':acc>=0.88?'A':acc>=0.75?'B':acc>=0.6?'C':'D';
  if(clear){
    G.fc=G.n0===0;G.pf=G.fc&&G.n1===0&&G.n5===0;fanfare(G.fc);
    PRG.clear[G.df][G.si]=1;
    const k=G.df+'-'+G.si,b=PRG.best[k];
    G.newBest=!b||G.score>b.score;
    if(G.newBest)PRG.best[k]={score:G.score,rank:G.rank};
    savePrg();
  }else{
    G.fc=false;G.pf=false;
    const t=ac.currentTime,o=tone('sawtooth',260,t,0.8,0.25,900,0.01,0.3);
    o.frequency.exponentialRampToValueAtTime(50,t+0.8);
    bus.gain.setTargetAtTime(0,t+0.15,0.15);
  }
  startCut('out');
}

function finish(o,j,now){
  o.done=true;o.j=j;o.doneAt=now;
  const px=o.type==='s'?o.ex:o.x,py=o.type==='s'?o.ey:o.y;
  if(j===0){
    G.combo=0;G.n0++;G.gauge-=PEN[G.df];G.react={k:'miss',u:now+0.6};G.sk=1;sfxMiss();vib(30);
  }else{
    G.combo++;if(G.combo>G.maxCombo)G.maxCombo=G.combo;
    G.score+=j+Math.floor(j*Math.min(G.combo,60)/25);
    G.gauge+=j===300?2.8:j===100?1.1:-0.8;
    if(j===300)G.n3++;else if(j===100)G.n1++;else G.n5++;
    G.react={k:'good',u:now+0.35};
    spawnFx(px,py,j);
    if(j===300)spawnStory('p',storyR.x+storyR.w*(0.2+Math.random()*0.6),storyR.y+storyR.h*0.6,3);
    if(G.combo===10||G.combo===25||G.combo%50===0){
      cmb={n:G.combo,t:tt};
      spawnStory('confetti',0,0,40);
      spawnStory('burst',storyR.x+storyR.w/2,storyR.y+storyR.h*0.35,16);
      G.kick=1;
    }
    if(o.type==='c')sfxHit(j);
  }
  G.gauge=clamp(G.gauge,VS?5:0,100);
  if(VS)vsCombo(j);
  pops.push({x:px,y:py-(o.type==='p'?60:0),t:now,j});
}
