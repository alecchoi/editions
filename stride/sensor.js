'use strict'
const get=id=>document.getElementById(id)
const clock=n=>{
 n=Math.round(n)
 return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].slice(n<3600?1:0).map((v,i)=>i?String(v).padStart(2,'0'):v).join(':')
}
function render({sensor}){
 let unit='mi'
 try{if(localStorage.getItem('stride-unit')==='km')unit='km'}catch{}

 const units=document.querySelectorAll('[data-unit]')
 const val=id=>Number(get(id).value)
 const infer=(m,x)=>m.weights.reduce((v,w,i)=>v+w*x[i],m.bias)
 function display(id,out,text){
  get(out).textContent=text
  get(id).setAttribute('aria-valuetext',text)
 }
 function meters(id,labels,values,suffix){
  get(id).innerHTML=labels.map((l,i)=>'<div class="meter"><span>'+l+'</span><b>'+values[i].toFixed(1)+suffix+'</b></div><div class="bar"><i style="width:'+values[i]/Math.max(...values)*100+'%"></i></div>').join('')
 }
 function update(){
  const miles=unit==='mi'?1:1.609344
  units.forEach(b=>b.setAttribute('aria-pressed',unit===b.dataset.unit))
  display('hr','bpm',val('hr')+' bpm')
  display('cad','spm',val('cad')+' steps/min')
  get('sensor').textContent=clock(infer(sensor,[val('hr'),val('cad')])/miles)+' / '+unit
  meters('scores',['Mean pace','Heart rate','HR + cadence'],sensor.scores.map(s=>s/miles),' s/'+unit)
  get('wearTest').textContent='Trained on the first '+sensor.n+' eligible runs and tested on the next '+sensor.test+'.'
 }
 units.forEach(b=>b.onclick=()=>{
  unit=b.dataset.unit
  try{localStorage.setItem('stride-unit',unit)}catch{}
  update()
 })
 ;['hr','cad'].forEach((id,j)=>{
  get(id).min=sensor.limits[0][j]
  get(id).max=sensor.limits[1][j]
  get(id).value=(sensor.limits[0][j]+sensor.limits[1][j])/2
 })
 document.querySelectorAll('input').forEach(input=>input.oninput=update)
 update()
}
fetch('./race.json').then(r=>r.json()).then(render).catch(()=>get('sensor').textContent='Reload to retry.')
