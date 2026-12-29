function stageTitle(si){return(si===4?'FINAL STAGE  ':'STAGE '+(si+1)+'  ')+SONGS[si].t;}
function startCut(kind){
  const s=SONGS[G.si];
  cs={arr:kind==='in'?s.cut:G.clear?s.ok:s.ng,i:0,t0:tt,t00:tt,tv:tt,bv:-1,sqv:0,kind};
  cam={z:1,fx:0.5,fy:0.5};
  S=kind==='in'?'intro':'outro';
}
function cutTap(){
  const sh=cs.arr[Math.min(cs.i,cs.arr.length-1)];
  if((tt-cs.t0)*30<sh[1].length){cs.t0=tt-sh[1].length/30-0.01;return;}
  cs.i++;cs.t0=tt;
  if(cs.i>=cs.arr.length)cutSkip();
}
function cutSkip(){
  if(cs.kind==='in'){
    if(!PRG.seen){PRG.seen=1;savePrg();G.hp=0;G.afterHow='play';S='howto';}
    else startPlay();
  }else S='result';
}
function drawCut(){
  const s=SONGS[G.si],sh=cs.arr[Math.min(cs.i,cs.arr.length-1)];
  const tg=CAMS[sh[2]],k=Math.min(1,DT*3.2),el=tt-cs.t0,push=Math.min(el*0.025,0.12);
  cam.z+=(tg[0]*(1+push)-cam.z)*k;cam.fx+=(tg[1]-cam.fx)*k;cam.fy+=(tg[2]-cam.fy)*k;
  cs.sqv+=((sh[4]?1:0)-cs.sqv)*Math.min(1,DT*2.2);
  const bv=cs.kind==='in'?BGV[G.si][Math.min(cs.i,cs.arr.length-1)]:0;
  if(bv!==cs.bv){cs.bv=bv;cs.tv=tt;}
  const since=tt-cs.tv,hin=1-Math.pow(1-clamp(since/1.1,0,1),3);
  const act=hin<1?'r':sh[3],mood=act==='p'||act==='r'?'worried':act==='d'?'sad':act==='c'?'happy':'neutral';
  const r={x:0,y:0,w:W,h:H};
  drawScene(r,G.si,mood,tt*2,act==='d'?'worried':'happy','',{cm:cam,act,sq:cs.sqv,bgv:bv,hin});
  const vg=g.createRadialGradient(W/2,H/2,H*0.35,W/2,H/2,H*0.85);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.55)');
  g.fillStyle=vg;g.fillRect(0,0,W,H);
  const be=clamp((tt-cs.t00)/0.7,0,1),bh=H*0.11*(1-Math.pow(1-be,3));
  g.fillStyle='#000';g.fillRect(0,0,W,bh);g.fillRect(0,H-bh,W,bh);
  if(bh>10)otxt(stageTitle(G.si),W<H?(W-18*U)/2:W/2,bh/2,Math.min(4.4*U,W*0.05),'#fff');
  const r2={x:0,y:bh,w:W,h:H-2*bh};
  dialog(r2,sh[0]==='h'?s.hero:sh[0]==='s'?'응원단':'',sh[1],Math.floor(el*30));
  if(bh>10){
    txt((Math.min(cs.i,cs.arr.length-1)+1)+' / '+cs.arr.length,W-3*U,H-bh/2,3*U,'#fff','right','800');
    if(el*30>=sh[1].length&&mod(tt,1.2)<0.8)txt('터치해서 계속',W/2,H-bh/2,3*U,'#ffd23f','center','800');
  }
  const fa=Math.max(1-clamp((tt-cs.t00)/0.9,0,1),1-clamp(since/0.5,0,1)),fl=act==='p'?clamp(1-el/0.25,0,1)*0.12:0;
  if(fa>0){g.fillStyle='rgba(0,0,0,'+fa+')';g.fillRect(0,0,W,H);}
  if(fl>0){g.fillStyle='rgba(255,255,255,'+fl+')';g.fillRect(0,0,W,H);}
  button(W-18*U,bh/2-3.5*U,16*U,7*U,'건너뛰기',cutSkip,{c1:'#74b9ff',c2:'#4a69bd',fs:2.8*U});
}
