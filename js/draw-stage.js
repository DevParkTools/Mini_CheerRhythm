const BGV=[[1,1,1,0,0,0,0,0],[1,1,1,1,0,0,0],[1,0,0,0,0,0,0],[1,1,1,1,0,0,0],[1,1,1,0,0,0,0]];
const LAMP=['#ffdc78','#ff78c8','#78c8ff'];
const CAMS={w:[1,0.5,0.5],h:[1.55,0.5,0.42],c:[2.4,0.5,0.3],s:[1.5,0.5,0.72]};
function drawScene(r,si,mood,beat,smood,rk,o){
  o=o||{};
  g.save();g.beginPath();g.rect(r.x,r.y,r.w,r.h);g.clip();
  const cm=o.cm,act=o.act||'i';
  if(cm){
    const z=cm.z,fx=clamp(cm.fx,0.5/z,1-0.5/z),fy=clamp(cm.fy,0.5/z,1-0.5/z);
    g.translate(r.x+r.w/2,r.y+r.h/2);g.scale(z,z);g.translate(-(r.x+r.w*fx),-(r.y+r.h*fy));
  }
  if(act==='p')g.translate(Math.sin(tt*50)*r.w*0.004,Math.cos(tt*43)*r.h*0.004);
  if(o.shake>0)g.translate((Math.random()-0.5)*o.shake*r.w*0.01,(Math.random()-0.5)*o.shake*r.h*0.007);
  sceneBg(r,si,o.bgv||0);
  if(o.lt>=0&&o.bp!==undefined){
    for(let k=0;k<3;k++){
      const ph=Math.sin(tt*1.3+k*2.1),bx=r.x+r.w*(0.2+k*0.3)+ph*r.w*0.1;
      g.fillStyle=['rgba(255,220,120,','rgba(255,120,200,','rgba(120,200,255,'][k]+(0.05+0.14*o.lt+0.02*o.bp)+')';
      g.beginPath();g.moveTo(bx-r.w*0.02,r.y);g.lineTo(bx+r.w*0.02,r.y);g.lineTo(bx+ph*r.w*0.25+r.w*0.14,r.y+r.h*0.78);g.lineTo(bx+ph*r.w*0.25-r.w*0.14,r.y+r.h*0.78);g.closePath();g.fill();
      if(DPGfx.on)DPGfx.flare(g,bx,r.y+r.h*0.03,r.x+r.w*0.5,r.y+r.h*0.5,Math.min(r.w,r.h)*0.2,(0.12+0.45*o.lt)*(0.88+0.12*o.bp),LAMP[k]);
    }
  }
  if(si===4){
    [0.1,0.3,0.7,0.9].forEach((fx,i)=>person(r.x+r.w*fx,r.y+r.h*0.5,r.h*0.2,Object.assign({
      bob:Math.abs(Math.sin(beat*Math.PI+i))*r.h*0.01,al:2.0+Math.sin(beat*Math.PI*2+i)*0.5,ar:2.0+Math.cos(beat*Math.PI*2+i)*0.5,mood:'happy',acc:ACC[i]
    },HP[i])));
  }
  const hs=Math.min(r.h*0.36,r.w*0.4);
  let hb=Math.abs(Math.sin(beat*Math.PI))*hs*0.05,al=1.0+Math.sin(beat*Math.PI*2)*0.3,ar=1.0+Math.cos(beat*Math.PI*2)*0.3,ln=0,sx=0;
  if(act==='r'){hb=Math.abs(Math.sin(tt*9))*hs*0.12;al=0.6+Math.sin(tt*9)*1.1;ar=0.6-Math.sin(tt*9)*1.1;ln=0.18;}
  else if(act==='p'){al=ar=2.7+Math.sin(tt*18)*0.25;hb=Math.abs(Math.sin(tt*12))*hs*0.06;sx=Math.sin(tt*40)*hs*0.02;}
  else if(act==='c'){al=ar=2.6+Math.sin(tt*8)*0.5;hb=Math.abs(Math.sin(tt*6))*hs*0.14;}
  else if(act==='d'){al=ar=0.25;hb=0;ln=0.05;}
  person(r.x+r.w*0.5+sx-(o.hin===undefined?0:(1-o.hin)*r.w*0.7),r.y+r.h*0.56,hs,Object.assign({bob:hb,al,ar,lean:ln,mood,acc:ACC[si]},HP[si]));
  if(o.icon){
    const hx=r.x+r.w*0.5,hy2=r.y+r.h*0.56-hs;
    if(o.icon==='love'){
      for(let i=0;i<3;i++){const k=mod(tt*0.7+i/3,1);heart(hx+(i-1)*hs*0.28+Math.sin(tt*3+i)*6,hy2-k*hs*0.5,hs*0.07*(1-k*0.3),1-k);}
    }else otxt('!',hx+hs*0.3,hy2+Math.sin(tt*14)*3,hs*0.28,'#ff5252');
  }
  squad(r,beat,smood,rk,o.sq===undefined?1:o.sq);
  g.restore();
}
function updateGauge(){
  const v=G.gauge,d=v-G.gprev;
  if(d<-1.5)G.gsh=Math.min(1,G.gsh+0.8);
  if(d>1.2){G.gfl=1;spawnStory('p',storyR.x+storyR.w*0.06+storyR.w*0.88*G.gv/100,storyR.y+storyR.h*0.09+8,6);}
  G.gprev=v;
  G.gv+=(v-G.gv)*Math.min(1,DT*(v<G.gv?18:8));
  if(G.gt<G.gv)G.gt=G.gv;else G.gt+=(G.gv-G.gt)*Math.min(1,DT*1.6);
  G.gsh=Math.max(0,G.gsh-DT*3.5);G.gfl=Math.max(0,G.gfl-DT*3);G.kick=Math.max(0,G.kick-DT*3);G.sk=Math.max(0,G.sk-DT*4);
}
function drawGauge(r){
  const jx=(Math.random()-0.5)*G.gsh*r.w*0.025,jy=(Math.random()-0.5)*G.gsh*r.h*0.012;
  const bx=r.x+r.w*0.06+jx,bw=r.w*0.88,bh=Math.max(16,r.h*0.045),by=r.y+r.h*0.09+jy;
  const v=G.gv,tr=G.gt,low=v<25,fw=bw*v/100;
  g.save();
  rr(bx,by,bw,bh,bh/2);g.fillStyle='rgba(0,0,0,.5)';g.fill();
  g.save();rr(bx,by,bw,bh,bh/2);g.clip();
  const Z=[['#e74c3c',0,0.33],['#f1c40f',0.33,0.66],['#2ecc71',0.66,1]];
  Z.forEach(z=>{g.globalAlpha=0.25;g.fillStyle=z[0];g.fillRect(bx+bw*z[1],by,bw*(z[2]-z[1]),bh);});
  g.globalAlpha=1;
  if(tr>v){g.globalAlpha=0.9;g.fillStyle='#fff';g.fillRect(bx+fw,by,bw*(tr-v)/100,bh);g.globalAlpha=1;}
  Z.forEach(z=>{
    const f=clamp((v/100-z[1])/(z[2]-z[1]),0,1);
    g.fillStyle=z[0];g.fillRect(bx+bw*z[1],by,bw*(z[2]-z[1])*f,bh);
  });
  g.save();g.beginPath();g.rect(bx,by,fw,bh);g.clip();
  g.globalAlpha=0.2;g.fillStyle='#fff';
  for(let k=0;k<14;k++){
    const sx=bx+mod(k*bw/12+tt*bw*0.2,bw*1.2)-bw*0.1;
    g.beginPath();g.moveTo(sx,by+bh);g.lineTo(sx+bh*0.5,by);g.lineTo(sx+bh*0.9,by);g.lineTo(sx+bh*0.4,by+bh);g.closePath();g.fill();
  }
  g.globalAlpha=0.35;g.fillRect(bx,by,fw,bh*0.35);
  if(G.gfl>0){g.globalAlpha=G.gfl*0.6;g.fillRect(bx,by,fw,bh);}
  g.restore();
  g.restore();
  if(v>1){
    g.beginPath();g.arc(bx+fw,by+bh/2,bh*(0.42+0.35*G.gfl+0.08*Math.sin(tt*8)),0,TAU);
    g.fillStyle='rgba(255,255,255,'+(0.5+0.4*G.gfl)+')';g.fill();
  }
  rr(bx,by,bw,bh,bh/2);g.lineWidth=3;g.strokeStyle=low&&Math.sin(tt*14)>0?'#ff5252':'#fff';g.stroke();
  txt('용기 게이지',bx+bh*0.3,by-bh*0.75,bh*0.8,'#fff','left','800');
  txt(Math.round(v)+'%',bx+bw,by-bh*0.75,bh*0.8,low?'#ff8a80':'#fff','right','800');
  g.restore();
}
