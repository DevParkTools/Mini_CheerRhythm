const hov={x:0,y:0},HITKEY=['KeyZ','KeyX'];
function handleDown(x,y){
  for(let i=btns.length-1;i>=0;i--){
    const b=btns[i];
    if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){b.fn();return;}
  }
  if(S==='title')S='diff';
  else if(S==='intro'||S==='outro')cutTap();
  else if(S==='finale')S='title';
  else if(S==='howto'){G.hp++;if(G.hp>=4){if(G.afterHow==='play')startPlay();else S='title';}}
  else if(S==='play'&&!G.paused&&!G.over){const l=toL(x,y);rips.push({x:l.x,y:l.y,t0:tt});tryHit(l.x,l.y,songNow());}
}
cv.addEventListener('pointerdown',e=>{
  e.preventDefault();
  initAudio();
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  handleDown(e.clientX,e.clientY);
});
cv.addEventListener('pointermove',e=>{
  const p=ptrs.get(e.pointerId);
  if(p){p.x=e.clientX;p.y=e.clientY;}
  hov.x=e.clientX;hov.y=e.clientY;
  for(const k of HITKEY){const q=ptrs.get(k);if(q){q.x=hov.x;q.y=hov.y;}}
});
window.addEventListener('keydown',e=>{
  if(e.repeat||S!=='play'||G.paused||!HITKEY.includes(e.code))return;
  ptrs.set(e.code,{x:hov.x,y:hov.y});
  handleDown(hov.x,hov.y);
});
window.addEventListener('keyup',e=>ptrs.delete(e.code));
['pointerup','pointercancel','pointerleave'].forEach(n=>cv.addEventListener(n,e=>ptrs.delete(e.pointerId)));
cv.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('resize',layout);
window.addEventListener('orientationchange',layout);
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'||e.key==='p'||e.key==='P'){if(S==='play'){if(G.paused){if(!G.rs)resume();}else pause();}}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!VS)pause();});
