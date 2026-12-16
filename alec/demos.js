(()=>{
const $=s=>document.querySelector(s), dialog=$('dialog'), orb=$('#orb')
let time=0,timer,frame,records,idx=0,net,photo,version=0
function stop(){
 clearInterval(timer);timer=null
 orb.style.transform=''
 orb.textContent=time>=30000?'Complete':time?'Hold to resume':'Hold to start'
 $('#elapsed').textContent=Math.floor(time/1000)+' / 30 seconds'
}
function start(){
 if(timer)return
 if(time>=30000)time=0
 frame=performance.now()
 timer=setInterval(()=>{
  const now=performance.now()
  time=Math.min(30000,time+now-frame);frame=now
  if(time>=30000)return stop()
  const t=time%10000
  orb.textContent=t<4000?'Breathe in':'Breathe out'
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)orb.style.transform='scale('+(1+.23*(t<4000?t/4000:(10000-t)/6000))+')'
  $('#elapsed').textContent=Math.floor(time/1000)+' / 30 seconds'
 },50)
}
orb.onpointerdown=e=>{orb.setPointerCapture(e.pointerId);start()}
orb.onlostpointercapture=orb.onblur=window.onblur=stop
orb.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();start()}}
orb.onkeyup=stop
$('#restart').onclick=()=>{time=0;stop()}
const canvas=$('canvas'),ctx=canvas.getContext('2d'),status=$('#status'),detect=$('#detect')
function draw(){
 const scale=Math.min(1,1000/Math.max(photo.width,photo.height))
 canvas.width=Math.round(photo.width*scale);canvas.height=Math.round(photo.height*scale)
 ctx.drawImage(photo,0,0,canvas.width,canvas.height)
}
async function load(src){
 const id=++version,img=new Image()
 detect.disabled=true
 img.src=src
 try{await img.decode();if(id!==version)return;photo=img;draw();detect.disabled=false
 status.textContent=net?'Ready to detect objects.':'First run downloads an 18 MB model.'
 }catch{status.textContent='Try a JPEG or PNG image.'}
 finally{if(src.startsWith('blob:'))URL.revokeObjectURL(src)}
}
$('#photo').onchange=e=>{if(e.target.files[0])load(URL.createObjectURL(e.target.files[0]))}
function script(src){return new Promise((ok,fail)=>{const s=document.createElement('script');s.src='detector/'+src;s.onload=ok;s.onerror=fail;document.head.append(s)})}
async function setup(){
 if(!window.tf)await script('tf.min.js')
 if(!window.cocoSsd)await script('coco-ssd.min.js')
 return cocoSsd.load({base:'lite_mobilenet_v2',modelUrl:new URL('detector/model.json',location.href).href})
}
detect.onclick=async()=>{
 const id=version
 detect.disabled=true;draw();status.textContent='Loading model…'
 try{
  net??=setup()
  const model=await net
  if(id!==version)return
  status.textContent='Detecting…'
  const boxes=await model.detect(canvas,10,.4)
  if(id!==version)return
  const labels=[]
  for(const item of boxes){
   const [x,y,w,h]=item.bbox,label=item.class+' '+Math.round(item.score*100)+'%'
   labels.push(label)
   const size=Math.max(12,Math.round(canvas.height/26))
   ctx.lineWidth=size/6;ctx.strokeStyle='#c8ff39';ctx.strokeRect(x,y,w,h)
   ctx.font='bold '+size+'px Arial';ctx.fillStyle='#c8ff39';ctx.fillRect(x,y,ctx.measureText(label).width+14,size*1.35)
   ctx.fillStyle='black';ctx.fillText(label,x+6,y+size)
  }
  status.textContent=labels.join(' · ')||'No confident detections. Try another photo.'
 }catch(e){console.error(e);net=null;if(id===version)status.textContent='Detection failed. Try again with the sample.'}
 finally{if(id===version)detect.disabled=false}
}
function deal(){
 const [model,price,miles]=records[idx]
 $('#model').textContent=model
 $('#stats').textContent='AED '+price.toLocaleString('en-US')+' · '+miles.toLocaleString('en-US')+' km'
 $('#verdict').textContent=''
 $('#next').hidden=true
 for(const b of document.querySelectorAll('#choices button')){
  b.disabled=false
  b.onclick=()=>{
   $('#verdict').textContent='Your pick — '+b.textContent+' · Model — '+records[idx][3]
   $('#next').hidden=false
   for(const e of document.querySelectorAll('#choices button'))e.disabled=true
  }
 }
}
$('#next').onclick=()=>{idx=(idx+1)%records.length;deal()}
for(const b of document.querySelectorAll('.launch'))b.onclick=async()=>{
 const i=+b.dataset.demo
 $('#demoTitle').textContent=b.querySelector('strong').textContent
 dialog.querySelectorAll('section').forEach((el,j)=>el.hidden=i!==j)
 dialog.showModal()
 if(i===1)load('detector/dog.webp')
 if(i===2){
   $("#next").hidden=true;for(const btn of document.querySelectorAll("#choices button"))btn.disabled=true
  try{records??=await (await fetch('deals.json')).json();deal()}
  catch{$('#verdict').textContent='Unable to load listings. Reopen to retry.'}
 }
}
$('.close').onclick=()=>dialog.close()
dialog.onclose=()=>{time=0;stop();version++;photo=null;canvas.width=1;$('#photo').value=''}
})()
