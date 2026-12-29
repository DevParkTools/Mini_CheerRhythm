DPQuality.onChange(layout);
DPSettings.setup({
  theme:{bg:'#fff0f6',text:'#2a1555',accent:'#ff5e8a',accentText:'#ffffff',line:'#2a1555',off:'#dcc3d4'},
  onChange(){if(mg)mg.gain.value=PRG.vol;savePrg();},
  onOpen:pause,
  rows:[
    {tab:'sound',type:'range',label:'음량',min:0,max:1,step:0.05,get:()=>PRG.vol,set:v=>{PRG.vol=v;}},
    {tab:'sound',type:'toggle',label:'시작 구호',hint:'노래 전에 "Are you ready?"를 말합니다',get:()=>!!PRG.talk,set:v=>{PRG.talk=v?1:0;}},
    DPGfx.row,
    {tab:'control',type:'range',label:'판정 오프셋',hint:'소리가 늦게 들리면 +, 빠르면 -',min:-300,max:300,step:10,format:v=>(v>0?'+':'')+v,get:()=>PRG.off,set:v=>{PRG.off=v;}},
    {tab:'control',type:'toggle',label:'진동',get:()=>!!PRG.vib,set:v=>{PRG.vib=v?1:0;}},
    {tab:'control',type:'note',label:'PC 키보드',hint:'하트 위에 마우스를 두고 Z 또는 X를 눌러도 됩니다'},
    {tab:'game',type:'button',label:'대전 그만두기',text:'나가기',danger:true,close:true,when:()=>!!VS,run:()=>mp.leave()}
  ]
});
