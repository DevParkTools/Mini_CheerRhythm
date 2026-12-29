function rng(a){
  let s=a>>>0;
  return function(){
    s=(s+0x6D2B79F5)>>>0;
    let t=s;
    t=Math.imul(t^(t>>>15),t|1);
    t^=t+Math.imul(t^(t>>>7),t|61);
    return((t^(t>>>14))>>>0)/4294967296;
  };
}
function degMidi(s,i){return s.root+12*Math.floor(i/7)+SCALES[s.mode][mod(i,7)];}
function mtof(m){return 440*Math.pow(2,(m-69)/12);}

function getSB(si){
  if(SB[si])return SB[si];
  const s=SONGS[si],mel=[],spins=[];
  for(let b=1;b<s.bars-1;b++){
    if(b>=s.brk&&b<s.brk+2)continue;
    if(s.spin.includes(b)){spins.push({bar:b,t0:b*4,dur:3.5});continue;}
    const chorus=(b>=s.brk+2?1:0)+(b>=s.bars-14?1:0);
    const r=rng(s.seed*97+(((b-1)%4)+chorus*4)*131+7);
    const end=(b-1)%4===3;
    const pool=end?s.endPool:s.pool;
    const pat=PAT[pool[Math.floor(r()*pool.length)]];
    const deg=s.prog[(b-1)%s.prog.length];
    let idx=deg+7+[0,2,4][Math.floor(r()*3)];
    pat.forEach((n,i)=>{
      if(i>0)idx=clamp(idx+[-2,-1,-1,1,1,2][Math.floor(r()*6)],5,15);
      mel.push({beat:b*4+n[0],dur:n[1],midi:degMidi(s,idx)-12+(b>=s.bars-6?2:0),bar:b});
    });
  }
  SB[si]={mel,spins};
  return SB[si];
}

function getEV(si){
  if(EV[si])return EV[si];
  const s=SONGS[si],spb=60/s.bpm,D=DRUMS[s.drum],sp=getSB(si),ev=[];
  const add=(beat,k,a,b,c)=>ev.push({t:beat*spb,k,a,b,c});
  for(let b=0;b<s.bars;b++){
    const base=b*4,brk=b>=s.brk&&b<s.brk+2,last=b===s.bars-1,intro=b===0;
    const deg=s.prog[(Math.max(b,1)-1)%s.prog.length];
    const tr=b>=s.bars-6?2:0;
    const m0=degMidi(s,deg)-12+tr,m3=degMidi(s,deg+2)-12+tr,m5=degMidi(s,deg+4)-12+tr;
    if(last){
      add(base,'kick',1);add(base,'crash',1);
      add(base,'pad',[m0,m3,m5],spb*3,0.12);
      add(base,'stab',[m0+12,m3+12,m5+12],spb*1.5,0.08);
      continue;
    }
    if(brk){
      [0,2].forEach(x=>add(base+x,'hat',0.4));
      if(b===s.brk)add(base,'kick',0.8);
      add(base,'pad',[m0,m3,m5],spb*4,0.16);
      if(b===s.brk+1){add(base,'riser',spb*4);for(let k=0;k<8;k++)add(base+2+k*0.25,'snare',0.4+k*0.08);}
      continue;
    }
    D.k.forEach(x=>add(base+x,'kick',x%1?0.7:1));
    if(!intro)D.s.forEach(x=>add(base+x,'snare',1));
    D.h.forEach(x=>add(base+x,'hat',x%1===0?0.8:0.45));
    BASSP[s.bass].forEach((x,i)=>add(base+x,'bass',s.bass===1&&i%2?m0+12:m0,spb*0.42,0.2));
    add(base,'pad',[m0,m3,m5],spb*4,0.07);
    if(b>=s.brk+2){
      if(b===s.brk+2||b===s.bars-6)add(base,'crash',0.8);
      for(let k=0;k<16;k++)add(base+k*0.25,'stab',[[m0,m3,m5][k%3]+12],spb*0.18,0.035);
      [0.5,1.5,2.5,3.5].forEach(x=>add(base+x,'hat',0.7));
    }
    if(!intro)[0.5,1.5,2.5,3.5].forEach(x=>add(base+x,'stab',[m0+12,m3+12,m5+12],spb*0.2,0.05));
  }
  sp.mel.forEach(n=>{add(n.beat,'lead',n.midi,n.dur*spb*0.94);if(n.bar>=s.brk+2)add(n.beat,'lead2',n.midi+12,n.dur*spb*0.94);});
  sp.spins.forEach(p=>{
    const deg=s.prog[(p.bar-1)%s.prog.length],m=degMidi(s,deg)+(p.bar>=s.bars-6?2:0);
    add(p.t0,'lead',m,p.dur*spb*0.98,m+12);
  });
  ev.sort((a,b)=>a.t-b.t);
  EV[si]=ev;
  return ev;
}

