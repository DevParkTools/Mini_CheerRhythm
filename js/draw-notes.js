function circleBody(R,col,num,bad){
  const d=R*2.08;
  spr('circ_'+(bad?5:Math.max(0,COLORS.indexOf(col))),-d/2,-d/2,d,d);
  g.font='900 '+Math.round(R*0.95)+'px '+FONT;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  g.lineWidth=R*0.14;g.strokeStyle='rgba(40,10,70,.45)';g.strokeText(num,0,3);
  g.fillStyle='#fff';g.fillText(num,0,2);
}
function approach(o,now,R,ar,a){
  if(now>=o.t)return;
  g.save();g.globalAlpha=a;
  g.beginPath();g.arc(o.x,o.y,R*(1+2.4*(o.t-now)/ar),0,TAU);
  g.lineWidth=4;g.strokeStyle='#fff';g.stroke();
  g.restore();
}
function drawCircle(o,now,R,ar){
  const age=o.done?now-o.doneAt:0;
  let a=clamp((now-(o.t-ar))/(ar*0.3),0,1),sc=1;
  if(o.done){a=1-age/0.3;if(o.j>0)sc=1+age*0.9;}
  if(a<=0)return;
  g.save();g.globalAlpha=a;g.translate(o.x,o.y);g.scale(sc,sc);
  circleBody(R,o.col,o.num,o.done&&o.j===0);
  g.restore();
  if(!o.done)approach(o,now,R,ar,a);
}
function drawSlider(o,now,R,ar){
  const age=o.done?now-o.doneAt:0;
  let a=clamp((now-(o.t-ar))/(ar*0.3),0,1);
  if(o.done)a=1-age/0.3;
  if(a<=0)return;
  g.save();g.globalAlpha=a;g.lineCap='round';g.lineJoin='round';
  g.beginPath();g.moveTo(o.x,o.y);g.quadraticCurveTo(o.cx,o.cy,o.x2,o.y2);
  g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=R*2+6;g.stroke();
  g.strokeStyle='rgba(20,15,50,.78)';g.lineWidth=R*2-4;g.stroke();
  g.strokeStyle=o.col+'44';g.lineWidth=R*1.6;g.stroke();
  g.beginPath();g.arc(o.x2,o.y2,R*0.55,0,TAU);g.strokeStyle='#fff';g.lineWidth=3;g.stroke();
  if(o.slides>1){
    const aa=Math.atan2(o.y2-o.cy,o.x2-o.cx);
    g.save();g.translate(o.x2,o.y2);g.rotate(aa);
    g.fillStyle='#fff';g.beginPath();g.moveTo(R*0.25,0);g.lineTo(-R*0.2,-R*0.25);g.lineTo(-R*0.2,R*0.25);g.closePath();g.fill();
    g.restore();
  }
  if(!o.headHit&&!o.done){
    g.save();g.translate(o.x,o.y);circleBody(R,o.col,o.num,false);g.restore();
    approach(o,now,R,ar,a);
  }
  if(o.headHit&&!o.done){
    const bp=ballPos(o,now);
    if(DPGfx.on){
      if(slideOf!==o){slideOf=o;slideRib.clear();}
      if(!G.paused)slideRib.push(bp.x,bp.y);
      slideRib.draw(g,R*0.8,o.col,0.6,'#ffffff');
    }
    spr('ball_'+Math.max(0,COLORS.indexOf(o.col)),bp.x-R*0.94,bp.y-R*0.94,R*1.88,R*1.88);
    if(o.tr){g.beginPath();g.arc(bp.x,bp.y,R*2.1,0,TAU);g.lineWidth=3;g.strokeStyle='rgba(255,255,255,.7)';g.stroke();}
  }
  g.restore();
}
function drawSpinner(o,now){
  const age=o.done?now-o.doneAt:0;
  const a=o.done?1-age/0.4:clamp((now-(o.t-0.5))/0.3,0,1);
  if(a<=0)return;
  const cx=LW/2,cy=LH/2,rad=118*(1+(now<o.t?(o.t-now)/0.5:0)*0.5);
  g.save();g.globalAlpha=a;
  g.save();g.translate(cx,cy);g.rotate(o.spin);
  spr('spinner',-rad*1.04,-rad*1.04,rad*2.08,rad*2.08);
  g.restore();
  g.beginPath();g.arc(cx,cy,rad+10,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,o.prog));
  g.lineWidth=8;g.strokeStyle=o.prog>=1?'#4cd9a0':'#ffd23f';g.stroke();
  if(!o.done){
    otxt('용기 충전!',cx,cy-12,34,'#fff');
    otxt(Math.floor(Math.min(o.prog,9.99)*100)+'%',cx,cy+22,24,'#ffd23f');
  }
  g.restore();
}
function drawPops(now){
  const C={300:'#ffe66d',100:'#7bed9f',50:'#74b9ff',0:'#ff7675'};
  for(let i=pops.length-1;i>=0;i--){
    const p=pops[i],age=now-p.t;
    if(age>0.6){pops.splice(i,1);continue;}
    g.globalAlpha=1-age/0.6;
    otxt(p.j?String(p.j):'MISS',p.x,p.y-age*30-8,26,C[p.j]);
    g.globalAlpha=1;
  }
}
function visible(o,now){
  if(o.type==='p'){
    if(o.done)return now-o.doneAt<0.4;
    return now>o.t-0.5;
  }
  if(now<o.t-G.ar)return false;
  if(o.done)return now-o.doneAt<0.3;
  return true;
}
