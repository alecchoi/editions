const $=q=>document.querySelector(q), canvas=$('canvas'), ctx=canvas.getContext('2d')
let seed=2126
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const clamp=v=>Math.min(1,Math.max(0,v)), ease=v=>(1-Math.cos(Math.PI*clamp(v)))/2
const sin=Math.sin,cos=Math.cos,pi=Math.PI,TAU=2*pi
const ink=[[47,0,20],[88,3,33],[149,9,47],[214,38,78],[240,97,125],[255,172,184],[255,231,214]]
function etch(name){
 const paper=document.createElement('canvas'), w=paper.width=310,h=paper.height=650, c=paper.getContext('2d')
 const im=c.createImageData(w,h), data=im.data
 const curve=rand()-.5, lean=rand()*2-1, tint=rand()*.16-.1
 for(let y=0;y<h;y++){
  const t=1-y/h, center=w*.5+curve*w*.38*sin(t*4.4), width=w*.34*Math.pow(sin(pi*Math.pow(t,1.44)),.55)*(1+.025*sin(16*t+name))
  const fold=sin(t*3+name)*.19
  for(let x=Math.floor(center-width);x<center+width;x++){
   const u=(x-center)/width, dist=Math.abs(u), v=u*(.68+.3*t)+sin(4*t+u)*.045+fold*.3
   const vein=sin(v*152+sin(v*80+t*5)*.8+name)*.11+sin(v*281+t*5)*.06+sin(v*54+name)*.08
   const edge=dist+.008*sin(12*t)
   if(edge>1)continue
   const curls=sin(v*7+name)*.118+sin(v*15+name)*.048
   const shade=.015+.60*Math.pow(t,1.7)+.42*Math.pow(edge,3)+.12*lean*u+tint+curls+.10*Math.exp(-Math.abs(v)*65)+vein*.48
   const L=clamp(shade+(rand()-.5)*.19)*5.999
   const idx=4*(y*w+x),p=Math.floor(L)
   for(let j=0;j<3;j++)data[idx+j]=ink[p][j]+(ink[p+1][j]-ink[p][j])*(L-p)
   data[idx+3]=255
  }
 }
 c.putImageData(im,0,0)
 return paper
}
const textures=Array.from({length:10},(_,i)=>etch(i))
function downsample(source){
 const out=document.createElement('canvas')
 out.width=source.width>>1;out.height=source.height>>1
 out.getContext('2d').drawImage(source,0,0,out.width,out.height)
 return out
}
const med=textures.map(downsample), small=med.map(downsample), tiny=small.map(downsample)
const florets=[]
for(let k=0;k<11;k++){
 const count=30-k*2
 for(let j=0;j<count;j++){
  const a=TAU*(j+rand()*.15)/count+k*2.39
  florets.push({k,a,n:Math.floor(rand()*10),turn:(rand()-.5)*.25,length:.90+rand()*.17,width:.85+rand()*.35,fly:rand(),phase:rand()*TAU})
 }
}
function draw(c,x,y,R,rotation,op,scatter,clock){
 c.save();c.translate(x,y)
 c.beginPath();c.arc(0,0,Math.max(.001,R*.51*clamp(1-2*scatter)),0,TAU);c.fillStyle='#53031a';c.fill()
 for(let p of florets){
  const k=p.k, l=k/11
  const spread=ease((op-l*.24)/.76)
  const angle=p.a+l*.31+spread*l*.73
  const release=ease((scatter-.37*p.fly-.35*l)/.58)
  const radius=R*(1-l*.985)
  const len=radius*p.length*(.71+.28*spread)
  const d=radius*(.21+.055*spread)
  const w=len*(.55+.47*l)*p.width
  const turn=.35*(1-spread)+p.turn+sin(clock+p.phase)*.023
  c.save()
  c.translate(release*R*(mobile ? 5*sin(p.phase) : 1*sin(p.phase)+.3),release*R*(mobile ? 2.4*p.fly : 4*sin(p.fly*6.28)))
  c.rotate(angle+rotation);c.translate(0,-d)
  c.rotate(turn+release*p.fly*5)
  const size=len*S*(zoom?2.4:1)
  const image=size<62?tiny:size<112?small:size<205?med:textures
  c.drawImage(image[p.n],-w/2,-len,w,len)
  c.restore()
 }
 c.restore()
}
const acts=[...document.querySelectorAll('.act')]
let W,H,mobile,S,px=.74,py=.49,X=0,Y=0,zoom=false,scrollTarget=0,progress=0,dirty=true,frame=0
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const state=()=>{scrollTarget=clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-H));dirty=true}
function size(){
 W=innerWidth;H=innerHeight;mobile=W<=H;S=Math.min(2,devicePixelRatio)
 canvas.width=W*S;canvas.height=H*S;state()
}
size();progress=scrollTarget
addEventListener('resize',size)
addEventListener('scroll',state,{passive:true})
function seek(v,slide=false){scrollTo({top:v*(document.documentElement.scrollHeight-H),behavior:slide&&!reduced.matches?'smooth':'instant'})}
$('.advance').onclick=()=>seek(progress<.34?.5:progress<.8?1:0,true)
$('input').oninput=e=>seek(e.target.value/1000)
for(const b of document.querySelectorAll('[data-time]'))b.onclick=()=>seek(+b.dataset.time,true)
function toggleZoom(){
 zoom=!zoom
 $('.lens').setAttribute('aria-pressed',zoom);$('.lens span').textContent=zoom?'Close':'Loupe'
 if(zoom){px=X/W;py=Y/H}
 canvas.style.cursor=zoom?'crosshair':'default';dirty=true
}
$('.lens').onclick=toggleZoom
addEventListener('keydown',e=>{if(zoom&&e.key==='Escape')toggleZoom()})
function point(e){px=e.clientX/W;py=e.clientY/H;dirty=true}
canvas.addEventListener('pointermove',point);canvas.addEventListener('pointerdown',point)
function color(a,b,t){return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')+')'}
let last=0
function animate(now){
 requestAnimationFrame(animate)
 const calm=reduced.matches
 if(calm&&!dirty || !dirty&&now-last<42)return
 const dt=Math.min(100,now-last);last=now
 progress+=calm?scrollTarget-progress:(scrollTarget-progress)*(1-Math.exp(-dt/78))
 if(Math.abs(scrollTarget-progress)<.00025)progress=scrollTarget
 dirty=progress!==scrollTarget
 const p=calm?(progress<.333?0:progress<.666?.5:1):progress,t=calm?0:now/1750
 const opening=ease((p-.08)/.37), closing=ease((p-.56)/.39),rush=sin((opening+closing)*pi), tilt=calm?0:(px-.5)*.14
 const dark=ease((p-.64)/.18)
 const intro=calm?1:ease(now/1350)
 const r=(mobile?Math.min(.467*W,.212*H):Math.min(.31*W,.44*H))
 const R=(Math.min(H*.206,W*.329)*(1-opening)+r*opening)*(.94+.10*intro+.012*sin(t)+.56*Math.abs(rush)-.172*opening+.16*closing)
 X=W*(mobile?.5:.5-.292*opening+.625*closing)
 Y=H*(.57-.07*opening)
 $('main').style.backgroundColor=color([249,239,222],[60,2,23],dark)
 $('main').style.color=dark<.46?'#60112a':'#ffcdd0'
 const shade=mobile?ease((p-.06)/.09):Math.max(Math.abs(rush),opening)
 canvas.style.setProperty('--fade',shade)
 const opacities=[1-ease((p-.07)/.13),ease((p-.39)/.07)*(1-ease((p-.56)/.06)),ease((p-.88)/.07)]
 acts.forEach((act,i)=>{act.style.opacity=opacities[i];act.style.transform=calm?'none':'translateY('+(1-opacities[i])*4+'vh)'})
 $('.verb').textContent=p<.34?'Scroll to bloom':p<.8?'Follow the sun':'Begin again'
 $('.arr').textContent=p<.8?'↓':'↑'
 const minutes=360+Math.round(progress*840),stamp=('0'+Math.floor(minutes/60)).slice(-2)+':'+('0'+minutes%60).slice(-2)
 $('time').textContent=stamp;$('input').value=Math.round(progress*1000);$('input').setAttribute('aria-valuetext',stamp)
 ctx.setTransform(S,0,0,S,0,0);ctx.clearRect(0,0,W,H)

 if(opacities[0]>.01){
  const radial=Math.min(W*.39,H*.255)
  ctx.save()
  ctx.translate(X,Y)
  ctx.globalAlpha=opacities[0]
  ctx.strokeStyle='#7d493a'
  ctx.fillStyle='#62251a'
  ctx.font='11px Courier New'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  for(let i=0;i<120;i++){
    const a=TAU*i/120
    ctx.beginPath()
    ctx.moveTo(0,-radial);ctx.lineTo(0,-radial+(i%5===0?8:3))
    ctx.lineWidth=i%5===0?1.15:.5
    ctx.stroke()
    ctx.rotate(TAU/120)
  }
  ctx.rotate(minutes/1440*TAU)
  ctx.beginPath();ctx.arc(0,-radial,5.5,0,TAU);ctx.fill()
  ctx.restore()
 }
 function flower(){draw(ctx,X,Y,R,(calm?0:p*1.95)+.045*sin(t*.4)+tilt+.5*intro,.19*intro+.81*opening,.66*closing,t)}
 flower()
 if(zoom){
  const x=px*W,y=py*H
  ctx.save();ctx.beginPath();ctx.arc(x,y,Math.min(W*.25,H*.2,154),0,TAU);ctx.clip();ctx.fillStyle=$('main').style.backgroundColor;ctx.fill()
  ctx.translate(x,y);ctx.scale(2.4,2.4);ctx.translate(-x,-y);flower();ctx.restore()
  ctx.beginPath()
  ctx.arc(x,y,Math.min(W*.25,H*.2,154),0,TAU)
  ctx.strokeStyle='#ffced5';ctx.lineWidth=2;ctx.stroke()
  ctx.strokeStyle='#62122a';ctx.lineWidth=.75;ctx.stroke()
 }
}
requestAnimationFrame(animate)
