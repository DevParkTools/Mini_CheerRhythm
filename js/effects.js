function spawnFx(x,y,j){
  const n=j===300?12:j===100?7:4,col=j===300?'#ffe66d':j===100?'#7bed9f':'#74b9ff';
  for(let i=0;i<n;i++){
    const a=i/n*TAU+Math.random()*0.4,v=90+Math.random()*110;
    fxs.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t0:tt,life:0.5+Math.random()*0.2,col,r:3+Math.random()*3});
  }
  fxs.push({x,y,ring:1,t0:tt,life:0.35,col});
  if(fxs.length>200)fxs.splice(0,fxs.length-200);
}
function drawFx(){
  for(let i=fxs.length-1;i>=0;i--){
    const p=fxs[i],a=tt-p.t0;
    if(a>p.life){fxs.splice(i,1);continue;}
    const k=a/p.life;
    g.globalAlpha=1-k;
    if(p.ring){g.beginPath();g.arc(p.x,p.y,G.R*(1+k*0.9),0,TAU);g.lineWidth=4;g.strokeStyle=p.col;g.stroke();}
    else{g.fillStyle=p.col;g.beginPath();g.arc(p.x+p.vx*a,p.y+p.vy*a+120*a*a,p.r*(1-k*0.5),0,TAU);g.fill();}
    g.globalAlpha=1;
  }
  for(let i=rips.length-1;i>=0;i--){
    const p=rips[i],a=tt-p.t0;
    if(a>0.3){rips.splice(i,1);continue;}
    g.globalAlpha=0.7*(1-a/0.3);g.beginPath();g.arc(p.x,p.y,10+a*110,0,TAU);g.lineWidth=3;g.strokeStyle='#fff';g.stroke();g.globalAlpha=1;
  }
}
