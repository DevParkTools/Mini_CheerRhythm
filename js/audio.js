function initAudio(){
  if(ac)return;
  ac=new (window.AudioContext||window.webkitAudioContext)();
  const cp=ac.createDynamicsCompressor();
  mg=ac.createGain();mg.gain.value=PRG.vol;
  mg.connect(cp);cp.connect(ac.destination);
  nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
  const d=nb.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
}
function tone(type,f,t,dur,vol,lp,att,rel){
  const o=ac.createOscillator(),fl=ac.createBiquadFilter(),gn=ac.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);
  fl.type='lowpass';fl.frequency.value=lp;
  const hold=t+Math.max(att,dur-rel);
  gn.gain.setValueAtTime(0.0001,t);
  gn.gain.linearRampToValueAtTime(vol,t+att);
  gn.gain.setValueAtTime(vol,hold);
  gn.gain.linearRampToValueAtTime(0.0001,hold+rel);
  o.connect(fl);fl.connect(gn);gn.connect(bus);
  o.start(t);o.stop(hold+rel+0.03);
  return o;
}
function noise(t,dur,ft,fq,v){
  const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),gn=ac.createGain();
  s.buffer=nb;fl.type=ft;fl.frequency.value=fq;
  gn.gain.setValueAtTime(v,t);gn.gain.exponentialRampToValueAtTime(0.001,t+dur);
  s.connect(fl);fl.connect(gn);gn.connect(bus);
  s.start(t);s.stop(t+dur+0.02);
}
function riser(t,dur){
  const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),gn=ac.createGain();
  s.buffer=nb;s.loop=true;fl.type='bandpass';fl.Q.value=2;
  fl.frequency.setValueAtTime(400,t);fl.frequency.exponentialRampToValueAtTime(7000,t+dur);
  gn.gain.setValueAtTime(0.0001,t);gn.gain.linearRampToValueAtTime(0.3,t+dur);gn.gain.linearRampToValueAtTime(0.0001,t+dur+0.05);
  s.connect(fl);fl.connect(gn);gn.connect(bus);s.start(t);s.stop(t+dur+0.1);
}
function fanfare(fc){
  const t=ac.currentTime+0.1,n=fc?[0,4,7,12,16,19,24]:[0,4,7,12];
  n.forEach((k,i)=>tone('triangle',mtof(72+k),t+i*0.09,0.5,0.18,5000,0.005,0.3));
}
function kick(t,v){
  const o=ac.createOscillator(),gn=ac.createGain();
  o.type='sine';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+0.12);
  gn.gain.setValueAtTime(0.9*v,t);gn.gain.exponentialRampToValueAtTime(0.001,t+0.26);
  o.connect(gn);gn.connect(bus);o.start(t);o.stop(t+0.28);
}
function snare(t,v){
  noise(t,0.17,'highpass',1600,0.5*v);
  const o=ac.createOscillator(),gn=ac.createGain();
  o.type='triangle';o.frequency.setValueAtTime(220,t);o.frequency.exponentialRampToValueAtTime(110,t+0.08);
  gn.gain.setValueAtTime(0.35*v,t);gn.gain.exponentialRampToValueAtTime(0.001,t+0.1);
  o.connect(gn);gn.connect(bus);o.start(t);o.stop(t+0.12);
}
function hat(t,v){noise(t,0.045,'highpass',8000,0.22*v);}
function lead(t,m,dur,glide,s){
  const f=mtof(m),o=tone(s.lead,f,t,dur,0.16,s.lp,0.01,0.07);
  if(glide)o.frequency.exponentialRampToValueAtTime(mtof(glide),t+dur*0.92);
  else if(dur>0.55){
    const l=ac.createOscillator(),lg=ac.createGain();
    l.frequency.value=5.5;lg.gain.value=f*0.012;
    l.connect(lg);lg.connect(o.frequency);
    l.start(t+0.15);l.stop(t+dur+0.1);
  }
}
function playEv(e,T0,s){
  const t=T0+e.t;
  if(e.k==='kick')kick(t,e.a);
  else if(e.k==='snare')snare(t,e.a);
  else if(e.k==='hat')hat(t,e.a);
  else if(e.k==='crash')noise(t,1.6,'highpass',4000,0.3);
  else if(e.k==='bass')tone('sawtooth',mtof(e.a),t,e.b,e.c,500,0.005,0.05);
  else if(e.k==='pad')e.a.forEach(m=>tone('triangle',mtof(m),t,e.b,e.c,1800,0.05,0.2));
  else if(e.k==='stab')e.a.forEach(m=>tone('sawtooth',mtof(m),t,e.b,e.c,2400,0.005,0.06));
  else if(e.k==='lead')lead(t,e.a,e.b,e.c,s);
  else if(e.k==='lead2')tone('triangle',mtof(e.a),t,e.b,0.07,3500,0.01,0.07);
  else if(e.k==='riser')riser(t,e.a);
}
function sfxHit(j){
  const t=ac.currentTime;
  tone('triangle',j===300?1046:j===100?784:587,t,0.09,0.22,6000,0.002,0.06);
  noise(t,0.03,'highpass',5000,0.12);
}
function vib(ms){if(PRG.vib&&navigator.vibrate)navigator.vibrate(ms);}
function sfxMiss(){tone('sawtooth',140,ac.currentTime,0.18,0.18,400,0.005,0.12);}
function sfxTick(){tone('sine',1568,ac.currentTime,0.05,0.1,6000,0.002,0.03);}
function sfxBeep(t,f,d){tone('square',f,t,d,0.18,4000,0.005,0.05);}
function speak(txt){
  if(!('speechSynthesis' in window)||!PRG.talk||PRG.vol<=0)return;
  const u=new SpeechSynthesisUtterance(txt);
  u.lang='en-US';u.rate=0.95;u.pitch=1.2;u.volume=PRG.vol;
  speechSynthesis.cancel();speechSynthesis.speak(u);
}
function pump(){
  if(S!=='play'||!G.ev||G.paused||G.ei>=G.ev.length)return;
  const lim=ac.currentTime+0.35;
  while(G.ei<G.ev.length&&G.T0+G.ev[G.ei].t<lim){playEv(G.ev[G.ei],G.T0,G.s);G.ei++;}
}
setInterval(pump,25);
