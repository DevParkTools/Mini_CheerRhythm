function toL(x,y){return{x:(x-PX)/PS,y:(y-PY)/PS};}
function tryHit(lx,ly,now){
  const w=G.win;
  for(let i=G.cur;i<G.objs.length;i++){
    const o=G.objs[i];
    if(o.done||o.type==='p'||(o.type==='s'&&o.headHit))continue;
    if(o.t-now>w[2])return;
    if(Math.hypot(lx-o.x,ly-o.y)>G.R*1.3)return;
    vib(8);
    const dt=Math.abs(now-o.t),j=dt<=w[0]?300:dt<=w[1]?100:50;
    if(o.type==='c')finish(o,j,now);
    else{o.headHit=true;o.headJ=j;sfxHit(j);G.gauge=Math.min(100,G.gauge+0.5);}
    return;
  }
}
function ballPos(o,now){
  const u=clamp((now-o.t)/o.dur*o.slides,0,o.slides);
  let seg=Math.floor(u);
  if(seg>=o.slides)seg=o.slides-1;
  let f=u-seg;
  if(seg%2)f=1-f;
  const a=(1-f)*(1-f),b=2*f*(1-f),c=f*f;
  return{x:a*o.x+b*o.cx+c*o.x2,y:a*o.y+b*o.cy+c*o.y2};
}
function tracking(bx,by,r){
  for(const p of ptrs.values()){
    const l=toL(p.x,p.y);
    if(Math.hypot(l.x-bx,l.y-by)<=r)return true;
  }
  return false;
}
function updateSlider(o,now){
  if(now<o.t)return;
  const bp=ballPos(o,now);
  o.tr=tracking(bp.x,bp.y,G.R*2.1);
  while(o.ti<o.ticks.length&&now>=o.ticks[o.ti]){
    if(o.tr){o.th++;G.gauge=Math.min(100,G.gauge+0.4);sfxTick();}
    o.ti++;
  }
  if(o.ti>=o.ticks.length){
    const ratio=o.th/o.ticks.length;
    const j=ratio>=0.85?o.headJ:ratio>=0.5?Math.min(o.headJ,100):ratio>=0.2?50:0;
    finish(o,j,now);
  }
}
function updateSpinner(o,now){
  if(now<o.t)return;
  if(now<o.endT){
    let p=null;
    for(const v of ptrs.values()){p=v;break;}
    if(p){
      const l=toL(p.x,p.y),dx=l.x-LW/2,dy=l.y-LH/2;
      if(Math.hypot(dx,dy)>20){
        const a=Math.atan2(dy,dx);
        if(o.la!==null){
          let d=a-o.la;
          if(d>Math.PI)d-=TAU;
          if(d<-Math.PI)d+=TAU;
          o.rot+=Math.abs(d)/TAU;o.spin+=d;
        }
        o.la=a;
      }
    }else o.la=null;
    o.prog=o.rot/o.need;
    const tk=Math.floor(o.rot*2);
    if(tk>o.ltk){o.ltk=tk;sfxTick();}
  }else{
    G.score+=Math.floor(o.rot)*100;
    finish(o,o.prog>=1?300:o.prog>=0.7?100:o.prog>=0.35?50:0,now);
  }
}
function updateObjs(now,dt){
  const w=G.win;
  while(G.cur<G.objs.length&&G.objs[G.cur].done)G.cur++;
  for(let i=G.cur;i<G.objs.length;i++){
    const o=G.objs[i];
    if(o.done)continue;
    if(o.t-now>G.ar+0.3)break;
    if(o.type==='c'){if(now>o.t+w[2])finish(o,0,now);}
    else if(o.type==='s'){if(!o.headHit){if(now>o.t+w[2])finish(o,0,now);}else updateSlider(o,now);}
    else updateSpinner(o,now);
  }
  const bar=now/G.spb/4;
  if(bar>=1&&bar<G.s.bars-1&&!(bar>=G.s.brk&&bar<G.s.brk+2))G.gauge=Math.max(0,G.gauge-DRAIN[G.df]*dt);
}
