function rr(x,y,w,h,r){
  g.beginPath();g.moveTo(x+r,y);
  g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);
  g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();
}
function txt(s,x,y,fs,col,al,wt){
  g.font=(wt||'700')+' '+Math.round(fs)+'px '+FONT;
  g.fillStyle=col||'#fff';g.textAlign=al||'center';g.textBaseline='middle';
  g.fillText(s,x,y);
}
function otxt(s,x,y,fs,col,oc,al){
  g.font='900 '+Math.round(fs)+'px '+FONT;
  g.textAlign=al||'center';g.textBaseline='middle';g.lineJoin='round';
  g.lineWidth=fs*0.18;g.strokeStyle=oc||'#2a1555';g.strokeText(s,x,y);
  g.fillStyle=col||'#fff';g.fillText(s,x,y);
}
function hot(x,y,w,h,fn){btns.push({x,y,w,h,fn});}
function button(x,y,w,h,label,fn,o){
  o=o||{};
  const ds=o.dis,im=IM['btn_'+(ds?'gray':BTNC[o.c1]||'pink')],cw=Math.min(h*0.5,w/2),q=im.width/6,ih=im.height;
  g.drawImage(im,0,0,q,ih,x,y,cw,h);
  g.drawImage(im,q,0,q*4,ih,x+cw-0.5,y,w-cw*2+1,h);
  g.drawImage(im,q*5,0,q,ih,x+w-cw,y,cw,h);
  const tx=o.left?x+h*0.4:x+w/2,al=o.left?'left':'center',fs=o.fs||h*0.4;
  if(!ds)txt(label,tx,y+h/2+fs*0.07,fs,'rgba(40,10,70,.45)',al,'800');
  txt(label,tx,y+h/2,fs,ds?'#9aa0b5':'#fff',al,'800');
  if(o.sub)txt(o.sub,x+w-h*0.4,y+h/2,fs*0.75,ds?'#9aa0b5':'#fff','right','700');
  if(!ds)hot(x,y,w,h,fn);
}
function cover(k,x,y,w,h,hz){
  const S=Math.max(w,h*1.1)*1.04,ox=x+(w-S)/2,oy=y+h*hz-S*hz-(S-S/1.04)*(0.5-hz);
  spr(k,ox,oy,S,S);
  return{ox,oy,S};
}
function bgGrad(c1,c2){
  cover('bg_1_0',0,0,W,H,0.5);
  const q=g.createLinearGradient(0,0,0,H);
  q.addColorStop(0,c1);q.addColorStop(1,c2);
  g.globalAlpha=0.8;g.fillStyle=q;g.fillRect(0,0,W,H);g.globalAlpha=1;
}
function oval(x,y,rx,ry,col){
  g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill();
}

function drop(x,y,r){
  g.fillStyle='#63c4ff';g.beginPath();g.moveTo(x,y-r*1.9);
  g.quadraticCurveTo(x+r*1.1,y-r*0.3,x+r,y);g.arc(x,y,r,0,Math.PI);
  g.quadraticCurveTo(x-r*1.1,y-r*0.3,x,y-r*1.9);g.fill();
  g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.arc(x-r*0.35,y,r*0.28,0,TAU);g.fill();
}
function limb(k,x,y,a,w,h,ax,ay,sx,sy){
  g.save();g.translate(x,y);g.rotate(a);g.scale(sx,sy);spr(k,-ax,-ay,w,h);g.restore();
}
