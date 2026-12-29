const PTHEME=[['#2a1a5e','#14284f','#7fd1ff'],['#4a1a5e','#2a1445','#ff8fd0'],['#5e2a1a','#3a1a14','#ffb84d'],['#0a1030','#1c1c66','#9fb3ff'],['#3a0f5a','#7b2d8f','#ffd23f']];
function drawPtrRibbon(){
  for(const [id,p] of ptrs){
    let r=ptrRib.get(id);
    if(!r){r=new DPGfx.Ribbon(14);ptrRib.set(id,r);}
    r.push(p.x,p.y);
  }
  for(const [id,r] of ptrRib){
    if(!ptrs.has(id)){r.fade();r.fade();if(r.len<3){ptrRib.delete(id);continue;}}
    r.draw(g,1.7*U,PTHEME[G.si][2],0.75,'#ffffff');
  }
}
function drawPlayArea(now){
  g.save();g.beginPath();g.rect(playR.x,playR.y,playR.w,playR.h);g.clip();
  const q=g.createLinearGradient(0,playR.y,0,playR.y+playR.h);
  const th=PTHEME[G.si];q.addColorStop(0,th[0]);q.addColorStop(1,th[1]);
  g.fillStyle=q;g.fillRect(playR.x,playR.y,playR.w,playR.h);
  g.globalAlpha=0.16;cover('bg_'+G.si+'_0',playR.x,playR.y,playR.w,playR.h,0.5);g.globalAlpha=1;
  g.fillStyle='rgba(255,255,255,'+(0.05*(1-mod(now/G.spb,1)))+')';
  g.fillRect(playR.x,playR.y,playR.w,playR.h);
  for(let i=0;i<14;i++){
    const sx=playR.x+mod(i*173.7+tt*(12+(i%4)*6),playR.w+80)-40,sy=playR.y+mod(i*91.3-tt*(10+(i%3)*8),playR.h+80)-40;
    g.globalAlpha=0.07+0.04*((i%3)+1)*(1-mod(now/G.spb,1)*0.4);
    g.fillStyle=th[2];g.beginPath();g.arc(sx,sy,(1.2+(i%4))*U*0.6,0,TAU);g.fill();
  }
  g.globalAlpha=1;
  g.translate(PX,PY);g.scale(PS,PS);
  g.strokeStyle='rgba(255,255,255,.14)';g.lineWidth=2;g.setLineDash([8,8]);g.strokeRect(0,0,LW,LH);g.setLineDash([]);
  for(let i=G.objs.length-1;i>=Math.max(0,G.cur-6);i--){
    const o=G.objs[i];
    if(!visible(o,now))continue;
    if(o.type==='c')drawCircle(o,now,G.R,G.ar);
    else if(o.type==='s')drawSlider(o,now,G.R,G.ar);
    else drawSpinner(o,now);
  }
  drawPops(now);
  drawFx();
  g.restore();
  if(DPGfx.on)drawPtrRibbon();
  g.lineWidth=3;g.strokeStyle='rgba(255,255,255,.8)';
  for(const p of ptrs.values()){g.beginPath();g.arc(p.x,p.y,2.2*U,0,TAU);g.stroke();}
  g.fillStyle='#ffd23f';g.fillRect(playR.x,playR.y,playR.w*clamp(now/G.dur,0,1),Math.max(3,0.8*U));
  otxt(String(G.score).padStart(7,'0'),playR.x+2.5*U,playR.y+5*U,4.2*U,'#fff','#2a1555','left');
  if(G.combo>1)otxt(G.combo+'x',playR.x+2.5*U,playR.y+playR.h-5*U,6*U,'#ffd23f','#2a1555','left');
  const bs=Math.max(7*U,40),bx=playR.x+playR.w-bs-1.5*U,by=playR.y+2*U;
  rr(bx,by,bs,bs,bs*0.25);g.fillStyle='rgba(0,0,0,.45)';g.fill();g.lineWidth=2;g.strokeStyle='#fff';g.stroke();
  g.fillStyle='#fff';g.fillRect(bx+bs*0.3,by+bs*0.25,bs*0.14,bs*0.5);g.fillRect(bx+bs*0.56,by+bs*0.25,bs*0.14,bs*0.5);
  if(VS)vsDrawJam();
  if(!G.paused)hot(bx,by,bs,bs,pause);
  const cx=PX+LW*PS/2,cy=PY+LH*PS/2,bar=now/G.spb/4;
  const ca=tt-cmb.t;
  if(ca<1.1){g.globalAlpha=clamp(1.3-ca,0,1);otxt(cmb.n+' COMBO!',cx,cy-LH*PS*0.3,6*U*(1+0.35*Math.max(0,1-ca*4)),'#ffd23f');g.globalAlpha=1;}
  if(now<0.6){
    const lab=now<-2.4?'Are you ready?':now<-1.8?'3':now<-1.2?'2':now<-0.6?'1':'GO!';
    const seg=now<-2.4?(now+4)/1.6:mod(now+2.4,0.6)/0.6;
    const big=lab==='Are you ready?'?6.5*U:13*U;
    g.globalAlpha=clamp(1.4-seg*0.6,0.5,1);
    otxt(lab,cx,cy,big*(1+0.25*(1-seg)),lab==='GO!'?'#ffd23f':'#fff');
    g.globalAlpha=1;
  }
  if(bar>=G.s.brk&&bar<G.s.brk+2){
    otxt('BREAK',cx,cy-6*U,12*U,'#ffd23f');
    txt(G.brkMood==='good'?'눈 마주쳤다! 계속 밀어붙여!':'날씨 얘기 그만! 다시 용기 내요!',cx,cy+6*U,3.8*U,'#fff','center','800');
  }
}
function runPlay(dt){
  const now=songNow();
  if(!G.paused&&!G.over){
    updateObjs(now,dt);
    if(G.brkMood===''&&now/G.spb/4>=G.s.brk)G.brkMood=G.gauge>=45?'good':'bad';
    if(!VS&&G.gauge<=0.001)endSong(false);
    else if(now>G.dur+1.2)endSong(true);
  }
  drawStory(now);
  drawPlayArea(now);
  if(G.paused&&S==='play'){
    g.fillStyle='rgba(10,5,30,.72)';g.fillRect(0,0,W,H);
    if(G.rs){
      const left=G.rs-tt;
      if(left<=0){G.rs=0;G.paused=false;ac.resume();}
      else{
        otxt(String(Math.ceil(left)),W/2,H*0.48,16*U*(1+0.3*(1-mod(left,1))),'#ffd23f');
        txt('심호흡 하세요!',W/2,H*0.64,4*U,'#fff','center','800');
      }
    }else{
      otxt('일시정지',W/2,H*0.22,8*U,'#fff');
      const bw=Math.min(W*0.7,70*U),bh=Math.min(H*0.12,12*U),x=(W-bw)/2;
      button(x,H*0.35,bw,bh,'계속하기',resume);
      button(x,H*0.35+bh*1.2,bw,bh,'다시 시작',()=>{ac.resume();startPlay();},{c1:'#ffd23f',c2:'#ff9f1a'});
      button(x,H*0.35+bh*2.4,bw,bh,'설정',()=>DPSettings.open(),{c1:'#6fe0a8',c2:'#2fb67c'});
      button(x,H*0.35+bh*3.6,bw,bh,'의뢰 목록',leaveSong,{c1:'#74b9ff',c2:'#4a69bd'});
    }
  }
}
