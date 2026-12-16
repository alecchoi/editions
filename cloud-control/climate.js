'use strict';
const $=q=>document.querySelector(q);
const canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false}),audio=$('button'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const stations=[...document.querySelectorAll('.station')],bars=Array.from({length:65},() => $('.wave').appendChild(document.createElement('i')));
let w,h,d,unit,progress=0,scene=0,px=0,py=0,mx=0,my=0,dirty=true,time=0,old=0;
const clamp=t=>Math.max(0,Math.min(1,t));
function smooth(t){const a=clamp(t);return a*a*(3-2*a)}
function resize(){
 w=innerWidth;h=innerHeight;d=Math.min(devicePixelRatio,2);
 canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
 unit=Math.max(9,Math.floor(Math.min(w/27,h/19)));dirty=true;
}
addEventListener('resize',resize);
addEventListener('scroll',()=>dirty=true,{passive:true});
addEventListener('pointermove',e=>{mx=e.clientX/w-.5;my=e.clientY/h-.5});
resize();
function rnd(i){let a=Math.sin(i*12.98+26.12)*43758.5;return a-Math.floor(a)}
function rect(x,y,a,b){ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(a),Math.ceil(b))}
const green=[117,204,248],pink=[255,250,231],blue=[187,178,255],gold=[255,232,79],red=[255,141,111];
function mix(x,y,z,t,u){
 return 'rgb('+x.map((a,i)=>Math.round(a*(1-t)+y[i]*(t-u)+z[i]*u)).join(',')+')';
}
const mask=[
'         XXXXXXX         ',
'       XX       XX       ',
'      X           X      ',
'     X             X     ',
'    XX              X    ',
'  XX                 XX  ',
' X      XX    XX       X ',
'X       XX    XX        X',
'X       XX    XX        X',
'X                       X',
'X     X          X      X',
' X     XX      XX      X ',
'  XX     XXXXXX      XX  ',
'   X                 X   ',
'    XXXXXXXXXXXXXXXXX    '];
function face(x,y,size,fill){
 let dx=Math.round(x-size*12.5),dy=Math.round(y-size*7);
 for(let j=0;j<mask.length;j++){
  const line=mask[j],a=line.indexOf('X'),b=line.lastIndexOf('X');
  ctx.fillStyle=fill;rect(dx+a*size,dy+j*size,(b-a+1)*size,size);
  ctx.fillStyle='#10100f';
  for(let i=a;i<=b;i++){
   if(line[i]==='X'&&!(j>=6&&j<=8&&i>=8&&i<=15&&(time%5>4.82||scene===2)&&j!==8))rect(dx+i*size,dy+j*size,size,size);
  }
 }
}
function cloud(x,y,m,seed,fill){
 const cols=Math.floor(10+rnd(seed+5)*18);
 ctx.fillStyle=fill;
 for(let i=0;i<cols;i++){
  const bump=Math.round(1.7*Math.sin((i+seed)*.52)+2.5*Math.sin(i/cols*Math.PI)+2.1);
  const rows=Math.max(1,Math.min(i+1,cols-i,bump));
  rect(x+m*i,y-m*rows,m,rows*m);
  if(i>2&&i<cols-2&&rnd(seed*10+i)>.91)rect(x+m*(i-1),y+m,m*2,m*.65);
 }
}
function draw(){
 const t=smooth((progress-.1)/.32),u=smooth((progress-.61)/.32);
 const paper=mix(green,pink,gold,t,u),ink=mix(pink,blue,red,t,u);
 ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);
 const v=unit;
 const gap=Math.min(Math.abs(progress-.25),Math.abs(progress-.75));
 const pass=1-smooth((gap-.01)/.16);
 if(!reduce.matches&&pass>.005){
  const n=Math.max(2,Math.round(v*.25)),r=Math.floor(2*Math.min(w,h)*pass/n)/4;
  const sunX=Math.round(w*(.5+.11*Math.sin(time*.4)));
  const sunY=(.5-(progress<.5?progress-.25:progress-.75)*5.5)*h;
  ctx.fillStyle=progress<.5?'#fff567':'#ffb9ff';
  for(let j=0;j<r*2;j++){
   let l=Math.round(Math.sqrt(Math.max(0,r*r-(j-r)*(j-r))));
   rect(sunX-n*l,sunY+n*(j-r),n*l*2,n);
  }
 }
 for(let i=0;i<(w<h?17:14);i++){
  const m=Math.max(5,Math.round(v*(.3+rnd(i*3)*.65)));
  const x=(rnd(i)*2.1*w+(time*v*(.1+rnd(i)*.27)+mx*v*3)*m/v*1.6)%(w*2.1)-w*.76;
  const y=((rnd(i+77)*1.6+progress*(2.15+m/v))*h)%(h*1.6)-.2*h+my*m*1.4;
  cloud(x,y,m,60+i,ink);
 }
 for(let i=0;i<15;i++){
  const x=(rnd(i+200)*w+time*v*.6)%w,y=((rnd(i+90)+progress*2.7)*h)%h;
  ctx.fillStyle=ink;rect(x,y,v*1.35,v*.62);
 }
 const span=reduce.matches?0:progress*2-scene,mob=w<=h;
 const centerX=mob?([.5,.63,.38][scene]):[.5,.82,.22][scene];
 const centerY=mob?[.58,.24,.25][scene]:[.59,.41,.25][scene];
 const ease=reduce.matches?0:smooth(pass);
 const regular=Math.max(3,Math.floor(Math.min(mob?w*.56:w*.24,h*.36)/25));
 const scale=Math.round(regular*(1-ease)+Math.min(w,h)*.024*ease);
 const fx=(centerX*(1-ease)+(.5-.18*Math.sin(progress*Math.PI*4))*ease)*w+Math.sin(time*.6)*v*.38+px*v*.68;
 const fy=((centerY-span*.35)*(1-ease)+.51*ease)*h+Math.cos(time*1.25)*v*.38+py*v*.68;
 if(scene===0){
   const radius=Math.min(w*.26,h*.205)
   ctx.save();ctx.translate(w*.5,h*(.56-span*.45))
   ctx.rotate(time*.12)
   ctx.fillStyle='#ffcc27'
   ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill()
   for(let j=0;j<20;j++){
    ctx.rotate(Math.PI/10)
    ctx.fillRect(-3,radius*1.08,6,radius*.14)
   }
   ctx.restore()
 }
 face(fx,fy,scale,ink);
 if(scene===1&&Math.abs(span)<.4){
  ctx.fillStyle='#10100f';
  for(let i=0;i<10;i++){
   const k=(time*.76+i*.73)%1;
   if(k>.84)continue;
   rect(fx+(rnd(i+66)-.5)*scale*20,fy+scale*(9+k*9),scale*.45,scale*1.2);
  }
 }
}
let lastScene=-1;
function frame(now){
 requestAnimationFrame(frame);
 if((reduce.matches&&!dirty)||now-old<30)return;
 const dt=Math.min(.09,(now-old)*.001);old=now;
 if(!reduce.matches){time+=dt;px+=(mx-px)*.08;py+=(my-py)*.08}
 progress=clamp(scrollY/(document.documentElement.scrollHeight-h));
 scene=Math.round(progress*2);
 if(lastScene!==scene){
  lastScene=scene;
  stations.forEach((s,i)=>s.setAttribute('aria-hidden',scene!==i));
  $('.credits span').textContent=['Soft air','Sugar Static','Soft Landing'][scene];
 }
 const local=progress*2-scene,slide=reduce.matches?0:local;
 const current=stations[scene];
 current.querySelectorAll('h1 span,h2 span').forEach((el,i)=>{
  el.style.transform='translate3d('+(slide*slide*150*(i===0?-1:1))+'vw,0,0)';
 });
 current.style.transform='translate3d(0,'+(-slide*100)+'vh,0)';
 current.style.opacity=1-smooth((Math.abs(slide)-.12)/.185);
 $('.frequency').textContent=(88.6+progress*19.2).toFixed(1);
 bars.forEach((b,i)=>b.style.height=(9+(34+53*Math.sin(i*.22+progress*32)**2)*Math.sin(i*.76+time*(playing?8:1.6))**2)+'%');
 draw();dirty=false;
}
let context,master,timer,playing=false,beat=0,nextTick=0;
function note(when,key,duration,level,kind='sine',drop=false){
 let a=context.createOscillator(),v=context.createGain();
 a.type=kind;a.frequency.value=440*2**((key-69)/12);
 if(drop)a.frequency.exponentialRampToValueAtTime(45,when+.08);
 v.gain.setValueAtTime(.0001,when);
 v.gain.exponentialRampToValueAtTime(level,when+.009);
 v.gain.exponentialRampToValueAtTime(.0001,when+duration);
 a.connect(v);v.connect(master);a.start(when);a.stop(when+duration+.01);
}
function tick(){
 if(nextTick<context.currentTime)nextTick=context.currentTime+.04;
 while(nextTick<context.currentTime+.18){
  const base=[50,45,47,43][Math.floor(beat/16)%4],t=nextTick;
  if(beat%4===0)note(t,52,.24,.22,'sine',true);
  if(beat%8===2)note(t,base-12,.52,.19,'triangle');
  if(beat%16===0)for(let k of [0,7,14,16])note(t,base+k,2.4,.046);
  if(beat%2===0||rnd(beat)>.64){
   const key=base+12+[0,2,7,9,12,14,19][Math.floor(rnd(beat+scene*12)*7)];
   note(t,key,.56,.091,scene===1?'triangle':'sine');
   note(t+.23,key+12,.37,.025);
  }
  if(scene===1&&beat%2===1)note(t,99,.047,.018,'square');
  nextTick+=15/(120+progress*22);beat++;
 }
}
audio.addEventListener('click',async()=>{
 if(!playing){ try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch {} }
 if(!context){
  context=new (window.AudioContext || window.webkitAudioContext)();
  master=context.createGain();master.gain.value=0;master.connect(context.destination);
 }
 if(context.state!=='running')await context.resume();
 playing=!playing;
 audio.setAttribute('aria-pressed',playing);
 audio.querySelector('span').textContent=playing?'Mute sound':'Play sound';
 master.gain.setTargetAtTime(playing ? 1.65 : 0,context.currentTime,.042);
 if(playing){beat=0;nextTick=context.currentTime+.02;tick();timer=setInterval(tick,55)}
 else clearInterval(timer);
});
document.addEventListener('visibilitychange',()=>{
 if(!context||!playing)return;
 if(document.hidden)context.suspend();else context.resume();
});
requestAnimationFrame(frame);
