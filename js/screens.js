function drawTitle(){
  sceneBg({x:0,y:0,w:W,h:H},4,0);
  g.fillStyle='rgba(30,8,60,.05)';g.fillRect(0,0,W,H);
  g.globalAlpha=0.45;
  for(let i=0;i<14;i++){const z=(3+i%4)*U;spr('note',mod(i*137.5+tt*20*(1+i%3),W+60)-30,mod(i*89+Math.sin(tt+i)*20,H),z,z);}
  g.globalAlpha=1;
  const hs=Math.min(H*0.4,W*0.62);squad({x:0,y:H*0.09,w:W,h:H*0.8},tt*2,'happy','',1,1.35);person(W/2,H*0.78,hs,Object.assign({bob:Math.abs(Math.sin(tt*12))*hs*0.03,al:2.7+Math.sin(tt*18)*0.2,ar:2.7-Math.sin(tt*18)*0.2,mood:'worried',acc:'bag'},HP[0]));
  const fs=Math.min(W*0.12,H*0.14);
  const lw=Math.min(W*0.96,fs*8),lh=lw*0.3125;
  spr('logo',(W-lw)/2,H*0.22-lh/2+Math.sin(tt*2)*U*0.8,lw,lh);
  if(H>W)otxt('떨리는 고백, 박자로 밀어 드립니다',W/2,H*0.22+lh*0.6,Math.min(fs*0.3,W*0.05),'#fff');
  const sw=Math.min(44*U,W*(W>H?0.3:0.44)),sg=2*U;button(W/2-sw-sg/2,H*0.8,sw,sw*0.28,'출동하기',()=>{S='diff';},{c1:'#ff8fb1',c2:'#e8374a'});button(W/2+sg/2,H*0.8,sw,sw*0.28,'응원 대결',()=>mp.open(),{c1:'#ffd23f',c2:'#ff9f1a'});
  button(2*U,H-9*U,18*U,7*U,'설정',()=>{S='settings';},{c1:'#74b9ff',c2:'#4a69bd'});
  button(21*U,H-9*U,18*U,7*U,'도움말',()=>{G.hp=0;G.afterHow='title';S='howto';},{c1:'#6fe0a8',c2:'#2fb67c'});
  hot(W-10*U,H-10*U,10*U,10*U,()=>{
    cheat++;
    if(cheat>=5){PRG.all=true;savePrg();toast={s:'모든 난이도·곡 해금!',u:tt+2};cheat=0;}
  });
}
function drawDiff(){
  bgGrad('#2b1160','#a53c8f');
  otxt('난이도 선택',W/2,H*0.12,Math.min(8*U,W*0.09),'#fff');
  const bw=Math.min(W*0.84,90*U),bh=Math.min(H*0.16,14*U),gap=bh*0.25,x=(W-bw)/2,y0=H*0.5-(3*bh+2*gap)/2+H*0.03;
  const CC=[['#6fe0a8','#2fb67c'],['#ffd23f','#ff9f1a'],['#ff8fb1','#e8335f']];
  for(let d=0;d<3;d++){
    const open=isDiffOpen(d),n=PRG.clear[d].filter(v=>v).length;
    button(x,y0+d*(bh+gap),bw,bh,DIFFS[d]+'  '+'★'.repeat(d+1),()=>{G.df=d;S='songs';},{dis:!open,sub:open?n+'/5':'잠김',c1:CC[d][0],c2:CC[d][1],left:true});
  }
  if(!isDiffOpen(1)||!isDiffOpen(2))txt('이전 난이도의 고백 5건을 모두 성공하면 열려요',W/2,y0+3*bh+2*gap+bh*0.5,Math.min(3*U,W*0.04),'#ffe9f3');
  button(2*U,2*U,18*U,7*U,'뒤로',()=>{S='title';},{c1:'#74b9ff',c2:'#4a69bd'});
}
function drawSongs(){
  bgGrad('#2b1160','#a53c8f');
  otxt(DIFFS[G.df]+' - 의뢰 목록',W/2,H*0.1,Math.min(7*U,W*0.08),'#fff');
  const bw=Math.min(W*0.86,100*U),bh=Math.min(H*0.12,12*U),gap=bh*0.2,x=(W-bw)/2,y0=H*0.19;
  for(let i=0;i<5;i++){
    const open=isSongOpen(G.df,i),b=PRG.best[G.df+'-'+i];
    button(x,y0+i*(bh+gap),bw,bh,(i+1)+'. '+SONGS[i].t+(i===4?' ★':''),()=>openSong(i),{dis:!open,left:true,sub:open?(b?b.rank:(i===4?'마지막 의뢰':'')):'잠김',fs:bh*0.38});
  }
  button(2*U,2*U,18*U,7*U,'뒤로',()=>{S='diff';},{c1:'#74b9ff',c2:'#4a69bd'});
}
function drawResult(){
  bgGrad('#2b1160','#a53c8f');
  otxt(G.clear?'STAGE CLEAR!':'STAGE FAILED',W/2,H*0.09,Math.min(W*0.09,8*U),G.clear?'#ffd23f':'#ff7675');
  txt((G.si+1)+'. '+SONGS[G.si].t+'  ['+DIFFS[G.df]+']',W/2,H*0.17,3.4*U,'#fff');
  const rc=G.clear?{S:'#ffd23f',A:'#ff8fb1',B:'#74b9ff',C:'#7bed9f',D:'#b2bec3'}[G.rank]:'#b2bec3';
  const rs=Math.min(H*0.27,34*U)*(1+0.03*Math.sin(tt*3));
  if(G.clear)spr('rank_'+G.rank,W/2-rs/2,H*0.31-rs/2,rs,rs);
  else otxt('-',W/2,H*0.31,Math.min(H*0.18,20*U),rc);
  txt('SCORE  '+G.score,W/2,H*0.45,5*U,'#fff','center','800');
  txt('300 × '+G.n3+'   100 × '+G.n1+'   50 × '+G.n5+'   MISS × '+G.n0,W/2,H*0.52,3.2*U,'#ffe9f3');
  txt('최대 콤보 '+G.maxCombo+'   정확도 '+(G.acc*100).toFixed(1)+'%',W/2,H*0.57,3.2*U,'#ffe9f3');
  if(G.clear&&G.fc){
    g.save();g.translate(W/2+Math.min(H*0.18,20*U)*0.55,H*0.3);g.rotate(-0.15);
    otxt(G.pf?'PERFECT!':'FULL COMBO!',0,0,Math.min(4.6*U,W*0.06)*(1+0.06*Math.sin(tt*6)),'#ffd23f','#2a1555','left');
    g.restore();
  }
  if(G.clear&&G.newBest)txt('NEW BEST!',W/2,H*0.62,3.6*U,'#ffd23f','center','900');
  if(G.clear&&G.si===4&&G.df<2)txt('다음 난이도가 해금되었어요!',W/2,H*0.66,3.4*U,'#7bed9f','center','800');
  const list=[];
  if(G.clear)list.push([G.si<4?'다음 의뢰':'엔딩 보기',()=>{if(G.si<4)openSong(G.si+1);else S='finale';},['#6fe0a8','#2fb67c']]);
  list.push(['다시 도전',()=>startPlay(),['#ffd23f','#ff9f1a']]);
  list.push(['의뢰 목록',()=>{S='songs';},['#74b9ff','#4a69bd']]);
  if(W>H){
    const bw=W*0.26,bh=Math.min(H*0.13,10*U),gap=W*0.02,tot=list.length*bw+(list.length-1)*gap;
    list.forEach((b,i)=>button((W-tot)/2+i*(bw+gap),H*0.76,bw,bh,b[0],b[1],{c1:b[2][0],c2:b[2][1]}));
  }else{
    const bw=W*0.8,bh=Math.min(H*0.075,12*U);
    list.forEach((b,i)=>button((W-bw)/2,H*0.7+i*bh*1.25,bw,bh,b[0],b[1],{c1:b[2][0],c2:b[2][1]}));
  }
}
function drawFinale(){
  const r={x:0,y:0,w:W,h:H};
  g.save();sceneBg(r,4);g.restore();
  const s=Math.min(H*0.3,W*0.17);
  for(let i=0;i<5;i++){
    const ph=tt*2*Math.PI+i;
    person(W*(0.14+i*0.18),H*0.68,s,Object.assign({bob:Math.abs(Math.sin(ph/2))*s*0.08,al:2.2+Math.sin(ph)*0.5,ar:2.2+Math.cos(ph)*0.5,mood:'happy',acc:ACC[i]},HP[i]));
  }
  squad({x:0,y:H*0.35,w:W,h:H*0.65},tt*2,'happy','good');
  otxt('전원 고백 성공!',W/2,H*0.14,Math.min(W*0.1,10*U),'#ffd23f');
  txt('청첩장 다섯 장이 도착했습니다',W/2,H*0.25,Math.min(4.4*U,W*0.05),'#fff','center','800');
  if(mod(tt,1.2)<0.8)txt('화면을 터치하면 타이틀로',W/2,H*0.94,3.4*U,'#fff','center','800');
}

