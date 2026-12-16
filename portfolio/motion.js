if(window.project){
 const p=window.project, $=s=>document.querySelector(s), all=s=>document.querySelectorAll(s)
 const motion=matchMedia('(prefers-reduced-motion: no-preference)')
 let current=0
 all('[data-slide]').forEach(button=>button.onclick=()=>{
  current=(current+Number(button.dataset.slide)+p.work.length)%p.work.length
  const [id,title,alt]=p.work[current],img=$('.frame img')
  img.srcset='./media/'+id+'-800.webp 800w, ./media/'+id+'-1600.webp 1600w'
  img.src='./media/'+id+'-1600.webp'
  img.alt=alt
  $('#caption').textContent=title
  $('#counter').textContent='0'+(current+1)+' / 0'+p.work.length
  if(motion.matches) img.animate(p.id==='garden'?[{opacity:.2,scale:1.07},{opacity:1,scale:1}]:[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],{duration:570,easing:'ease-out'})
 })
 if(motion.matches){
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
   if(e.isIntersecting){
    e.target.animate([{opacity:0,translate:'0 26px'},{opacity:1,translate:'0 0'}],{duration:550,easing:'ease-out'})
    observer.unobserve(e.target)
   }
  }))
  all('#work h2,details,#about>*').forEach(el=>observer.observe(el))
  addEventListener('scroll',()=>{
   const r=Math.min(1,scrollY/innerHeight)
   $('.hero').style.setProperty('--shift',r*2+'%')
   $('.hero').style.setProperty('--speed',r*25+'vw')
  },{passive:true})
 }
 const modal=$('dialog'),form=$('form'),review=$('#review'),interest=form.elements.interest,slot=form.elements.slot
 function dates(){
  slot.replaceChildren()
  const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date())
  const d=new Date(day+'T12:00Z')
  for(let n=0;slot.length<5 && n<45;n++){
   d.setUTCDate(d.getUTCDate()+1)
   const dow=d.getUTCDay(),run=p.id==='club'
   if(run?dow!==[2,3,6][interest.selectedIndex]:![2,4,5].includes(dow))continue
   const hour=run?[18,18,8][interest.selectedIndex]:dow===5?14:10
   const time=String(hour).padStart(2,'0')+':00'
   const date=d.toISOString().slice(0,10)
   slot.add(new Option(d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'})+' · '+time+' ET',date+'T'+time))
  }
 }
 interest.onchange=dates
 all('[data-book]').forEach(b=>b.onclick=()=>{
  if(p.services.includes(b.dataset.book))interest.value=b.dataset.book
  dates()
  review.hidden=true
  form.hidden=false
  modal.showModal()
  interest.focus()
 })
 $('.close').onclick=()=>modal.close()
 $('#review button').onclick=()=>{review.hidden=true;form.hidden=false;interest.focus()}
 form.onsubmit=e=>{
  e.preventDefault()
  const {person,email,notes}=Object.fromEntries(new FormData(form))
  const text=[p.name+' — Demo request',interest.value,slot.selectedOptions[0].text,person,email,notes].join('\n')
  $('#draft').textContent=text
  const start=new Date(slot.value+'Z')
  const stamp=d=>d.toISOString().replace(/[-:]/g,'').slice(0,15)
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//AC//Concept//EN','BEGIN:VEVENT','UID:'+Date.now()+'@demo.invalid','DTSTAMP:'+stamp(new Date())+'Z','DTSTART;TZID=America/New_York:'+stamp(start),'DTEND;TZID=America/New_York:'+stamp(new Date(+start+3600000)),'SUMMARY:Demo hold - '+interest.value,'STATUS:TENTATIVE','END:VEVENT','END:VCALENDAR',''].join('\r\n')
  all('#review a').forEach((a,i)=>{
   if(a.href)URL.revokeObjectURL(a.href)
   a.href=URL.createObjectURL(new Blob([i?ics:text],{type:i?'text/calendar':'text/plain'}))
  })
  form.hidden=true
  review.hidden=false
  $('#review a').focus()
 }
}
