let lastTs=0;
function frame(ts){
  requestAnimationFrame(frame);
  const dt=Math.min(0.05,Math.max(0,(ts-lastTs)/1000));
  lastTs=ts;tt+=dt;DT=dt;
  btns=[];
  g.setTransform(dpr,0,0,dpr,0,0);
  g.clearRect(0,0,W,H);
  if(artLeft>0){txt('불러오는 중...',W/2,H/2,4*U,'#fff','center','800');return;}
  if(S==='title')drawTitle();
  else if(S==='diff')drawDiff();
  else if(S==='songs')drawSongs();
  else if(S==='intro'||S==='outro')drawCut();
  else if(S==='versus')drawVersusWait();
  else if(S==='play')runPlay(dt);
  else if(S==='result')drawResult();
  else if(S==='finale')drawFinale();
  else if(S==='settings')drawSettings();
  else if(S==='howto')drawHowto();
  if(tt<toast.u)otxt(toast.s,W/2,H*0.5,4.5*U,'#ffd23f');
}
loadPrg();
layout();
requestAnimationFrame(frame);
