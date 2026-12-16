const $=s=>document.querySelector(s)
const d=$('.disc'),main=$('main'),label=$('.label'),music=$('audio'),seek=$('input'),play=$('.play'),step=$('.step')
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),portrait=matchMedia('(max-aspect-ratio: 1/1)')
let b=false,angle=0,then=0,last=-1,view=0,scrollPhase=0,playing=false
const layers=[$('.cover'),$('.one'),$('.two')],names=['Soft Focus','Blue Hour']
const clock=n=>'0:'+String(Math.floor(n)).padStart(2,'0')
const bars=Array.from({length:112},(_,i)=>{
 const s=document.createElement('span')
 s.style.height=(12+73*Math.pow(Math.sin(i*31.21),2)*(.62+.38*Math.cos(i*.41)))+'%'
 $('.wave').append(s)
 return s
})
function print(){
 const opposite=b?'var(--cream)':'var(--red)'
 $('#stripes').innerHTML=Array.from({length:11},(_,i)=>'<ellipse cx="'+(i-5)*12+'" cy="'+Math.sin((i+1)*.84)*9+'" rx="10" ry="'+(38+14*Math.cos(i*.89))+'" transform="skewX(-11)" fill="'+(i%2===0?opposite:'var(--ink)')+'"/>').join('')
 $('#name').textContent=$('.info span').textContent=names[+b]
 $('#side').textContent=b?'B':'A'
 $('small').textContent=b?'Side B':'Side A'
 seek.max=b?20:24
 $('.seek time:last-child').textContent=clock(+seek.max)
 updateSound()
}
function updateSound(){
 let title=(playing?'Pause ':'Play ')+names[+b]
 play.setAttribute('aria-label',title)
 d.setAttribute('aria-label',title)
 play.querySelector('path').setAttribute('d',playing?'M5 4H10V20H5Z M14 4H19V20H14Z':'M6 3L21 12L6 21Z')
}
function start(){
 try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch {}
 music.play().catch(e=>{if(e.name!=='AbortError'){playing=false;updateSound()}})}
play.onclick=d.onclick=()=>music.paused?start():music.pause()
music.onplay=music.onpause=()=>{playing=!music.paused;updateSound()}
seek.oninput=()=>music.currentTime=+seek.value
function time(){
 let t=music.currentTime
 seek.value=t
 $('.seek time').textContent=clock(t)
 bars.forEach((s,i)=>s.style.opacity=i<=(112*t/seek.max)?'1':'.33')
}
music.ontimeupdate=time
step.onclick=()=>window.scrollTo({top:(view===0?.5:view===1?1:0)*(document.body.offsetHeight-innerHeight),behavior:reduce.matches?'instant':'smooth'})
function clamp(v){return Math.max(0,Math.min(v,1))}
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
const red=[56,22,23],paper=[246,232,204],ink=[18,17,17]
function mix(c,k,t){return c.map((v,i)=>Math.round(v+(k[i]-v)*t))}
function show(p){
 view=p<.24?0:p<.755?1:2
 const m=portrait.matches,still=reduce.matches
 let t=still?+(view>0):smooth((p-.025)/.42)
 let u=still?+(view===2):smooth((p-.58)/.35)
 main.style.setProperty('--bg','rgb('+mix(mix(red,paper,t),ink,u)+')')
 if((view===2)!==b){
  b=!b
  main.toggleAttribute('data-b',b)
  const resume=!music.paused
  music.src=b?'b.mp3':'a.mp3'
  if(resume)start()
  print()
  time()
 }
 step.querySelector('span').textContent=['Scroll to turn','Flip to B','Back to cover'][view]
 step.querySelector('i').textContent=view===2?'↑':'↓'
 const inBetween=4*t*(1-t),flip=4*u*(1-u)
 $('aside').style.opacity=smooth((flip-.64)/.36)
 $('aside').style.transform='scale('+(1.45-.45*flip)+')'
 main.toggleAttribute('data-front',t<.46)
 const halo=$('.halo')
 halo.style.opacity=1-smooth(t*2.7)
 halo.style.transform='translate(-50%,-50%) scale('+(1+.92*t)+')'
 const x=m?50:75-56*t+6*inBetween+31*flip
 const y=m?73+3.7*t-27*inBetween-23*flip:50
 const size=still?.84:.84+.16*t+inBetween*(m?1.12:.027)+flip*(m?.17:-.16)
 d.style.boxShadow=flip>.1?'inset 0 0 0 2px #111, 1px 0 #161616, 2px 0 #262626, 3px 0 #111, 4px 0 #1a1a1a, 5px 0 #333, 6px 0 #181818, 7px 0 #000, 12px 12px 22px #0005':''
 d.style.left=x+'%'
 d.style.top=y+'%'
 d.style.transform='translate(-50%, -50%) perspective(1400px) rotateX('+(-13*flip)+'deg) rotateY('+(u*180)+'deg) scale('+size+')'
 label.style.scale=b?'-1 1':'1 1'
 scrollPhase=still?0:-245*t+85*u
 layers.forEach((e,i)=>{
  let shift=[-t,1-t+u,u-1][i]
  e.style.opacity=clamp(1-Math.abs(shift)*2.65)
  e.style.visibility=Math.abs(shift)>.4?'hidden':'visible'
  e.style.transform='translate'+(m?'Y':'X')+'('+(shift*80)+'%)'
 })
}
function draw(now){
 const p=clamp(scrollY/(document.body.offsetHeight-innerHeight))
 if(p!==last){show(p);last=p}
 if(!reduce.matches){
  angle+=Math.min(50,now-then)*(playing?.120:.008)
  label.style.transform='rotate('+(angle+scrollPhase)+'deg)'
 }else label.style.transform='none'
 then=now
 requestAnimationFrame(draw)
}
window.onresize=reduce.onchange=()=>{last=-1}
print()
time()
requestAnimationFrame(draw)
