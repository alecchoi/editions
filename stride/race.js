'use strict'
const get=id=>document.getElementById(id)
const clock=n=>{
 n=Math.round(n)
 return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].slice(n<3600?1:0).map((v,i)=>i?String(v).padStart(2,'0'):v).join(':')
}
function render({races}){
 let unit='mi',idx=1
 try{if(localStorage.getItem('stride-unit')==='km')unit='km'}catch{}
 const buttons=document.querySelectorAll('.targets button')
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
 let runPace=null // seconds per km, independent of display rounding
 function compare(m,seconds,factor){
  const per=unit==='mi'?'mile':'kilometer'
  get('measure').textContent=per
  get('paceUnit').textContent='/ '+unit
  const pace=runPace*factor
  const cost=[]
  for(const [id,title] of [['hr','beats'],['cad','steps']]){
   const field=get(id)
   if(!field.validity.valid)cost.push('Check '+(id==='hr'?'heart rate':'cadence')+' ('+field.min+'–'+field.max+')')
   else if(field.value && pace)cost.push(Math.round(val(id)*pace/60).toLocaleString('en-US')+' '+title+' per '+per)
  }
  get('cost').textContent=cost.join(' · ')
  const delta=Math.round(pace)-Math.round(seconds/m.km*factor)
  const target=['10K','half-marathon','marathon'][idx]+' estimate'
  get('comparison').textContent=!pace ? (get('pace').value?'Enter mm:ss between 2:00 and 30:00 per km (3:13 to 48:17 per mile).':'Enter a pace to compare this run with your '+target+'.') :
    delta===0?'Same pace as your '+target+'.':
    clock(Math.abs(delta))+' per '+per+(delta>0?' slower':' faster')+' than your '+target+'.'+
    (delta<0?' Check the units and effort. A shorter workout can be faster than a longer race.':'')
 }
 function update(){
  const m=races[idx+1],factor=unit==='mi'?1.609344:1
  const miles=1.609344/factor
  const distance=v=>Number((v*miles).toFixed(1))+' '+unit
  const time=val('time'),typical=val('volume'),peak=val('peak')
  const x=[Math.log(time),Math.log(typical),Math.log(peak/typical),+get('tempo').checked,+get('speed').checked]
  const seconds=time*Math.pow(m.km/m.base,1.06)*Math.exp(infer(m,x))
  display('time','timeVal',clock(time))
  display('volume','vol',distance(typical))
  display('peak','max',distance(peak))
  get('finish').textContent=clock(seconds)
  get('split').textContent=clock(seconds/m.km*factor)+' / '+unit+' · '+Number((m.km/factor).toFixed(1))+' '+unit
  get('err').textContent=clock(m.scores[2])+' (min:sec)'
  get('race').textContent=buttons[idx].textContent
  get('sample').textContent=m.n+' runners for training · '+m.test+' different runners for testing. Lower error is better.'
  meters('bench',['Riegel formula','Race time only','Race + training'],m.scores,' s')
  get('gain').textContent='Including training reduced average error by '+(m.scores[1]-m.scores[2]).toFixed(1)+' seconds versus the race-only regression.'
  units.forEach(b=>b.setAttribute('aria-pressed',unit===b.dataset.unit))
  compare(m,seconds,factor)
  const previous=races.slice(1,idx+1).map(r=>time*(r.km/5)**1.06*Math.exp(infer(r,x))/r.km)
  get('caution').hidden=seconds/m.km>=Math.max(time/5,...previous)
  get('caution').textContent='Caution: this estimate is faster per '+(unit==='mi'?'mile':'kilometer')+' than a shorter race. The separate distance models disagree for this profile. Treat this estimate as unreliable.'
 }
 buttons.forEach((b,i)=>b.onclick=()=>{
  idx=i
  buttons.forEach((button,j)=>button.setAttribute('aria-pressed',j===i))
  update()
 })
 units.forEach(b=>b.onclick=()=>{
  unit=b.dataset.unit
  if(runPace)get('pace').value=clock(runPace*(unit==='mi'?1.609344:1))
  try{localStorage.setItem('stride-unit',unit)}catch{}
  update()
 })
 for(const input of document.querySelectorAll('input'))input.oninput=()=>{
  if(val('volume')>val('peak')){
   if(input.id==='volume')get('peak').value=val('volume')
   else get('volume').value=val('peak')
  }
  update()
 }
 get('pace').oninput=()=>{
  const parts=/^(\d{1,2}):([0-5]\d)$/.exec(get('pace').value.trim())
  runPace=parts?(60*Number(parts[1])+Number(parts[2]))/(unit==='mi'?1.609344:1):null
  if(runPace<119.7 || runPace>1800.3)runPace=null
  update()
 }
 get('reset').onclick=()=>{
  runPace=null
  for(const id of ['hr','cad','pace'])get(id).value=''
  get('time').value=1500
  get('volume').value=30;get('peak').value=40
  get('tempo').checked=true;get('speed').checked=false;update()
 }
 get('reset').click();buttons[idx].click()
 get('loading').hidden=true;get('lab').hidden=false
 if(location.hash==='#wear')location.replace('./sensor.html')
 else if(location.hash)get(location.hash.slice(1))?.scrollIntoView()
}
fetch('./race.json').then(r=>r.json()).then(render).catch(()=>get('loading').textContent='Could not load the race model. Please reload.')
