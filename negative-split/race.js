const $=q=>document.querySelector(q)
const clamp=v=>Math.max(0,Math.min(v,1))
$('.arrows').innerHTML=[0,166,332].map(x=>'<path transform="translate('+x+')" d="M0 0H106V21H127V42H148V63H169V84H190V124H169V145H148V166H127V187H106V208H0V187H21V166H42V145H63V124H84V84H63V63H42V42H21V21H0Z"/>').join('')
document.querySelectorAll('.marks').forEach(el=>el.innerHTML='<i></i>'.repeat(61))
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const photos=[...document.querySelectorAll('.photo')].map((el,i)=>{
 const grid=document.createElement('div')
 grid.className='blocks'
 grid.ariaHidden=true
 el.append(grid)
 return {el,i,grid,img:el.querySelector('img')}
})
function rebuild(){
 photos.forEach(({el,grid,i})=>{
  const cols=innerWidth<700?14:i===1||i===2?13:24
  grid.style.setProperty('--cols',cols)
  const rows=Math.ceil(el.offsetHeight/el.offsetWidth*cols)
  let code=''
  for(let y=0;y<rows;y++){
   for(let x=0;x<cols;x++){
    const r=(Math.sin(x*99+y*451+i*67)+1)/2
    const dist=i%2?x:cols-1-x
    let hold=(dist===0&&y<3)||(dist<cols*.38-y*.66&&r>.27)||(y===0&&dist<cols*.6&&r>.43)
    if(i===3)hold=dist<2&&r<.4&&y<4
    if(!hold && (i===0||motion.matches))continue
    code+='<i style="left:'+100*x/cols+'%;top:'+100*y/cols*el.offsetWidth/el.offsetHeight+'%" data-cut="'+(hold?-1:((y/rows)*.62+r*.34)).toFixed(2)+'"></i>'
   }
  }
  grid.innerHTML=code
 })
 update()
}
const clocks=[...document.querySelectorAll('article h2,.result h2')].map(el=>{
 const [m,s]=el.textContent.split(':').map(Number)
 el.setAttribute('aria-label',el.textContent)
 const n=document.createElement('span')
 n.ariaHidden=true
 el.textContent=''
 el.append(n)
 return {n,total:m*60+s}
})
function update(){
 const h=innerHeight
 const p=motion.matches?0:Math.min(innerHeight,scrollY)
 $('.negative').style.transform='translateX('+(-.38*p)+'px)'
 $('.split').style.transform='translateX('+(.11*p)+'px)'
 $('.arrows').style.transform='translateX('+(.54*p)+'px)'
 clocks.forEach(({n,total})=>{
  const y=n.getBoundingClientRect().top
  const dist=(motion.matches||scrollY+h>=document.documentElement.scrollHeight-4)?1:clamp((h-y)/(h*.25))
  const sec=Math.round(total*(1-(1-dist)**3))
  const text=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')
  if(n.textContent!==text)n.textContent=text
 })
 const tape=$('.tape').getBoundingClientRect()
 $('.tape div').style.transform='translateX('+(motion.matches?-10:-clamp(1-tape.top/h)*37)+'%)'
 photos.forEach(({el,i,grid,img})=>{
  const rect=el.getBoundingClientRect()
  if(!motion.matches&&(rect.bottom<-100||rect.top>h+100))return
  const t=motion.matches?1:clamp((h-rect.top)/(h*.82))
  for (const tile of grid.children){
   const cut=+tile.dataset.cut
   if(cut===-1){
    tile.style.opacity=i===0?1-clamp(p/(h*.73)):1
   }else{
    tile.style.opacity=clamp(1-(t-cut)*18)
   }
  }
  if(i===0)img.style.transform='translateY('+(-clamp(p/h)*12)+'%)'
  else img.style.transform='scale('+(1+.11*(1-t))+')'
 })
}
let frame
window.addEventListener('scroll',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update)},{passive:true})
window.addEventListener('resize',rebuild)
motion.addEventListener('change',rebuild)
rebuild()
