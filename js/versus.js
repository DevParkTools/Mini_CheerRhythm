const VS_JAM=['오늘 날씨 좋네요','혹시 배고프세요?','아 맞다 숙제','저기 새 지나가요'];
let VS=null,vsRun=0,vsJamT=0,vsJamI=0;
function vsCombo(j){
  if(j===0){vsRun=0;return;}
  vsRun++;
  if(vsRun%20===0&&VS.live){VS.attack(1,'jam');mp.toast('상대 고백에 끼어들었다!');}
}
function vsDrawJam(){
  if(vsJamT<=tt)return;
  const s=playR.w*0.62,h=Math.min(playR.h*0.2,20*U),x=playR.x+playR.w/2-s/2+Math.sin(tt*5)*U*3,y=playR.y+playR.h*0.4+Math.cos(tt*4)*U*3;
  g.globalAlpha=clamp((vsJamT-tt)*2,0,0.93);
  rr(x,y,s,h,h*0.3);g.fillStyle='#fff';g.fill();g.lineWidth=U;g.strokeStyle='#2a1555';g.stroke();
  txt(VS_JAM[vsJamI],x+s/2,y+h/2,Math.min(h*0.4,s*0.1),'#2a1555','center','900');
  g.globalAlpha=1;
}

let vsQuitAt=0;
function vsQuit(){
  const n=Date.now();
  if(n-vsQuitAt<2500){mp.leave();return;}
  vsQuitAt=n;
  mp.toast('한 번 더 누르면 대전을 그만둡니다');
}

const mp=DPMulti.setup({
  game:'Mini_CheerRhythm',version:1,title:'응원단 대결',desc:'같은 노래로 점수를 겨룹니다. 20콤보마다 상대 화면에 딴소리 말풍선을 띄웁니다.',
  rule:'score',time:82,aiScore:[16000,30000,48000],aiStep:50,attackEvery:0,attackText:'상대 응원단이 끼어들었다!',hudTop:44,
  theme:{accent:'#ff5e8a',accentInk:'#ffffff',bg:'#fff0f6',ink:'#2a1555',line:'#2a1555'},
  onPrepare(m){
    if(ac&&bus)bus.disconnect();
    if(VS&&ac)ac.resume();
    VS=m;vsRun=0;vsJamT=0;
    G.si=Math.floor(m.rand()*4);G.df=0;
    S='versus';
  },
  onStart(){startPlay();},
  getScore:()=>G.score||0,
  onRival(r,m){if(m.mode==='ai'&&m.rand&&Math.floor(r.score/9000)>(m.jam||0)){m.jam=Math.floor(r.score/9000);vsJam();mp.toast('상대 응원단이 끼어들었다!');}},
  onAttack:vsJam,
  onEnd(){G.over=true;G.ei=(G.ev||[]).length;if(bus)bus.gain.setTargetAtTime(0,ac.currentTime,0.1);},
  onExit(){VS=null;G.over=true;if(bus)bus.disconnect();S='title';}
});
function vsJam(){vsJamI=Math.floor(Math.random()*VS_JAM.length);vsJamT=tt+2.6;}
function drawVersusWait(){
  bgGrad('#2b1160','#a53c8f');
  otxt((G.si+1)+'. '+SONGS[G.si].t,W/2,H*0.72,Math.min(6*U,W*0.07),'#ffd23f');
  txt('하트를 박자에 맞춰 터치하세요',W/2,H*0.82,Math.min(4*U,W*0.045),'#fff','center','800');
}
DPRotate.button({css:'right:12px;bottom:12px',when:()=>(S==='title'||S==='settings')&&!mp.busy});