function buildChart(si,df){
  const s=SONGS[si],sp=getSB(si),spb=60/s.bpm,r=rng(s.seed*7919+df*104729+3),rs=rng(s.seed*31+5),R=RAD[df];
  const items=[];
  sp.mel.forEach(n=>{
    const st=n.beat-n.bar*4;
    const keep=df===0?(st%1===0&&(n.dur>=1||st%2===0)):df===1?((st*2)%1===0):true;
    if(!keep)return;
    if(df===2&&n.dur===1&&rs()<0.45){items.push({k:'n',beat:n.beat,dur:0.5});items.push({k:'n',beat:n.beat+0.5,dur:0.5});}
    else items.push({k:'n',beat:n.beat,dur:n.dur});
  });
  sp.spins.forEach(p=>items.push({k:'p',beat:p.t0,dur:p.dur}));
  items.sort((a,b)=>a.beat-b.beat);
  const objs=[],mx=R+24,my=R+24;
  let px=LW/2,py=LH/2,ang=r()*TAU,num=0,cl=0,ci=-1,prevT=-9;
  items.forEach(it=>{
    const t=it.beat*spb;
    if(it.k==='p'){
      const dur=it.dur*spb;
      objs.push({type:'p',t,endT:t+dur-0.1,x:LW/2,y:LH/2,need:Math.max(2,dur*SPIN[df]),rot:0,spin:0,la:null,ltk:0,prog:0,done:false});
      px=LW/2;py=LH/2;num=0;prevT=t+dur;
      return;
    }
    const gap=t-prevT;
    if(num===0||num>=cl||gap>1.6){num=1;cl=4+Math.floor(r()*3);ci++;}else num++;
    const dist=clamp((36+Math.min(gap,1)*150)*[0.85,1,1.15][df],50,195);
    ang+=(r()-0.5)*2.2;
    let nx=px+Math.cos(ang)*dist,ny=py+Math.sin(ang)*dist;
    if(nx<mx||nx>LW-mx||ny<my||ny>LH-my){
      ang=Math.atan2(LH/2-py,LW/2-px)+(r()-0.5)*1.2;
      nx=px+Math.cos(ang)*dist;ny=py+Math.sin(ang)*dist;
    }
    nx=clamp(nx,mx,LW-mx);ny=clamp(ny,my,LH-my);
    const col=COLORS[ci%COLORS.length];
    const isS=it.dur>=(df===0?2:1.5);
    if(!isS){
      objs.push({type:'c',t,x:nx,y:ny,num,col,done:false});
      px=nx;py=ny;prevT=t;
      return;
    }
    const dur=it.dur*spb,slides=(df===2&&it.dur>=2)||(it.dur>=4&&df>=1)?2:1;
    const L=clamp(dur*110,70,210);
    let sa=ang+(r()-0.5)*1.6;
    let ex=nx+Math.cos(sa)*L,ey=ny+Math.sin(sa)*L;
    if(ex<mx||ex>LW-mx||ey<my||ey>LH-my){
      sa=Math.atan2(LH/2-ny,LW/2-nx)+(r()-0.5)*0.8;
      ex=nx+Math.cos(sa)*L;ey=ny+Math.sin(sa)*L;
    }
    ex=clamp(ex,mx,LW-mx);ey=clamp(ey,my,LH-my);
    const off=(r()-0.5)*L*0.7;
    const cx=clamp((nx+ex)/2-Math.sin(sa)*off,mx,LW-mx),cy=clamp((ny+ey)/2+Math.cos(sa)*off,my,LH-my);
    const tail=0.18,ticks=[];
    for(let k=1;t+k*spb<t+dur-tail-0.05;k++)ticks.push(t+k*spb);
    ticks.push(t+dur-tail);
    const ep=slides%2?{x:ex,y:ey}:{x:nx,y:ny};
    objs.push({type:'s',t,x:nx,y:ny,x2:ex,y2:ey,cx,cy,num,col,dur,slides,tail,ticks,ti:0,th:0,headHit:false,headJ:0,tr:false,ex:ep.x,ey:ep.y,done:false});
    px=ep.x;py=ep.y;prevT=t+dur;
  });
  return objs;
}
