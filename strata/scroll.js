'use strict'
const $=s=>document.querySelector(s)
const space=$('#space'), summit=$('#summit'), waves=$('#waves'), still=$('#still')
const menu=$('#menu'), grid=$('#grid'), soundButton=$('#audio')
const motionQuery=matchMedia('(prefers-reduced-motion: reduce)')
let reduced=motionQuery.matches, scene=-1, p=0, aim=.5, heightAim=.5, x=.5, y=.5
let last=0, lastScore=0, lastDraw=0, energy=0, travel=1, refTime=0
let playing=false, drawRequested=true
const clamp=t=>Math.max(0,Math.min(1,t))
function smooth(a,b,z=p){const t=clamp((z-a)/(b-a));return t*t*(3-2*t)}
function measure(){
 travel=Math.max(1,document.documentElement.scrollHeight-innerHeight)
 const dpr=Math.min(devicePixelRatio||1,1.8,1940/space.clientWidth)
 grid.width=Math.round(space.clientWidth*dpr)
 grid.height=Math.round(space.clientHeight*dpr)
 drawRequested=true
}
const keys=['Altitude','Resonance','Stillwater'], stops=[0,.48,1]
function go(chapter){
 if(menu.open)menu.close()
 window.scrollTo({top:stops[chapter]*travel,behavior:reduced?'instant':'smooth'})
}
document.querySelectorAll('[data-go]').forEach(button=>button.onclick=()=>go(+button.dataset.go))
$('#descend').onclick=()=>go((scene+1)%3)
$('#index').onclick=()=>{
 menu.showModal()
 if(!reduced)menu.animate([{opacity:0,translate:'0 24px'},{opacity:1,translate:'0 0'}],{duration:420,easing:'cubic-bezier(.15,.83,.3,1)'})
}
$('#close').onclick=()=>menu.close()
menu.onclick=e=>{
 const r=menu.getBoundingClientRect()
 if(e.target===menu&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))menu.close()
}
soundButton.onclick=async()=>{
 soundButton.disabled=true
 try{
  playing=await window.score.toggle()
  soundButton.setAttribute('aria-pressed',playing)
  $('#audioText').textContent=playing?'Mute sound':'Play sound'
 }finally{soundButton.disabled=false}
}
function setMotion(value){
 reduced=value
 space.classList.toggle('reduced',reduced)
 $('#motion').setAttribute('aria-pressed',reduced)
 $('#motion').textContent=reduced?'Motion reduced':'Reduce motion'
 drawRequested=true
}
setMotion(reduced)
$('#motion').onclick=()=>setMotion(!reduced)
motionQuery.addEventListener('change',e=>setMotion(e.matches))
function point(e){
 aim=clamp(e.clientX/innerWidth)
 heightAim=clamp(e.clientY/innerHeight)
 drawRequested=true
}
window.addEventListener('pointermove',point,{passive:true})
space.addEventListener('pointerdown',point,{passive:true})
if(matchMedia('(pointer:coarse)').matches)$('#effect').textContent='Tap the terrain to bend the signal'
const letters=$('h1'), sun=$('#sun'), range=$('#range'), peak=$('#peak'), dial=$('.hair')
const photo=$('#photo'),reflection=$('#reflection'), setting=$('#setting'),finalText=$('.finalText')
const reticle=$('#reticle'),hz=$('#hz')
const enterEase='cubic-bezier(.17,.8,.2,1)'
function chapter(next){
 if(next===scene)return
 scene=next
 $('#part').textContent='0'+(next+1)+' / 03'
 $('#title').textContent=keys[scene]
 $('#cue').textContent=['Scroll to descend','Keep descending','Back to summit'][scene]
 $('.arrow svg').style.rotate=next===2?'180deg':'0deg'
 if(!reduced)$('#title').animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],450)
}
function update(now){
 const dt=Math.min(65,now-last)
 last=now
 const target=clamp(scrollY/travel)
 const t=reduced?1:1-Math.exp(-dt/69)
 const old=p
 p+=t*(target-p)
 if(Math.abs(p-target)<.00015)p=target
 x+=(aim-x)*t;y+=(heightAim-y)*t
 if(!reduced)refTime+=dt*.001
 if(playing&&now-lastScore>40){score.update(p,x,y);energy=score.level();lastScore=now}
 if(old!==p||drawRequested||(!reduced&&(p>.1||Math.abs(x-aim)>.001||Math.abs(y-heightAim)>.001||playing))){
  const passage=smooth(.125,.323),lake=smooth(.62,.834)
  const journey=smooth(0,.32)
  chapter(p<.226?0:p<.73?1:2)
  space.classList.toggle('dark',p>.277)
  $('.track i').style.transform='scaleX('+(.02+.98*p)+')'
  summit.style.visibility=p>=.323?'hidden':'visible'
  if(p<.323){
   const mx=reduced?0:(x-.5),my=reduced?0:(y-.5)
   const z=reduced?0:journey
   letters.style.transform='translate3d('+mx*1.1+'vw,'+(-z*49+my*1.1)+'vh,0) scale('+(1+z*.48)+')'
   letters.style.opacity=1-smooth(.09,.202)
   range.style.transform='translate3d('+mx*-.7+'vw,'+(-z*8+my*-.7)+'vh,0) scale('+(1+z*.55)+')'
   peak.style.transform='translate3d('+mx*-2.3+'vw,'+(-z*2+my*-1.5)+'vh,0) scale('+(1+z*2.7)+')'
   sun.style.transform='translate3d('+mx*2+'vw,'+(-z*12+my*2)+'vh,0) scale('+(1+z*2.15+energy*.05)+')'
   dial.style.transform='scale('+(1+z*5)+') rotate('+z*200+'deg)'
   dial.style.opacity=1-smooth(.11,.205)
   $('#label').style.opacity=$('.technical').style.opacity=1-smooth(.02,.12)
  }
  waves.style.visibility=p<=.125||p>=.834?'hidden':'visible'
  if(p>.125&&p<.834){
   waves.style.clipPath=passage>=1||reduced?'none':'circle('+passage*85+'vmax at 50% 56%)'
   waves.style.opacity=reduced?passage:1
   const middle=clamp((p-.18)/.62)
   if(now-lastDraw>29||drawRequested||reduced){
    drawTerrain(grid,middle,refTime,x,y,reduced?0:energy)
    lastDraw=now
   }
   $('.waveText').style.opacity=smooth(.24,.34)*(1-smooth(.57,.686))
   $('.waveText').style.transform=reduced?'none':'translateY('+(16-32*middle)+'vh)'
   reticle.style.translate=(.15+.7*x)*innerWidth+'px 0'
   hz.textContent=Math.round(630+440*x)+' Hz'
  }
  still.style.visibility=lake<=0?'hidden':'visible'
  if(lake>0){
   const zoom=reduced?1:1.21-.21*smooth(.67,1)
   still.style.clipPath=lake>=1||reduced?'none':'inset('+(1-lake)*55+'% 0 '+(1-lake)*45+'% 0)'
   still.style.opacity=reduced?lake:1
   photo.style.scale=zoom
   reflection.style.transform='translateY('+Math.sin(refTime*.7)*.4+'%) scale('+(zoom+.016)+')'
   setting.style.transform=reduced?'none':'translateY('+(35-44*smooth(.72,1))+'vh) scale('+(1.45-.45*smooth(.73,.97))+')'
   finalText.style.opacity=smooth(.747,.882)
  }
  drawRequested=false
 }
 requestAnimationFrame(update)
}
// Give the opening image the connection first. Fast scrolling starts the lake early.
function prepareLake(){
 still.classList.add('loading')
 window.removeEventListener('scroll',prepareLake)
}
if (document.readyState === 'complete' || scrollY > 0) prepareLake()
else {
 window.addEventListener('load',prepareLake,{once:true})
 window.addEventListener('scroll',prepareLake,{passive:true,once:true})
}
window.addEventListener('resize',measure)
window.addEventListener('pageshow',measure)
window.addEventListener('scroll',()=>drawRequested=true,{passive:true})
measure()
p=clamp(scrollY/travel)
requestAnimationFrame(update)