function drawHowto(){
  bgGrad('#2b1160','#a53c8f');
  const P=[
    ['하트를 박자에 맞춰 터치!','바깥 링이 하트에 겹치는 순간 누르면 용기가 차올라요.'],
    ['떨리는 손은 누른 채 따라가요','구슬을 따라 손가락(마우스)을 끝까지 끌어 주세요.'],
    ['고백 룰렛은 빙글빙글 돌려요','화면 가운데에서 누른 채 원을 그리며 돌리면 돼요.'],
    ['용기 게이지를 지키세요!','놓치면 용기가 줄어요. 0이 되면 날씨 얘기만 하다 끝나요.']
  ];
  const p=Math.min(G.hp,3),cx=W/2,cy=H*0.38,sz=Math.min(W*0.6,H*0.3);
  otxt('플레이 방법',W/2,H*0.1,Math.min(7*U,W*0.08),'#fff');
  g.save();
  if(p===0){
    const R=sz*0.22,k=mod(tt,1.4)/1.4;
    g.save();g.translate(cx,cy);circleBody(R,'#ff6b8b',1,false);g.restore();
    g.beginPath();g.arc(cx,cy,R*(1+2.4*(1-k)),0,TAU);g.lineWidth=4;g.strokeStyle='#fff';g.stroke();
    if(k>0.9){g.beginPath();g.arc(cx,cy,R*1.5,0,TAU);g.strokeStyle='#ffe66d';g.stroke();otxt('300',cx,cy-R*1.9,R*0.7,'#ffe66d');}
  }else if(p===1){
    const R=sz*0.16,ax=cx-sz*0.7,ay=cy+sz*0.2,bx=cx+sz*0.7,by=cy-sz*0.2,qx=cx,qy=cy-sz*0.7,t=mod(tt*0.5,1);
    g.lineCap='round';g.beginPath();g.moveTo(ax,ay);g.quadraticCurveTo(qx,qy,bx,by);
    g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=R*2+6;g.stroke();
    g.strokeStyle='rgba(20,15,50,.78)';g.lineWidth=R*2-4;g.stroke();
    const mx=(1-t)*(1-t)*ax+2*t*(1-t)*qx+t*t*bx,my=(1-t)*(1-t)*ay+2*t*(1-t)*qy+t*t*by;
    spr('ball_3',mx-R*0.94,my-R*0.94,R*1.88,R*1.88);
    g.beginPath();g.arc(mx,my,R*2.1,0,TAU);g.lineWidth=3;g.strokeStyle='rgba(255,255,255,.7)';g.stroke();
  }else if(p===2){
    const rad=sz*0.7;
    g.save();g.translate(cx,cy);g.rotate(tt*5);spr('spinner',-rad*1.04,-rad*1.04,rad*2.08,rad*2.08);g.restore();
    g.beginPath();g.arc(cx,cy,rad+10,-Math.PI/2,-Math.PI/2+TAU*mod(tt*0.4,1));g.lineWidth=8;g.strokeStyle='#ffd23f';g.stroke();
  }else{
    const bw=sz*1.6,bh=sz*0.18,bx=cx-bw/2,by=cy-bh/2,v=50+40*Math.sin(tt*1.6);
    rr(bx,by,bw,bh,bh/2);g.fillStyle='rgba(0,0,0,.5)';g.fill();
    g.save();rr(bx,by,bw,bh,bh/2);g.clip();
    g.fillStyle=v<33?'#e74c3c':v<66?'#f1c40f':'#2ecc71';g.fillRect(bx,by,bw*v/100,bh);
    g.restore();
    rr(bx,by,bw,bh,bh/2);g.lineWidth=3;g.strokeStyle='#fff';g.stroke();
    txt('용기 게이지',bx+bh*0.3,by-bh*0.8,bh*0.8,'#fff','left','800');
  }
  g.restore();
  const fs=Math.min(5*U,W*0.06);
  txt(P[p][0],W/2,H*0.68,fs,'#ffd23f','center','900');
  g.font='700 '+Math.round(fs*0.7)+'px '+FONT;
  wrap(P[p][1],W*0.86).forEach((l,i)=>txt(l,W/2,H*0.76+i*fs*0.95,fs*0.7,'#fff','center','700'));
  txt((p+1)+' / 4',W/2,H*0.9,3*U,'#ffe9f3');
  if(mod(tt,1.2)<0.8)txt(p<3?'터치해서 다음':'터치해서 시작',W/2,H*0.95,3.2*U,'#fff','center','800');
}
function drawSettings(){
  bgGrad('#2b1160','#a53c8f');
  otxt('설정',W/2,H*0.12,Math.min(8*U,W*0.09),'#fff');
  const cw=Math.min(W*0.92,100*U),x0=(W-cw)/2,rh=Math.min(H*0.12,12*U),vw=cw*0.26;
  const row=(y,label,val,dec,inc)=>{
    txt(label,x0,y+rh/2,rh*0.36,'#fff','left','800');
    const px=x0+cw-rh;
    button(px,y,rh,rh,'+',inc,{fs:rh*0.6});
    txt(val,px-vw/2,y+rh/2,rh*0.4,'#ffd23f','center','900');
    button(px-vw-rh,y,rh,rh,'-',dec,{fs:rh*0.6,c1:'#74b9ff',c2:'#4a69bd'});
  };
  row(H*0.28,'판정 오프셋',(PRG.off>0?'+':'')+PRG.off+'ms',()=>{PRG.off=Math.max(-300,PRG.off-10);savePrg();},()=>{PRG.off=Math.min(300,PRG.off+10);savePrg();});
  txt('소리가 늦게 들리면 +, 빠르면 -',W/2,H*0.28+rh*1.35,Math.min(3*U,W*0.04),'#ffe9f3');
  row(H*0.28+rh*2.4,'볼륨',Math.round(PRG.vol*100)+'%',()=>{PRG.vol=Math.max(0,Math.round((PRG.vol-0.1)*10)/10);if(mg)mg.gain.value=PRG.vol;savePrg();},()=>{PRG.vol=Math.min(1,Math.round((PRG.vol+0.1)*10)/10);if(mg)mg.gain.value=PRG.vol;savePrg();});
  button(2*U,2*U,18*U,7*U,'뒤로',()=>{S='title';},{c1:'#74b9ff',c2:'#4a69bd'});
}
