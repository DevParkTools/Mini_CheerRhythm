function person(x,y,s,o){
  const bob=o.bob||0,fy=y-bob,hy=fy-s*0.4,sy=hy-s*0.3,hr=s*0.15,cy=sy-hr*1.15,k=o.k;
  const F=s*0.64,m=IM['head_'+k+'_'+o.mood]?o.mood:'worried';
  g.save();
  oval(x,y,s*0.22*(1-Math.min(0.4,bob/s*2)),s*0.04,'rgba(15,0,35,.28)');
  g.translate(x,fy);g.rotate(o.lean||0);g.scale(o.sx||1,o.sy||1);g.translate(-x,-fy);
  if(o.acc==='bag')spr('bag',x-s*0.27,sy,s*0.204,s*0.34);
  spr('back_'+k,x-F/2,cy-F/2,F,F);
  [[-1,o.kl||0],[1,o.kr||0]].forEach(a=>{
    const d=a[0],kk=a[1],hx=x+d*s*0.07,dx=x+d*(s*0.08+kk*s)-hx,dy=fy-kk*s*0.9-hy;
    limb('leg_'+k,hx,hy,Math.atan2(-dx,dy),s*0.18,s*0.5,s*0.09,s*0.05,1,Math.hypot(dx,dy)/(s*0.4));
  });
  spr('torso_'+k,x-s*0.21,sy-s*0.07,s*0.42,s*0.42);
  const hands=[];
  [[x-s*0.15,-1,o.al],[x+s*0.15,1,o.ar]].forEach(a=>{
    const ex=a[0]+a[1]*Math.sin(a[2])*s*0.3,ey=sy+s*0.03+Math.cos(a[2])*s*0.3;
    limb('arm_'+k,a[0],sy+s*0.03,-a[1]*a[2],s*0.14,s*0.42,s*0.07,s*0.06,-a[1],1);
    hands.push([ex,ey]);
  });
  spr('head_'+k+'_'+m,x-F/2,cy-F/2,F,F);
  if(m==='worried')drop(x+hr*1.02,cy-hr*0.25+Math.sin(tt*5)*hr*0.1,hr*0.13);
  if(m==='sad')[-1,1].forEach(d=>drop(x+d*hr*0.5,cy+hr*0.22+mod(tt*hr*0.8,hr*0.5),hr*0.09));
  if(o.acc==='helmet')spr('helmet',x-F/2,cy-F/2,F,F);
  if(o.pom)hands.forEach(h=>spr('pom_'+k,h[0]-s*0.115,h[1]-s*0.115,s*0.23,s*0.23));
  if(o.acc==='mic')spr('mic',hands[1][0]-s*0.05,hands[1][1]-s*0.12,s*0.1,s*0.2);
  if(o.acc==='mega')spr('mega',hands[1][0]-s*0.04,hands[1][1]-s*0.12,s*0.28,s*0.28);
  g.restore();
}
function dance(i,beat,rk,s){
  const u=beat*Math.PI,m=mod(Math.floor(beat/4),8),p=u+(m===5?i*0.9:0);
  const o={al:2.4,ar:2.4,bob:Math.abs(Math.sin(u))*s*0.08,dx:0,lean:0,kl:0,kr:0,sx:1,sy:1};
  if(m===0){o.al=2.6+Math.sin(u*2)*0.5;o.ar=2.6-Math.sin(u*2)*0.5;}
  else if(m===1){o.dx=Math.sin(u)*s*0.4;o.al=o.ar=1.5+Math.sin(u*2)*0.25;o.lean=Math.sin(u)*0.14;}
  else if(m===2){const c=Math.abs(Math.sin(u*2));o.al=o.ar=0.9+c*1.1;o.bob=c*s*0.1;}
  else if(m===3){const k=Math.sin(u);o.kl=Math.max(0,k)*0.28;o.kr=Math.max(0,-k)*0.28;o.al=k>0?1.2:2.4;o.ar=k>0?2.4:1.2;o.lean=-k*0.08;}
  else if(m===4){let c=Math.cos(u);if(Math.abs(c)<0.25)c=c<0?-0.25:0.25;o.sx=c;o.al=o.ar=2.2;o.bob=Math.abs(Math.sin(u))*s*0.1;}
  else if(m===5){o.al=1.6+Math.sin(p);o.ar=1.6-Math.sin(p);o.lean=Math.sin(p)*0.18;o.dx=Math.sin(p)*s*0.12;}
  else if(m===6){const c=Math.cos(u*2);o.sy=1-0.12*Math.max(0,c);o.bob=Math.max(0,-c)*s*0.16;o.al=o.ar=c>0?0.5:2.8;}
  else{const a=i%2?1:-1;o.al=a>0?2.9:0.5;o.ar=a>0?0.5:2.9;o.lean=a*0.1+Math.sin(u*2)*0.03;o.bob=Math.abs(Math.sin(u*2))*s*0.05;}
  if(rk==='good')o.bob*=1.8;
  return o;
}
function squad(r,beat,mood,rk,inn,big){
  inn=inn===undefined?1:inn;
  const s=Math.min(r.h*0.24,r.w*0.2)*(big||1),fy=r.y+r.h*0.77;
  for(let i=0;i<3;i++){
    const d=dance(i,beat,rk,s),miss=rk==='miss';
    const form=Math.sin(beat*Math.PI/8+i*2.1)*r.w*0.05;
    const ex=(1-inn)*(i===0?-r.w*0.7:i===2?r.w*0.7:0),ey=(1-inn)*(i===1?r.h*0.4:0);
    person(r.x+r.w*(0.2+i*0.3)+(miss?0:form+d.dx)+ex,fy+ey,s,{
      bob:miss?0:d.bob,lean:miss?0:d.lean,sx:miss?1:d.sx,sy:miss?1:d.sy,kl:miss?0:d.kl,kr:miss?0:d.kr,
      k:'s'+i,al:miss?0.4:d.al,ar:miss?0.4:d.ar,pom:true,mood:miss?'sad':mood
    });
  }
}
function sceneBg(r,si,v){
  const m=cover('bg_'+si+'_'+(v?1:0),r.x,r.y,r.w,r.h,0.52),X=u=>m.ox+u*m.S,Y=q=>m.oy+q*m.S,S=m.S;
  if(v){
    if(si===1){
      g.fillStyle='rgba(255,225,150,'+(0.06+0.05*Math.sin(tt*3))+')';g.fillRect(X(0.7),Y(0.17),S*0.2,S*0.36);
    }else if(si===3){
      for(let i=0;i<0;i++){
        g.fillStyle='rgba(255,60,60,.85)';g.beginPath();g.arc(X(0.12+i*0.126),Y(0.47),S*0.013,0,TAU);g.fill();
      }
      g.fillStyle='rgba(255,0,0,'+(0.05+0.05*Math.sin(tt*8))+')';g.fillRect(r.x,r.y,r.w,r.h);
    }
    return;
  }
  if(si===1){
    for(let k=0;k<2;k++){
      const a=Math.sin(tt*0.8+k*2)*S*0.16,bx=X(0.3+k*0.4);
      g.fillStyle=k?'rgba(255,150,220,.12)':'rgba(150,200,255,.12)';
      g.beginPath();g.moveTo(bx-S*0.02,Y(0.08));g.lineTo(bx+S*0.02,Y(0.08));g.lineTo(bx+a+S*0.09,Y(0.66));g.lineTo(bx+a-S*0.09,Y(0.66));g.closePath();g.fill();
    }
  }else if(si===-2){
    [0.28,0.634,0.726].forEach((u,i)=>{
      for(let j=0;j<3;j++){
        const k=mod(tt*0.6+j*0.33+i*0.2,1);
        g.fillStyle='rgba(255,255,255,'+(0.4*(1-k))+')';
        g.beginPath();g.arc(X(u)+Math.sin(tt*2+j)*S*0.006,Y(0.53)-k*S*0.11,S*(0.012+k*0.014),0,TAU);g.fill();
      }
    });
  }else if(si===3){
    g.fillStyle='#fff';
    for(let i=0;i<24;i++){
      g.globalAlpha=0.35+0.35*Math.sin(tt*3+i);
      starPath(X(mod(i*0.0973,1)),Y(mod(i*0.0537,0.4)),S*0.004);g.fill();
    }
    g.globalAlpha=1;
  }else if(si===4){
    const FC=['#ffd23f','#ff6b8b','#4db5ff'];
    for(let i=0;i<3;i++){
      const ft=mod(tt*0.8+i*0.9,2.7);
      if(ft<1.4){
        const fx=X(0.25+i*0.25),fy=Y(0.24+(i%2)*0.07),rad=ft*S*0.075;
        g.strokeStyle=FC[i];g.fillStyle=FC[i];g.globalAlpha=1-ft/1.4;g.lineWidth=Math.max(2,S*0.003);
        for(let k=0;k<14;k++){
          const aa=k*TAU/14;
          g.beginPath();g.moveTo(fx+Math.cos(aa)*rad*0.55,fy+Math.sin(aa)*rad*0.55);g.lineTo(fx+Math.cos(aa)*rad,fy+Math.sin(aa)*rad);g.stroke();
          g.beginPath();g.arc(fx+Math.cos(aa)*rad*1.08,fy+Math.sin(aa)*rad*1.08,S*0.0035,0,TAU);g.fill();
        }
        g.globalAlpha=1;
      }
    }
  }
}
function heart(x,y,s,a){
  g.globalAlpha=clamp(a,0,1);spr('heart',x-s*1.3,y-s*1.5,s*2.6,s*2.6);g.globalAlpha=1;
}
function starPath(x,y,r){
  g.beginPath();
  for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*0.45:r;g[i?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q);}
  g.closePath();
}
function spawnStory(kind,x,y,n){
  const C=['#ffd23f','#ff6b8b','#4db5ff','#4cd9a0','#b987ff','#ffffff'];
  for(let i=0;i<n;i++){
    if(kind==='confetti')sps.push({k:'c',x:storyR.x+Math.random()*storyR.w,y:storyR.y-5,vx:(Math.random()-0.5)*60,vy:60+Math.random()*80,gr:60,t0:tt,life:1.6+Math.random()*0.8,col:C[i%6],sz:storyR.h*0.015+Math.random()*4,rot:Math.random()*TAU,vr:(Math.random()-0.5)*10});
    else if(kind==='burst'){const a=i/n*TAU,v=120+Math.random()*180;sps.push({k:'s',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,gr:200,t0:tt,life:0.8+Math.random()*0.3,col:C[i%6],sz:storyR.h*0.02+Math.random()*4,rot:0,vr:3});}
    else sps.push({k:'p',x:x+(Math.random()-0.5)*10,y:y+(Math.random()-0.5)*6,vx:(Math.random()-0.5)*80,vy:-40-Math.random()*60,gr:0,t0:tt,life:0.4+Math.random()*0.3,col:'#ffffff',sz:2+Math.random()*3,rot:0,vr:0});
  }
  if(sps.length>260)sps.splice(0,sps.length-260);
}
function drawStoryFx(){
  g.save();g.beginPath();g.rect(storyR.x,storyR.y,storyR.w,storyR.h);g.clip();
  for(let i=sps.length-1;i>=0;i--){
    const p=sps[i],a=tt-p.t0;
    if(a>p.life){sps.splice(i,1);continue;}
    const x=p.x+p.vx*a,y=p.y+p.vy*a+0.5*p.gr*a*a,k=a/p.life;
    g.globalAlpha=1-k*k;g.fillStyle=p.col;
    if(p.k==='c'){g.save();g.translate(x,y);g.rotate(p.rot+p.vr*a);g.fillRect(-p.sz,-p.sz*0.5,p.sz*2,p.sz);g.restore();}
    else if(p.k==='s'){const z=p.sz*(1-k*0.4)*1.2;spr('star',x-z,y-z,z*2,z*2);}
    else{g.beginPath();g.arc(x,y,Math.max(0.5,p.sz*(1-k)),0,TAU);g.fill();}
  }
  g.globalAlpha=1;g.restore();
}
