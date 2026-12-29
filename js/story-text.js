function wrap(t,maxW){
  const out=[];let line='';
  for(const ch of t){
    if(line&&'.,!?'.indexOf(ch)<0&&g.measureText(line+ch).width>maxW){out.push(line);line=ch===' '?'':ch;}
    else line+=ch;
  }
  if(line)out.push(line);
  return out;
}
function dialog(r,name,text,n){
  const fs=clamp(Math.min(r.w*0.05,r.h*0.06),13,34);
  g.font='700 '+Math.round(fs)+'px '+FONT;
  const pad=fs*0.9,bw=r.w*0.92,lines=wrap(text,bw-pad*2),bh=lines.length*fs*1.4+pad*1.6;
  const bx=r.x+r.w*0.04,by=r.y+r.h-bh-r.h*0.03,tw=fs*0.9*(name.length+1.5),nar=!name;
  g.save();
  rr(bx,by,bw,bh,fs*0.6);g.fillStyle=nar?'rgba(20,10,45,.88)':'rgba(255,255,255,.95)';g.fill();
  g.lineWidth=3;g.strokeStyle=nar?'#b987ff':'#ff5e8a';g.stroke();
  if(!nar){
    rr(bx+fs*0.6,by-fs*0.8,tw,fs*1.5,fs*0.4);g.fillStyle='#ff5e8a';g.fill();
    txt(name,bx+fs*0.6+tw/2,by-fs*0.05,fs*0.95,'#fff','center','800');
  }
  let left=n===undefined?1e9:n;
  lines.forEach((l,i)=>{
    const sub=l.slice(0,Math.max(0,left));
    left-=l.length;
    if(sub)txt(sub,bx+pad,by+pad+fs*0.7+i*fs*1.4,fs,nar?'#fff':'#2a1f3d','left','700');
  });
  g.restore();
}
function playLine(now){
  const s=G.s,bar=now/G.spb/4;
  if(bar<s.brk)return s.a;
  if(bar<s.brk+4)return G.brkMood==='good'?s.bg:s.bb;
  return G.gauge>=45?s.cg:s.cb;
}
function drawStory(now){
  updateGauge();
  const bar=now/G.spb/4,brk=bar>=G.s.brk&&bar<G.s.brk+2;
  const tg=brk?(G.brkMood==='good'?CAMS.h:CAMS.c):CAMS.w,k=Math.min(1,DT*3);
  pcam.z+=(tg[0]-pcam.z)*k;pcam.fx+=(tg[1]-pcam.fx)*k;pcam.fy+=(tg[2]-pcam.fy)*k;
  const bp=1-mod(now/G.spb,1),down=mod(now/G.spb,4)<1?1:0.5;
  const cm={z:pcam.z*(1+0.03*bp*bp*bp*down+G.kick*0.05),fx:pcam.fx,fy:pcam.fy};
  const mood=G.gauge>=65?'happy':G.gauge>=30?'worried':'sad',cb=G.combo>=20,rk0=G.react.u>now?G.react.k:'';
  const icon=brk?'':G.gauge>=70?'love':G.gauge<25?'alert':'';
  drawScene(storyR,G.si,mood,now/G.spb,G.gauge>=50?'happy':'worried',rk0||(cb?'good':''),{cm,act:brk?(G.brkMood==='good'?'c':'d'):cb?'c':'i',lt:clamp(G.combo/30,0,1),bp,shake:G.sk,icon});
  drawStoryFx();
  if(G.kick>0&&DPGfx.on)DPGfx.radial(g,(storyR.x+storyR.w/2)*dpr,(storyR.y+storyR.h*0.5)*dpr,G.kick,storyR.x*dpr,storyR.y*dpr,storyR.w*dpr,storyR.h*dpr);
  if(G.gsh>0){g.fillStyle='rgba(255,60,60,'+(G.gsh*0.22)+')';g.fillRect(storyR.x,storyR.y,storyR.w,storyR.h);}
  if(G.kick>0){g.fillStyle='rgba(255,255,255,'+(G.kick*0.25)+')';g.fillRect(storyR.x,storyR.y,storyR.w,storyR.h);}
  if(G.gv<25){g.fillStyle='rgba(255,0,0,'+(0.06+0.06*Math.sin(tt*10))+')';g.fillRect(storyR.x,storyR.y,storyR.w,storyR.h);}
  G.bk+=((brk?1:0)-G.bk)*Math.min(1,DT*4);
  if(G.bk>0.01){
    g.save();g.beginPath();g.rect(storyR.x,storyR.y,storyR.w,storyR.h);g.clip();
    const cx=storyR.x+storyR.w/2,cy=storyR.y+storyR.h/2,vg=g.createRadialGradient(cx,cy,Math.min(storyR.w,storyR.h)*0.3,cx,cy,Math.max(storyR.w,storyR.h)*0.7);
    vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(10,0,30,'+(G.bk*0.65)+')');
    g.fillStyle=vg;g.fillRect(storyR.x,storyR.y,storyR.w,storyR.h);g.restore();
  }
  drawGauge(storyR);
  dialog(storyR,G.s.hero,playLine(now));
}
