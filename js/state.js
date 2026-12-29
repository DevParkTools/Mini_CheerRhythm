const HP=[
{k:'h0',skin:'#ffd9b3',hair:'#3a2a1a',cloth:'#4aa3ff',pants:'#34495e'},
{k:'h1',skin:'#ffd9b3',hair:'#ff6fb1',cloth:'#ffd54a',pants:'#8e44ad',long:1},
{k:'h2',skin:'#f3c8a0',hair:'#2b2b2b',cloth:'#ffffff',pants:'#555555'},
{k:'h3',skin:'#ffd9b3',hair:'#6b4dff',cloth:'#dfe6ee',pants:'#9fb3c8'},
{k:'h4',skin:'#ffd9b3',hair:'#ff9f1a',cloth:'#e84393',pants:'#2d3561'}
];
const ACC=['bag','mic','','helmet','mega'];
const PKEY='beatSupporters.v1';
const IM={};
let artLeft=0;
for(const k in ART){
  const im=new Image(),wait=!k.startsWith('bg_')||k==='bg_4_0';
  if(wait){artLeft++;im.onload=im.onerror=()=>{artLeft--;};}
  im.src=ART[k];
  IM[k]=im;
}
const BTNC={'#ff8fb1':'pink','#74b9ff':'blue','#6fe0a8':'green','#ffd23f':'yellow'};
function spr(k,x,y,w,h){const im=IM[k];if(im)g.drawImage(im,x,y,w,h);}
let PRG={clear:[[0,0,0,0,0],[0,0,0,0,0],[0,0,0,0,0]],best:{},all:false,off:0,vol:0.8,seen:0,vib:1,talk:1};
function loadPrg(){
  try{const s=localStorage.getItem(PKEY);if(s)PRG=Object.assign(PRG,JSON.parse(s));}catch(e){}
}
function savePrg(){
  if(VS)return;
  try{localStorage.setItem(PKEY,JSON.stringify(PRG));}catch(e){}
}
const isDiffOpen=d=>PRG.all||d===0||PRG.clear[d-1].every(v=>v);
const isSongOpen=(d,i)=>PRG.all||i===0||!!PRG.clear[d][i-1];

let W=0,H=0,U=1,dpr=1,tt=0;
let storyR={x:0,y:0,w:0,h:0},playR={x:0,y:0,w:0,h:0},PS=1,PX=0,PY=0;
let S='title',G={df:0,si:0,page:0};
let btns=[],pops=[],cheat=0,toast={s:'',u:0};
const ptrs=new Map();
let DT=0.016,sps=[],fxs=[],rips=[],cmb={n:0,t:-9},cs={arr:[],i:0,t0:0,t00:0,sqv:0,kind:'in'},cam={z:1,fx:0.5,fy:0.5},pcam={z:1,fx:0.5,fy:0.5};
const ptrRib=new Map(),slideRib=new DPGfx.Ribbon(16);
let slideOf=null;
let ac=null,mg=null,nb=null,bus=null;
const SB=[],EV=[];

function layout(){
  dpr=DPQuality.ratio;
  W=window.innerWidth;H=window.innerHeight;
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  U=Math.min(W,H)/100;
  if(W>=H){storyR={x:0,y:0,w:W*0.42,h:H};playR={x:W*0.42,y:0,w:W*0.58,h:H};}
  else{storyR={x:0,y:0,w:W,h:H*0.34};playR={x:0,y:H*0.34,w:W,h:H*0.66};}
  PS=Math.min(playR.w/LW,playR.h/LH);
  PX=playR.x+(playR.w-LW*PS)/2;
  PY=playR.y+(playR.h-LH*PS)/2;
}
